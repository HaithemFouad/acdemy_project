import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { AuditService } from "../audit/audit.service";
import {
  AfterHoursPermission,
  AfterHoursPermissionDocument,
} from "../schemas/after-hours-permission.schema";
import {
  LoginAuditLog,
  LoginAuditLogDocument,
} from "../schemas/login-audit-log.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { CreateAfterHoursDto, UpdateAfterHoursDto } from "./after-hours.dto";

@Injectable()
export class AfterHoursService {
  constructor(
    @InjectModel(AfterHoursPermission.name)
    private readonly permModel: Model<AfterHoursPermissionDocument>,
    @InjectModel(LoginAuditLog.name)
    private readonly loginAuditModel: Model<LoginAuditLogDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly auditService: AuditService,
  ) {}

  async findActivePermission(employeeId: string, now = new Date()) {
    return this.permModel
      .findOne({
        employeeId,
        status: "active",
        $or: [
          { validTo: null },
          { validFrom: { $lte: now }, validTo: { $gte: now } },
        ],
      })
      .sort({ createdAt: -1 })
      .lean();
  }

  async recordLoginAudit(params: {
    employeeId: string;
    employeeName: string;
    email: string;
    mode: "regular_shift" | "after_hours_permission" | "ceo_exempt";
    permissionId?: string | null;
    ipAddress?: string;
    branchId?: string;
    attendanceTouched: boolean;
    note?: string;
  }) {
    await this.loginAuditModel.create({
      employeeId: params.employeeId,
      employeeName: params.employeeName,
      email: params.email,
      mode: params.mode,
      permissionId: params.permissionId ?? null,
      ipAddress: params.ipAddress ?? "",
      branchId: params.branchId ?? "",
      attendanceTouched: params.attendanceTouched,
      note: params.note ?? "",
    });
  }

  async list() {
    const now = new Date();
    const [items, loginLogs] = await Promise.all([
      this.permModel.find().sort({ createdAt: -1 }).lean(),
      this.loginAuditModel.find().sort({ createdAt: -1 }).limit(100).lean(),
    ]);

    return {
      items: items.map((p) => ({
        id: String(p._id),
        employeeId: p.employeeId,
        employeeCode: p.employeeCode,
        employeeName: p.employeeName,
        validFrom: p.validFrom,
        validTo: p.validTo,
        reason: p.reason,
        status: p.status,
        isCurrentlyValid:
          p.status === "active" &&
          (p.validTo == null ||
            ((p.validFrom == null || new Date(p.validFrom) <= now) &&
              new Date(p.validTo) >= now)),
        grantedByName: p.grantedByName,
        modifiedByName: p.modifiedByName,
        revokedByName: p.revokedByName,
        revokedAt: p.revokedAt,
      })),
      loginLogs: loginLogs.map((l) => ({
        id: String(l._id),
        employeeId: l.employeeId,
        employeeName: l.employeeName,
        email: l.email,
        mode: l.mode,
        permissionId: l.permissionId,
        ipAddress: l.ipAddress,
        branchId: l.branchId,
        attendanceTouched: l.attendanceTouched,
        note: l.note,
        createdAt: (l as unknown as { createdAt?: Date }).createdAt ?? null,
      })),
    };
  }

