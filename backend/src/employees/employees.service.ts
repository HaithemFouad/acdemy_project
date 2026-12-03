import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import * as bcrypt from "bcryptjs";
import { randomBytes, randomInt } from "crypto";
import { Model } from "mongoose";
import { MailService } from "../mail/mail.service";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { CreateEmployeeDto } from "./employees.dto";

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
    private readonly mailService: MailService,
  ) {}

  async list() {
    const [users, depts] = await Promise.all([
      this.userModel.find().sort({ createdAt: -1 }).lean(),
      this.deptModel.find().lean(),
    ]);

    const deptMap = new Map(depts.map((d) => [d.departmentId, d]));

    return users.map((u) => {
      const dept = deptMap.get(u.departmentId);
      return {
        id: String(u._id),
        code: u.code,
        fullName: u.fullName,
        email: u.email,
        roleId: u.roleId,
        branchId: u.branchId,
        departmentId: u.departmentId,
        departmentName: dept?.nameAr ?? u.departmentId,
        workMode: u.workMode,
        workStart: dept?.shiftStartHHmm ?? "11:00",
        workEnd: dept?.shiftEndHHmm ?? "20:00",
        status: u.isActive ? "active" : "inactive",
      };
    });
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

    const created = await this.userModel.create({
      email,
      passwordHash,
      fullName: dto.fullName.trim(),
      code,
      roleId: dto.roleId,
      branchId: dto.branchId,
      departmentId: dto.departmentId,
      workMode: dto.workMode,
      dashboardRoute: ROLE_DASHBOARDS[dto.roleId] ?? "/admin/overview",
      permissions: dto.roleId === "ceo" ? ["*"] : ["people.attendance.view"],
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
            appDownloadUrl:
              "https://humanraising.com/apps/hra-attendance.apk",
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
