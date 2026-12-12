import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import type { TokenAudience } from "../auth/audience.guard";
import { BranchAssignmentsService } from "../branch-assignments/branch-assignments.service";
import { LatePermissionsService } from "../late-permissions/late-permissions.service";
import {
  AttendanceLog,
  AttendanceLogDocument,
} from "../schemas/attendance-log.schema";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import type { ScanAttendanceDto } from "./attendance.dto";

export interface AuthenticatedUser {
  userId: string;
  email: string;
  fullName: string;
  code: string;
  roleId: string;
  branchId: string;
  departmentId: string;
  workMode: "office" | "remote";
  dashboardRoute: string;
  permissions: string[];
  attendanceRequired: boolean;
  aud: TokenAudience;
}

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(AttendanceLog.name)
    private readonly logModel: Model<AttendanceLogDocument>,
    @InjectModel(Branch.name)
    private readonly branchModel: Model<BranchDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
    @Optional()
    private readonly branchAssignmentsService?: BranchAssignmentsService,
    @Optional()
    private readonly latePermissionsService?: LatePermissionsService,
  ) {}

  async getTodayStatus(user: AuthenticatedUser) {
    const effective = this.branchAssignmentsService
      ? await this.branchAssignmentsService.getEffectiveBranchId(user.userId)
      : null;
    const effectiveBranchId = effective?.branchId ?? user.branchId;

    const branch = await this.branchModel
      .findOne({ branchId: effectiveBranchId })
      .lean();
    const dept = await this.deptModel
      .findOne({ departmentId: user.departmentId })
      .lean();

    const tz = branch?.timezone ?? "Africa/Cairo";
    const { dateKey, minutesNow } = this.getBranchTimeInfo(tz);
    const shiftStart = this.parseHHmm(dept?.shiftStartHHmm ?? "11:00");
    const shiftEnd = this.parseHHmm(dept?.shiftEndHHmm ?? "20:00");

    const record = await this.logModel
      .findOne({ employeeId: user.userId, dateKey })
      .lean();

    const status = !record
      ? "not_checked_in"
      : record.checkOutAt
        ? "checked_out"
        : "checked_in";

    return {
      dateKey,
      timezone: tz,
      serverMinutesNow: minutesNow,
      status,
      checkOutUnlocked: minutesNow >= shiftEnd,
      schedule: {
        shiftStartHHmm: dept?.shiftStartHHmm ?? "11:00",
        shiftEndHHmm: dept?.shiftEndHHmm ?? "20:00",
        earlyCheckInMinutes: dept?.earlyCheckInMinutes ?? 30,
        graceMinutes: dept?.graceMinutes ?? 10,
        earlyWindowOpensAtMinutes:
          shiftStart - (dept?.earlyCheckInMinutes ?? 30),
      },
      record: record ?? null,
    };
  }

  async checkIn(user: AuthenticatedUser, dto: ScanAttendanceDto) {
    return this.processAttendanceAction(user, dto, "CHECK_IN");
  }

  async checkOut(user: AuthenticatedUser, dto: ScanAttendanceDto) {
    return this.processAttendanceAction(user, dto, "CHECK_OUT");
  }

  async getHistory(user: AuthenticatedUser) {
    const canViewAll =
      user.aud === "web_admin" &&
      (user.roleId === "ceo" || user.roleId === "hr");
    const filter = canViewAll ? {} : { employeeId: user.userId };
    const items = await this.logModel
      .find(filter)
      .sort({ dateKey: -1, createdAt: -1 })
      .limit(100)
      .lean();
    return { scope: canViewAll ? "all" : "self", items };
  }

  private async processAttendanceAction(
    user: AuthenticatedUser,
    dto: ScanAttendanceDto,
    expectedAction: "CHECK_IN" | "CHECK_OUT",
  ) {
    if (user.roleId === "ceo" || user.attendanceRequired === false) {
      throw new ForbiddenException(
        "هذا الحساب معفى من تسجيل الحضور والانصراف.",
      );
    }

    if (dto.isMockSuspected) {
      throw new BadRequestException(
        "تم اكتشاف موقع وهمي (Mock GPS) — يرجى تعطيله والمحاولة مجدداً.",
      );
    }

    const effective = this.branchAssignmentsService
      ? await this.branchAssignmentsService.getEffectiveBranchId(user.userId)
      : null;
    const effectiveBranchId = effective?.branchId ?? user.branchId;

    const branch = await this.branchModel
      .findOne({ branchId: effectiveBranchId })
      .lean();
    if (!branch) {
      throw new NotFoundException("الفرع غير موجود.");
    }

    const dept = await this.deptModel
      .findOne({ departmentId: user.departmentId })
      .lean();
    const tz = branch.timezone ?? "Africa/Cairo";
    const { dateKey, minutesNow } = this.getBranchTimeInfo(tz);
    const now = new Date();

    const approvedLateMinutes =
      expectedAction === "CHECK_IN" && this.latePermissionsService
        ? await this.latePermissionsService.getApprovedMinutesForDate(
            user.userId,
            dateKey,
          )
        : 0;

    const windowCheck = this.checkTimeWindow(
      expectedAction,
      minutesNow,
      dept,
      approvedLateMinutes,
    );
    if (!windowCheck.open) {
      throw new ForbiddenException(windowCheck.reasonAr);
    }

    let distanceMeters = 0;
    let pendingReview = false;
    if (user.workMode === "office") {
      distanceMeters = this.haversineMeters(
        dto.lat,
        dto.lng,
        branch.lat,
        branch.lng,
      );
      if (distanceMeters > branch.radiusMeters) {
        throw new ForbiddenException(
          `أنت خارج نطاق الفرع (${distanceMeters}م من أصل ${branch.radiusMeters}م المسموح بها).`,
        );
      }
      if (dto.accuracyMeters > 100) {
        pendingReview = true;
      }
    }

    let checkoutLog: AttendanceLogDocument | null = null;
    if (expectedAction === "CHECK_IN") {
      const existing = await this.logModel
        .findOne({ employeeId: user.userId, dateKey })
        .lean();
      if (existing?.checkInAt) {
        throw new ConflictException("تم تسجيل حضورك اليوم مسبقاً.");
      }
    } else {
      checkoutLog = await this.logModel
        .findOne({ employeeId: user.userId, dateKey })
        .exec();
      if (!checkoutLog?.checkInAt) {
        throw new BadRequestException(
          "لا يمكن تسجيل الانصراف قبل تسجيل الحضور اليوم.",
        );
      }
      if (checkoutLog.checkOutAt) {
        throw new ConflictException("تم تسجيل انصرافك اليوم مسبقاً.");
      }
    }

    if (expectedAction === "CHECK_IN") {
      const shiftStart = this.parseHHmm(dept?.shiftStartHHmm ?? "11:00");
      const rawLateMinutes = Math.max(0, minutesNow - shiftStart);
      const approvedLateMinutes = this.latePermissionsService
        ? await this.latePermissionsService.getApprovedMinutesForDate(
            user.userId,
            dateKey,
          )
        : 0;
      const lateMinutes = Math.max(0, rawLateMinutes - approvedLateMinutes);

      const record = await this.logModel.create({
        employeeId: user.userId,
        employeeCode: user.code,
        employeeName: user.fullName,
        branchId: effectiveBranchId,
        departmentId: user.departmentId,
        dateKey,
        checkInAt: now,
        lateMinutes,
        rawLateMinutes,
        excusedLateMinutes: approvedLateMinutes,
        checkInDistanceMeters: distanceMeters,
        outcome: pendingReview
          ? "pending_hr_review"
          : lateMinutes > 0
            ? "accepted_late"
            : "accepted_on_time",
      });

      return {
        ok: true,
        outcome: record.outcome,
        lateMinutes,
        distanceMeters,
        messageAr:
          lateMinutes > 0
            ? `تم تسجيل الحضور (تأخير ${lateMinutes} دقيقة).`
            : "تم تسجيل الحضور في الموعد بنجاح.",
        record,
      };
    }

    if (!checkoutLog) {
      throw new BadRequestException(
        "لا يمكن تسجيل الانصراف دون وجود عملية حضور صحيحة اليوم.",
      );
    }

    checkoutLog.checkOutAt = now;
    checkoutLog.checkOutDistanceMeters = distanceMeters;
    await checkoutLog.save();

    return {
      ok: true,
      outcome: pendingReview ? "pending_hr_review" : "accepted_on_time",
      distanceMeters,
      messageAr: "تم تسجيل الانصراف بنجاح وفق توقيت الخادم.",
      record: checkoutLog,
    };
  }

  private checkTimeWindow(
    actionType: "CHECK_IN" | "CHECK_OUT",
    minutesNow: number,
    dept: Department | null,
    approvedLateMinutes = 0,
  ): { open: boolean; reasonAr: string } {
    const shiftStart = this.parseHHmm(dept?.shiftStartHHmm ?? "11:00");
    const earlyStart = shiftStart - (dept?.earlyCheckInMinutes ?? 30);
    const cutoff =
      shiftStart + (dept?.qrCheckInCutoffMinutes ?? 15) + approvedLateMinutes;
    const shiftEnd = this.parseHHmm(dept?.shiftEndHHmm ?? "20:00");

    if (actionType === "CHECK_IN") {
      if (minutesNow < earlyStart) {
        return {
          open: false,
          reasonAr: `يُفتح الحضور قبل الدوام بـ ${dept?.earlyCheckInMinutes ?? 30} دقيقة.`,
        };
      }
      if (minutesNow > cutoff) {
        return {
          open: false,
          reasonAr:
            "أُغلق وقت الحضور التلقائي — يرجى إرسال طلب استثناء للموارد البشرية.",
        };
      }
      return { open: true, reasonAr: "نافذة تسجيل الحضور متاحة الآن." };
    }

    if (minutesNow < shiftEnd) {
      return {
        open: false,
        reasonAr: `لا يُسمح بتسجيل الانصراف قبل الساعة ${dept?.shiftEndHHmm ?? "20:00"}.`,
      };
    }
    return { open: true, reasonAr: "نافذة تسجيل الانصراف متاحة الآن." };
  }

  private parseHHmm(hhmm: string): number {
    const [h, m] = hhmm.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  private getBranchTimeInfo(timezone: string): {
    dateKey: string;
    minutesNow: number;
  } {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const get = (type: string) =>
      parts.find((p) => p.type === type)?.value ?? "00";
    const dateKey = `${get("year")}-${get("month")}-${get("day")}`;
    const hour = Number(get("hour")) % 24;
    const minute = Number(get("minute"));
    return { dateKey, minutesNow: hour * 60 + minute };
  }

  private haversineMeters(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const R = 6371000;
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }
}