  async grant(
    dto: CreateAfterHoursDto,
    actor: { userId: string; fullName: string; roleId: string },
  ) {
    if (!Types.ObjectId.isValid(dto.employeeId)) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    const validFrom = dto.validFrom ? new Date(dto.validFrom) : new Date();
    const validTo = dto.validTo ? new Date(dto.validTo) : null;
    if (
      Number.isNaN(validFrom.getTime()) ||
      (validTo !== null && Number.isNaN(validTo.getTime()))
    ) {
      throw new BadRequestException("صيغة التاريخ غير صالحة.");
    }
    if (validTo !== null && validTo <= validFrom) {
      throw new BadRequestException(
        "وقت انتهاء الصلاحية يجب أن يكون بعد وقت البداية.",
      );
    }

    const user = await this.userModel.findById(dto.employeeId).lean();
    if (!user || !user.isActive) {
      throw new NotFoundException("الموظف غير موجود أو غير نشط.");
    }

    if (validTo === null) {
      const existingOpen = await this.permModel
        .findOne({
          employeeId: String(user._id),
          status: "active",
          validTo: null,
        })
        .lean();
      if (existingOpen) {
        throw new BadRequestException(
          "الموظف لديه بالفعل صلاحية دخول بعد الدوام نشطة ومستمرة.",
        );
      }
    }

    const created = await this.permModel.create({
      employeeId: String(user._id),
      employeeCode: user.code,
      employeeName: user.fullName,
      validFrom,
      validTo,
      reason: dto.reason?.trim() ?? "",
      status: "active",
      grantedById: actor.userId,
      grantedByName: actor.fullName,
    });

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "after_hours",
      actionType: "grant",
      targetEmployeeId: String(user._id),
      targetEmployeeName: user.fullName,
      relatedEntityId: String(created._id),
      updatedValue: { validFrom, validTo, status: "active" },
      note: dto.reason?.trim() ?? "",
    });

    return { id: String(created._id), status: created.status };
  }

  async modify(
    id: string,
    dto: UpdateAfterHoursDto,
    actor: { userId: string; fullName: string; roleId: string },
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("إذن الدخول غير موجود.");
    }
    const doc = await this.permModel.findById(id).exec();
    if (!doc) {
      throw new NotFoundException("إذن الدخول غير موجود.");
    }
    if (doc.status === "revoked") {
      throw new BadRequestException("لا يمكن تعديل إذن تم إلغاؤه مسبقاً.");
    }

    const prev = {
      validFrom: doc.validFrom,
      validTo: doc.validTo,
      reason: doc.reason,
    };

    const nextFrom = dto.validFrom
      ? new Date(dto.validFrom)
      : (doc.validFrom ?? new Date());
    const nextTo = dto.validTo ? new Date(dto.validTo) : doc.validTo;
    if (nextTo && nextTo <= nextFrom) {
      throw new BadRequestException(
        "وقت انتهاء الصلاحية يجب أن يكون بعد وقت البداية.",
      );
    }

    doc.validFrom = nextFrom;
    doc.validTo = nextTo;
    if (dto.reason !== undefined) doc.reason = dto.reason.trim();
    doc.modifiedById = actor.userId;
    doc.modifiedByName = actor.fullName;
    await doc.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "after_hours",
      actionType: "modify",
      targetEmployeeId: doc.employeeId,
      targetEmployeeName: doc.employeeName,
      relatedEntityId: String(doc._id),
      previousValue: prev,
      updatedValue: {
        validFrom: doc.validFrom,
        validTo: doc.validTo,
        reason: doc.reason,
      },
    });

    return { id: String(doc._id), status: doc.status };
  }

  async revoke(
    id: string,
    actor: { userId: string; fullName: string; roleId: string },
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("إذن الدخول غير موجود.");
    }
    const doc = await this.permModel.findById(id).exec();
    if (!doc) {
      throw new NotFoundException("إذن الدخول غير موجود.");
    }
    if (doc.status === "revoked") {
      return { id: String(doc._id), status: doc.status };
    }

    doc.status = "revoked";
    doc.revokedById = actor.userId;
    doc.revokedByName = actor.fullName;
    doc.revokedAt = new Date();
    await doc.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "after_hours",
      actionType: "revoke",
      targetEmployeeId: doc.employeeId,
      targetEmployeeName: doc.employeeName,
      relatedEntityId: String(doc._id),
      previousValue: { status: "active" },
      updatedValue: { status: "revoked" },
    });

    return { id: String(doc._id), status: doc.status };
  }
}
