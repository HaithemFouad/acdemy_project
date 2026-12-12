import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import * as bcrypt from "bcryptjs";
import { Model } from "mongoose";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { User, UserDocument } from "../schemas/user.schema";

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Branch.name) private readonly branchModel: Model<BranchDocument>,
    @InjectModel(Department.name)
    private readonly departmentModel: Model<DepartmentDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedBranches();
    await this.migrateDepartmentEnglishNames();
    if (process.env.NODE_ENV === "production") {
      this.logger.log("Production mode: skipping default dev user/dept seed.");
      return;
    }
    await this.seedDepartments();
    await this.seedUsers();
  }

  private async migrateDepartmentEnglishNames(): Promise<void> {
    const defaults: Array<{ departmentId: string; nameEn: string }> = [
      { departmentId: "hr", nameEn: "Human Resources" },
      { departmentId: "tech", nameEn: "Technical & Academic" },
      { departmentId: "finance", nameEn: "Accounting & Finance" },
      { departmentId: "cs", nameEn: "Customer Service" },
      { departmentId: "admin", nameEn: "Administration & Operations" },
    ];
    for (const d of defaults) {
      await this.departmentModel.updateOne(
        {
          departmentId: d.departmentId,
          $or: [{ nameEn: { $exists: false } }, { nameEn: "" }],
        },
        { $set: { nameEn: d.nameEn } },
      );
    }
    await this.departmentModel.updateMany(
      {
        nameAr: /تسويق/i,
        $or: [{ nameEn: { $exists: false } }, { nameEn: "" }],
      },
      { $set: { nameEn: "Marketing" } },
    );
  }

  private async seedBranches(): Promise<void> {
    const branches = [
      {
        branchId: "br_cairo",
        nameAr: "فرع القاهرة (مدينة نصر)",
        timezone: "Africa/Cairo",
        type: "physical",
        lat: 30.06896,
        lng: 31.35229,
        radiusMeters: 150,
      },
      {
        branchId: "br_damietta",
        nameAr: "فرع دمياط الجديدة",
        timezone: "Africa/Cairo",
        type: "physical",
        lat: 31.4368,
        lng: 31.667,
        radiusMeters: 150,
      },
      {
        branchId: "br_online",
        nameAr: "الفرع الافتراضي (عن بُعد)",
        timezone: "Africa/Cairo",
        type: "virtual",
        lat: 30.06896,
        lng: 31.35229,
        radiusMeters: 0,
      },
    ];

    for (const b of branches) {
      await this.branchModel.updateOne(
        { branchId: b.branchId },
        { $setOnInsert: b },
        { upsert: true },
      );
    }
  }

  private async seedDepartments(): Promise<void> {
    const depts = [
      {
        departmentId: "hr",
        nameAr: "الموارد البشرية (HR)",
        branchId: "br_cairo",
        managerName: "سارة محمود حسن",
        shiftStartHHmm: "11:00",
        shiftEndHHmm: "20:00",
        earlyCheckInMinutes: 30,
        graceMinutes: 10,
        qrCheckInCutoffMinutes: 15,
      },
      {
        departmentId: "tech",
        nameAr: "الشؤون الأكاديمية والتقنية",
        branchId: "br_cairo",
        managerName: "زياد إبراهيم الفاسي",
        shiftStartHHmm: "10:00",
        shiftEndHHmm: "18:00",
        earlyCheckInMinutes: 30,
        graceMinutes: 10,
        qrCheckInCutoffMinutes: 15,
      },
      {
        departmentId: "finance",
        nameAr: "المالية والحسابات",
        branchId: "br_cairo",
        managerName: "ياسمين فتحي",
        shiftStartHHmm: "09:00",
        shiftEndHHmm: "17:00",
        earlyCheckInMinutes: 30,
        graceMinutes: 10,
        qrCheckInCutoffMinutes: 15,
      },
      {
        departmentId: "cs",
        nameAr: "خدمة العملاء",
        branchId: "br_cairo",
        managerName: "عمر طارق",
        shiftStartHHmm: "11:00",
        shiftEndHHmm: "20:00",
        earlyCheckInMinutes: 30,
        graceMinutes: 10,
        qrCheckInCutoffMinutes: 15,
      },
      {
        departmentId: "admin",
        nameAr: "الإدارة والعمليات",
        branchId: "br_cairo",
        managerName: "د. طارق المنصور",
        shiftStartHHmm: "10:00",
        shiftEndHHmm: "18:00",
        earlyCheckInMinutes: 30,
        graceMinutes: 10,
        qrCheckInCutoffMinutes: 15,
      },
    ];

    for (const d of depts) {
      await this.departmentModel.updateOne(
        { departmentId: d.departmentId },
        { $setOnInsert: d },
        { upsert: true },
      );
    }
  }

  private async seedUsers(): Promise<void> {
    const ceoHash = await bcrypt.hash("CeoAcademy@2026", 10);

    await this.userModel.deleteMany({
      email: {
        $in: [
          "sara.hr@hra.academy",
          "ziyad.tech@hra.academy",
          "omar.cs@hra.academy",
        ],
      },
    });

    const users = [
      {
        email: "ceo@humanraising.com",
        passwordHash: ceoHash,
        fullName: "CEO Academy",
        code: "CEO-0001",
        roleId: "ceo",
        branchId: "br_cairo",
        departmentId: "admin",
        workMode: "office",
        dashboardRoute: "/admin/overview",
        permissions: ["*"],
        isActive: true,
        attendanceRequired: false,
      },
    ];

    for (const u of users) {
      const { attendanceRequired, ...rest } = u;
      await this.userModel.updateOne(
        { email: u.email },
        {
          $setOnInsert: u.roleId === "ceo" ? rest : u,
          ...(u.roleId === "ceo" ? { $set: { attendanceRequired } } : {}),
        },
        { upsert: true },
      );
    }

    this.logger.log("MongoDB seed verified (CEO Academy, Branches, Departments).");
  }
}
