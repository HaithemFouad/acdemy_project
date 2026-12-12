import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { AuditService } from "../audit/audit.service";
import {
  AttendanceLog,
  AttendanceLogDocument,
} from "../schemas/attendance-log.schema";
import {
  LateAllowanceConfig,
  LateAllowanceConfigDocument,
} from "../schemas/late-allowance-config.schema";
import {
  LatePermissionRequest,
  LatePermissionRequestDocument,
} from "../schemas/late-permission-request.schema";
import {
  MonthlyLateAllowance,
  MonthlyLateAllowanceDocument,
} from "../schemas/monthly-late-allowance.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type {
  CreateLatePermissionDto,
  UpdateLateConfigDto,
} from "./late-permissions.dto";

@Injectable()
export class LatePermissionsService {
  constructor(
    @InjectModel(LateAllowanceConfig.name)
    private readonly configModel: Model<LateAllowanceConfigDocument>,
    @InjectModel(MonthlyLateAllowance.name)
    private readonly allowanceModel: Model<MonthlyLateAllowanceDocument>,
    @InjectModel(LatePermissionRequest.name)
    private readonly requestModel: Model<LatePermissionRequestDocument>,
    @InjectModel(AttendanceLog.name)
    private readonly logModel: Model<AttendanceLogDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly auditService: AuditService,
  ) {}

  async getConfig() {
    let cfg = await this.configModel.findOne({ configKey: "default" }).lean();
    if (!cfg) {
      await this.configModel.updateOne(
        { configKey: "default" },
        {
          $setOnInsert: {
            configKey: "default",
            monthlyMinutes: 120,
            renewalDay: 1,
            renewalTimeHHmm: "00:00",
            timezone: "Africa/Cairo",
            reasonRequired: false,
            updatedByName: "system",
          },
        },
        { upsert: true },
      );
      cfg = await this.configModel.findOne({ configKey: "default" }).lean();
    }
    return cfg!;
  }

  private parseHHmm(hhmm: string): number {
    const [h, m] = hhmm.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  resolvePeriodKey(
    cfg: {
      renewalDay: number;
      renewalTimeHHmm: string;
      timezone: string;
    },
    date = new Date(),
  ): { periodKey: string; nextRenewalLabel: string } {
    const tz = cfg.timezone || "Africa/Cairo";
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
    let year = Number(get("year"));
    let month = Number(get("month"));
    const day = Number(get("day"));
    const minutesNow = (Number(get("hour")) % 24) * 60 + Number(get("minute"));
    const renewalMins = this.parseHHmm(cfg.renewalTimeHHmm);

    const afterRenewalThisMonth =
      day > cfg.renewalDay ||
      (day === cfg.renewalDay && minutesNow >= renewalMins);

    if (!afterRenewalThisMonth) {
      month -= 1;
      if (month < 1) {
        month = 12;
        year -= 1;
      }
    }

    const periodKey = `${year}-${String(month).padStart(2, "0")}`;

    let nextY = year;
    let nextM = month + 1;
    if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    }
    const nextRenewalLabel = `${nextY}-${String(nextM).padStart(2, "0")}-${String(cfg.renewalDay).padStart(2, "0")} ${cfg.renewalTimeHHmm}`;
    return { periodKey, nextRenewalLabel };
  }

  async getApprovedMinutesForDate(
    employeeId: string,
    dateKey: string,
  ): Promise<number> {
    const rows = await this.requestModel
      .find({ employeeId, dateKey, status: "approved" })
      .select("requestedMinutes")
      .lean();
    return rows.reduce((sum, r) => sum + (r.requestedMinutes ?? 0), 0);
  }

  async recalculateAttendanceForDate(employeeId: string, dateKey: string) {
    const log = await this.logModel.findOne({ employeeId, dateKey }).exec();
    if (!log) return;

    const approvedMins = await this.getApprovedMinutesForDate(
      employeeId,
      dateKey,
    );
    const raw =
      (log.rawLateMinutes ?? 0) > 0 ? log.rawLateMinutes : log.lateMinutes;
    const netLate = Math.max(0, raw - approvedMins);

    log.rawLateMinutes = raw;
    log.excusedLateMinutes = approvedMins;
    log.lateMinutes = netLate;
    log.outcome = netLate > 0 ? "accepted_late" : "accepted_on_time";
    await log.save();
  }

