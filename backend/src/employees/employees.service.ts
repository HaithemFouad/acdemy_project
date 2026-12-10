import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import * as bcrypt from "bcryptjs";
import { randomBytes, randomInt } from "crypto";
import { Model, Types } from "mongoose";
import {
  resolveDashboardRoute,
  WORKSPACE_DEFAULT_PERMISSIONS,
} from "../auth/role-permissions";
import { MailService } from "../mail/mail.service";
import {
  AttendanceLog,
  AttendanceLogDocument,
} from "../schemas/attendance-log.schema";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import {
  EmployeeTransfer,
  EmployeeTransferDocument,
} from "../schemas/employee-transfer.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { CreateEmployeeDto, UpdateEmployeeDto } from "./employees.dto";

const ROLE_DASHBOARDS: Record<string, string> = {
  ceo: "/admin/overview",
  admin: "/admin/overview",
  hr: "/admin/people/dashboard",
  team_lead: "/admin/overview",
  technical: "/admin/overview",
  accountant: "/admin/overview",
  cs: "/admin/overview",
  assist: "/admin/overview",
};

@Injectable()
export class EmployeesService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Branch.name)
    private readonly branchModel: Model<BranchDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
    @InjectModel(AttendanceLog.name)
    private readonly logModel: Model<AttendanceLogDocument>,
    @InjectModel(EmployeeTransfer.name)
    private readonly transferModel: Model<EmployeeTransferDocument>,
    private readonly mailService: MailService,
  ) {}

  private formatEmployee(
    u: User & { _id: unknown; createdAt?: Date },
    dept?: Department | null,
  ) {
    return {
      id: String(u._id),
      code: u.code,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone ?? "",
      jobTitle: u.jobTitle ?? "",
      team: u.team ?? null,
      hiredAt: u.hiredAt
        ? new Date(u.hiredAt).toISOString()
        : u.createdAt
          ? new Date(u.createdAt).toISOString()
          : "",
      baseSalary: u.baseSalary ?? 0,
      roleId: u.roleId,
      branchId: u.branchId,
      departmentId: u.departmentId,
      departmentName: dept?.nameAr ?? u.departmentId,
      workMode: u.workMode,
      workStart: dept?.shiftStartHHmm ?? "11:00",
      workEnd: dept?.shiftEndHHmm ?? "20:00",
      status: u.isActive ? ("active" as const) : ("inactive" as const),
      attendanceRequired: u.attendanceRequired,
      permissions: u.permissions ?? [],
    };
  }

  async list() {
    const [users, depts] = await Promise.all([
      this.userModel.find().sort({ createdAt: -1 }).lean(),
      this.deptModel.find().lean(),
    ]);

    const deptMap = new Map(depts.map((d) => [d.departmentId, d]));
    return users.map((u) =>
      this.formatEmployee(u, deptMap.get(u.departmentId)),
    );
  }

  async getProfile(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    const user = await this.userModel.findById(id).lean();
    if (!user) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    const [branch, dept, logs, transfers] = await Promise.all([
      this.branchModel.findOne({ branchId: user.branchId }).lean(),
      this.deptModel.findOne({ departmentId: user.departmentId }).lean(),
      this.logModel
        .find({ employeeId: String(user._id) })
        .sort({ dateKey: -1, createdAt: -1 })
        .limit(30)
        .lean(),
      this.transferModel
        .find({ employeeId: String(user._id) })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    const onTimeDays = logs.filter(
      (l) => l.outcome === "accepted_on_time",
    ).length;
    const lateDays = logs.filter((l) => l.lateMinutes > 0).length;
    const totalDelayMinutes = logs.reduce(
      (sum, l) => sum + (l.lateMinutes ?? 0),
      0,
    );

    return {
      employee: this.formatEmployee(user, dept),
      branch: branch
        ? {
            branchId: branch.branchId,
            nameAr: branch.nameAr,
            type: branch.type,
            timezone: branch.timezone,
          }
        : null,
      department: dept
        ? {
            departmentId: dept.departmentId,
            nameAr: dept.nameAr,
            managerName: dept.managerName,
            shiftStartHHmm: dept.shiftStartHHmm,
            shiftEndHHmm: dept.shiftEndHHmm,
            graceMinutes: dept.graceMinutes,
          }
        : null,
      attendance: {
        totalDays: logs.length,
        onTimeDays,
        lateDays,
        totalDelayMinutes,
        logs: logs.map((l) => ({
          id: String(l._id),
          dateKey: l.dateKey,
          checkInAt: l.checkInAt ? new Date(l.checkInAt).toISOString() : null,
          checkOutAt: l.checkOutAt
            ? new Date(l.checkOutAt).toISOString()
            : null,
          lateMinutes: l.lateMinutes ?? 0,
          outcome: l.outcome,
        })),
      },
      transfers: transfers.map((t) => {
        const created = (t as unknown as { createdAt?: Date }).createdAt;
        return {
          id: String(t._id),
          fromDepartmentName: t.fromDepartmentName,
          toDepartmentName: t.toDepartmentName,
          toLeadName: t.toLeadName,
          reason: t.reason,
          createdAt: created ? new Date(created).toISOString() : "",
        };
      }),
    };
  }

  async update(id: string, dto: UpdateEmployeeDto, callerRoleId: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    if (
      dto.roleId &&
      (dto.roleId === "ceo" || dto.roleId === "admin") &&
      callerRoleId !== "ceo"
    ) {
      throw new ForbiddenException(
        "فقط المدير التنفيذي (CEO) يمكنه تعيين صلاحيات CEO أو Admin.",
      );
    }

    if (dto.email !== undefined) {
      const normalized = dto.email.trim().toLowerCase();
      if (normalized !== user.email) {
        const duplicate = await this.userModel
          .findOne({ email: normalized, _id: { $ne: user._id } })
          .lean();
        if (duplicate) {
          throw new ConflictException(
            "البريد الإلكتروني مسجل لموظف آخر بالفعل.",
          );
        }
        user.email = normalized;
      }
    }

    if (dto.branchId !== undefined) {
      const branchExists = await this.branchModel.exists({
        branchId: dto.branchId,
      });
      if (!branchExists) {
        throw new NotFoundException("الفرع المحدد غير موجود.");
      }
      user.branchId = dto.branchId;
    }

    if (dto.departmentId !== undefined) {
      const deptExists = await this.deptModel.exists({
        departmentId: dto.departmentId,
      });
      if (!deptExists) {
        throw new NotFoundException("القسم المحدد غير موجود.");
      }
      user.departmentId = dto.departmentId;
    }

    if (dto.fullName !== undefined) user.fullName = dto.fullName.trim();
    if (dto.phone !== undefined) user.phone = dto.phone.trim();
    if (dto.jobTitle !== undefined) user.jobTitle = dto.jobTitle.trim();
    if (dto.team !== undefined) {
      user.team = dto.team && dto.team.trim() ? dto.team.trim() : null;
    }
    if (dto.roleId !== undefined) {
      user.roleId = dto.roleId;
      user.dashboardRoute = ROLE_DASHBOARDS[dto.roleId] ?? "/admin/overview";
    }
    if (dto.workMode !== undefined) user.workMode = dto.workMode;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;
    if (dto.attendanceRequired !== undefined) {
      user.attendanceRequired = dto.attendanceRequired;
    }
    if (dto.baseSalary !== undefined) user.baseSalary = dto.baseSalary;
    if (dto.permissions !== undefined) {
      const sanitized =
        callerRoleId === "ceo"
          ? dto.permissions
          : dto.permissions.filter((p) => p !== "*");
      const merged = sanitized.includes("*")
        ? ["*"]
        : Array.from(new Set([...WORKSPACE_DEFAULT_PERMISSIONS, ...sanitized]));
      user.permissions = merged;
      user.dashboardRoute = resolveDashboardRoute(user.roleId, merged);
    } else if (dto.roleId !== undefined) {
      user.dashboardRoute = resolveDashboardRoute(
        user.roleId,
        user.permissions ?? [],
      );
    }

    await user.save();
    const dept = await this.deptModel
      .findOne({ departmentId: user.departmentId })
      .lean();

    return { employee: this.formatEmployee(user.toObject(), dept) };
  }

  async remove(id: string, callerUserId: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    if (id === callerUserId) {
      throw new ForbiddenException("لا يمكنك حذف حسابك الشخصي.");
    }

    const user = await this.userModel.findById(id).lean();
    if (!user) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    if (user.roleId === "ceo") {
      throw new ForbiddenException("لا يمكن حذف حساب المدير التنفيذي (CEO).");
    }

    await this.userModel.deleteOne({ _id: id });
    return { ok: true, deletedId: id };
  }

  async create(dto: CreateEmployeeDto, callerRoleId: string) {
    if (
      (dto.roleId === "ceo" || dto.roleId === "admin") &&
      callerRoleId !== "ceo"
    ) {
      throw new ForbiddenException(
        "فقط المدير التنفيذي (CEO) يمكنه إنشاء حساب بصلاحيات CEO أو Admin.",
      );
    }

    const email = dto.email.trim().toLowerCase();
    const existing = await this.userModel.findOne({ email }).lean();
    if (existing) {
      throw new ConflictException("البريد الإلكتروني مسجل لموظف آخر بالفعل.");
    }

    const tempPassword = `HRA-${randomBytes(6).toString("hex")}`;
    const passwordHash = await bcrypt.hash(tempPassword, 10);
    const code = `EMP-${randomInt(1000, 9999)}`;

    const [branchExists, dept] = await Promise.all([
      this.branchModel.exists({ branchId: dto.branchId }),
      this.deptModel.findOne({ departmentId: dto.departmentId }).lean(),
    ]);
    if (!branchExists) {
      throw new NotFoundException("الفرع المحدد غير موجود.");
    }
    if (!dept) {
      throw new NotFoundException("القسم المحدد غير موجود.");
    }

    if (dto.isDepartmentLead && dept) {
      await this.deptModel.updateOne(
        { departmentId: dto.departmentId },
        { $set: { managerName: dto.fullName.trim() } },
      );
    }

    const resolvedPermissions = (() => {
      if (dto.roleId === "ceo" || dto.roleId === "admin") {
        return ["*"];
      }
      if (dto.permissions && dto.permissions.length > 0) {
        const sanitized =
          callerRoleId === "ceo"
            ? dto.permissions
            : dto.permissions.filter((p) => p !== "*");
        return sanitized.includes("*")
          ? ["*"]
          : Array.from(
              new Set([...WORKSPACE_DEFAULT_PERMISSIONS, ...sanitized]),
            );
      }
      return [...WORKSPACE_DEFAULT_PERMISSIONS];
    })();

    const created = await this.userModel.create({
      email,
      passwordHash,
      fullName: dto.fullName.trim(),
      phone: dto.phone?.trim() ?? "",
      jobTitle: dto.jobTitle?.trim() ?? "",
      team: dto.team?.trim() ? dto.team.trim() : null,
      hiredAt: new Date(),
      code,
      roleId: dto.roleId,
      branchId: dto.branchId,
      departmentId: dto.departmentId,
      workMode: dto.workMode,
      dashboardRoute: resolveDashboardRoute(dto.roleId, resolvedPermissions),
      permissions: resolvedPermissions,
      isActive: true,
      mustChangePassword: true,
    });

    const emailDelivery =
      dto.sendOnboardingEmail !== false
        ? await this.mailService.sendOnboardingEmail({
            toEmail: email,
            fullName: created.fullName,
            departmentName: dept?.nameAr ?? dto.departmentId,
            temporaryPassword: tempPassword,
          })
        : {
            sent: false,
            reason: "SKIPPED_BY_HR",
            portalUrl: "https://haithem.tech/admin/login",
          };

    return {
      employee: {
        id: String(created._id),
        code: created.code,
        fullName: created.fullName,
        email: created.email,
        roleId: created.roleId,
        branchId: created.branchId,
        departmentId: created.departmentId,
        departmentName: dept?.nameAr ?? dto.departmentId,
        workMode: created.workMode,
        workStart: dept?.shiftStartHHmm ?? "11:00",
        workEnd: dept?.shiftEndHHmm ?? "20:00",
        status: "active",
      },
      temporaryPassword: tempPassword,
      emailDelivery,
    };
  }
}