  async updateConfig(
    dto: UpdateLateConfigDto,
    actor: { userId: string; fullName: string; roleId: string },
  ) {
    const prev = await this.getConfig();
    const updated = await this.configModel
      .findOneAndUpdate(
        { configKey: "default" },
        {
          $set: {
            monthlyMinutes: dto.monthlyMinutes ?? prev.monthlyMinutes ?? 120,
            renewalDay: dto.renewalDay,
            renewalTimeHHmm: dto.renewalTimeHHmm,
            timezone: dto.timezone?.trim() || "Africa/Cairo",
            reasonRequired:
              dto.reasonRequired !== undefined
                ? dto.reasonRequired
                : prev.reasonRequired,
            updatedByName: actor.fullName,
          },
        },
        { upsert: true, new: true },
      )
      .lean();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "late_permission",
      actionType: "config_update",
      previousValue: {
        monthlyMinutes: prev.monthlyMinutes,
        renewalDay: prev.renewalDay,
        renewalTimeHHmm: prev.renewalTimeHHmm,
        timezone: prev.timezone,
      },
      updatedValue: {
        monthlyMinutes: updated?.monthlyMinutes,
        renewalDay: updated?.renewalDay,
        renewalTimeHHmm: updated?.renewalTimeHHmm,
        timezone: updated?.timezone,
      },
    });

    return { config: updated };
  }

  private async ensureAllowance(
    employeeId: string,
    employeeName: string,
    employeeCode: string,
    periodKey: string,
    totalMinutes: number,
  ) {
    await this.allowanceModel.updateOne(
      { employeeId, periodKey },
      {
        $setOnInsert: {
          employeeId,
          employeeName,
          employeeCode,
          periodKey,
          totalMinutes,
          usedMinutes: 0,
        },
      },
      { upsert: true },
    );
    return this.allowanceModel.findOne({ employeeId, periodKey }).lean();
  }

  async getMyWorkspace(employeeId: string) {
    const [user, cfg] = await Promise.all([
      this.userModel.findById(employeeId).lean(),
      this.getConfig(),
    ]);
    if (!user) throw new NotFoundException("الموظف غير موجود.");

    const { periodKey, nextRenewalLabel } = this.resolvePeriodKey(cfg);
    const allowance = await this.ensureAllowance(
      String(user._id),
      user.fullName,
      user.code,
      periodKey,
      cfg.monthlyMinutes,
    );

    const totalMinutes = allowance?.totalMinutes ?? cfg.monthlyMinutes;
    const usedMinutes = allowance?.usedMinutes ?? 0;
    const remainingMinutes = Math.max(0, totalMinutes - usedMinutes);

    const requests = await this.requestModel
      .find({ employeeId: String(user._id) })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return {
      config: {
        monthlyMinutes: cfg.monthlyMinutes,
        renewalDay: cfg.renewalDay,
        renewalTimeHHmm: cfg.renewalTimeHHmm,
        timezone: cfg.timezone,
        reasonRequired: cfg.reasonRequired,
      },
      allowance: {
        periodKey,
        nextRenewalLabel,
        totalMinutes,
        usedMinutes,
        remainingMinutes,
      },
      requests: requests.map((r) => ({
        id: String(r._id),
        dateKey: r.dateKey,
        periodKey: r.periodKey,
        requestedMinutes: r.requestedMinutes,
        reason: r.reason,
        status: r.status,
        autoApproved: r.autoApproved,
        createdAt: (r as unknown as { createdAt?: Date }).createdAt ?? null,
      })),
    };
  }

  async submitMyRequest(employeeId: string, dto: CreateLatePermissionDto) {
    const [user, cfg] = await Promise.all([
      this.userModel.findById(employeeId).lean(),
      this.getConfig(),
    ]);
    if (!user || !user.isActive) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    if (cfg.reasonRequired && !dto.reason?.trim()) {
      throw new BadRequestException("يرجى كتابة سبب إذن التأخير.");
    }

    const { periodKey } = this.resolvePeriodKey(cfg);
    await this.ensureAllowance(
      String(user._id),
      user.fullName,
      user.code,
      periodKey,
      cfg.monthlyMinutes,
    );

    // Atomic guarded deduction prevents concurrent overspend
    const deducted = await this.allowanceModel
      .findOneAndUpdate(
        {
          employeeId: String(user._id),
          periodKey,
          $expr: {
            $lte: [
              { $add: ["$usedMinutes", dto.requestedMinutes] },
              "$totalMinutes",
            ],
          },
        },
        { $inc: { usedMinutes: dto.requestedMinutes } },
        { new: true },
      )
      .lean();

    if (!deducted) {
      const current = await this.allowanceModel
        .findOne({ employeeId: String(user._id), periodKey })
        .lean();
      const remaining = Math.max(
        0,
        (current?.totalMinutes ?? cfg.monthlyMinutes) -
          (current?.usedMinutes ?? 0),
      );
      throw new BadRequestException(
        `الرصيد الشهري المتبقي (${remaining} دقيقة) غير كافٍ للطلب (${dto.requestedMinutes} دقيقة).`,
      );
    }

    const created = await this.requestModel.create({
      employeeId: String(user._id),
      employeeName: user.fullName,
      employeeCode: user.code,
      departmentId: user.departmentId,
      dateKey: dto.dateKey,
      periodKey,
      requestedMinutes: dto.requestedMinutes,
      reason: dto.reason?.trim() ?? "",
      status: "approved",
      autoApproved: true,
    });

    await this.recalculateAttendanceForDate(String(user._id), dto.dateKey);

    await this.auditService.record({
      actorId: String(user._id),
      actorName: user.fullName,
      actorRole: user.roleId,
      module: "late_permission",
      actionType: "auto_approve",
      targetEmployeeId: String(user._id),
      targetEmployeeName: user.fullName,
      relatedEntityId: String(created._id),
      previousValue: {
        usedMinutes: deducted.usedMinutes - dto.requestedMinutes,
      },
      updatedValue: {
        usedMinutes: deducted.usedMinutes,
        dateKey: dto.dateKey,
        requestedMinutes: dto.requestedMinutes,
      },
      note: dto.reason?.trim() ?? "",
    });

    return {
      id: String(created._id),
      status: created.status,
      remainingMinutes: Math.max(0, deducted.totalMinutes - deducted.usedMinutes),
    };
  }

  async cancelRequest(
    id: string,
    actor: { userId: string; fullName: string; roleId: string },
    allowAnyEmployee: boolean,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("الطلب غير موجود.");
    }

    const filter: Record<string, unknown> = { _id: id, status: "approved" };
    if (!allowAnyEmployee) {
      filter.employeeId = actor.userId;
    }

    // Atomic state transition prevents duplicate restoration
    const cancelled = await this.requestModel
      .findOneAndUpdate(
        filter,
        {
          $set: {
            status: "cancelled",
            cancelledById: actor.userId,
            cancelledByName: actor.fullName,
            cancelledAt: new Date(),
          },
        },
        { new: true },
      )
      .lean();

    if (!cancelled) {
      throw new BadRequestException(
        "الطلب غير موجود أو تم إلغاؤه مسبقاً أو لا تملك صلاحية إلغائه.",
      );
    }

    const restored = await this.allowanceModel
      .findOneAndUpdate(
        { employeeId: cancelled.employeeId, periodKey: cancelled.periodKey },
        { $inc: { usedMinutes: -cancelled.requestedMinutes } },
        { new: true },
      )
      .lean();

    if (restored && restored.usedMinutes < 0) {
      await this.allowanceModel.updateOne(
        { _id: restored._id },
        { $set: { usedMinutes: 0 } },
      );
    }

    await this.recalculateAttendanceForDate(
      cancelled.employeeId,
      cancelled.dateKey,
    );

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "late_permission",
      actionType: "cancel_and_restore",
      targetEmployeeId: cancelled.employeeId,
      targetEmployeeName: cancelled.employeeName,
      relatedEntityId: String(cancelled._id),
      previousValue: { status: "approved" },
      updatedValue: {
        status: "cancelled",
        restoredMinutes: cancelled.requestedMinutes,
      },
    });

    return { id: String(cancelled._id), status: "cancelled" };
  }

  async listAll() {
    const cfg = await this.getConfig();
    const { periodKey, nextRenewalLabel } = this.resolvePeriodKey(cfg);
    const [requests, allowances] = await Promise.all([
      this.requestModel.find().sort({ createdAt: -1 }).limit(150).lean(),
      this.allowanceModel.find({ periodKey }).sort({ employeeName: 1 }).lean(),
    ]);

    return {
      config: cfg,
      periodKey,
      nextRenewalLabel,
      allowances: allowances.map((a) => ({
        id: String(a._id),
        employeeId: a.employeeId,
        employeeName: a.employeeName,
        employeeCode: a.employeeCode,
        totalMinutes: a.totalMinutes,
        usedMinutes: a.usedMinutes,
        remainingMinutes: Math.max(0, a.totalMinutes - a.usedMinutes),
      })),
      requests: requests.map((r) => ({
        id: String(r._id),
        employeeId: r.employeeId,
        employeeName: r.employeeName,
        employeeCode: r.employeeCode,
        dateKey: r.dateKey,
        periodKey: r.periodKey,
        requestedMinutes: r.requestedMinutes,
        reason: r.reason,
        status: r.status,
        autoApproved: r.autoApproved,
        createdAt: (r as unknown as { createdAt?: Date }).createdAt ?? null,
      })),
    };
  }
}
