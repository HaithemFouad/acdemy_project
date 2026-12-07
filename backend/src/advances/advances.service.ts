import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { randomInt } from "crypto";
import { Model, Types } from "mongoose";
import {
  AdvanceRequest,
  AdvanceRequestDocument,
} from "../schemas/advance-request.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type {
  CreateAdvanceRequestDto,
  UpdateAdvanceStatusDto,
} from "./advances.dto";

function mapDepartmentKey(
  deptId: string,
): "tech" | "growth" | "acad" | "support" | "finance" {
  const lower = deptId.toLowerCase();
  if (lower.includes("tech")) return "tech";
  if (lower.includes("cs") || lower.includes("support")) return "support";
  if (lower.includes("acc") || lower.includes("fin")) return "finance";
  if (lower.includes("acad") || lower.includes("teach")) return "acad";
  return "growth";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`;
  }
  return name.slice(0, 2);
}

@Injectable()
export class AdvancesService {
  constructor(
    @InjectModel(AdvanceRequest.name)
    private readonly advanceModel: Model<AdvanceRequestDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
  ) {}

  private formatItem(
    doc: AdvanceRequest & { _id: unknown; createdAt?: Date },
    orderIndex: number,
  ) {
    const monthly = doc.monthlyInstallment;
    const base = doc.baseSalarySnapshot || 0;
    const pct = base > 0 ? Math.round((monthly / base) * 1000) / 10 : 0;
    const withinCap = base === 0 || pct <= 50;
    const createdAt = doc.createdAt ? new Date(doc.createdAt) : new Date();

    const actionStatusChip =
      doc.status === "accounting"
        ? { label: "بانتظار رد المالية", tone: "secondary" as const }
        : doc.status === "approved"
          ? { label: "تم الاعتماد", tone: "tertiary" as const }
          : doc.status === "rejected"
            ? { label: "مرفوض مالياً", tone: "error" as const }
            : undefined;

    return {
      id: doc.requestCode || String(doc._id),
      dbId: String(doc._id),
      employeeId: doc.employeeId,
      employeeName: doc.employeeName,
      employeeInitials: getInitials(doc.employeeName),
      employeeCode: doc.employeeCode,
      jobTitle: doc.jobTitle || doc.departmentName,
      jobTitleFull: doc.jobTitle || doc.departmentName,
      departmentKey: mapDepartmentKey(doc.departmentId),
      departmentChip: doc.departmentName,
      departmentFull: doc.departmentName,
      amount: doc.amount,
      amountFormatted: doc.amount.toLocaleString("en-US"),
      installmentNote: `قسط مقترح: ${monthly.toLocaleString("en-US")} ج.م (${doc.installmentMonths} أشهر)`,
      installmentNoteTone: withinCap ? ("normal" as const) : ("error" as const),
      installmentsSummary: `${doc.installmentMonths} أشهر (${monthly.toLocaleString("en-US")} ج.م/شهرياً)`,
      monthlyInstallment: `${monthly.toLocaleString("en-US")} ج.م`,
      installmentMonths: `${doc.installmentMonths} أشهر`,
      salaryPercentLabel:
        base > 0
          ? `${pct}% (${withinCap ? "ضمن الحد 50%" : "يتجاوز 50%"})`
          : "غير محدد الراتب الأساسي",
      baseSalary: base > 0 ? `${base.toLocaleString("en-US")} ج.م` : "غير محدد",
      hireDateLabel: "مسجل في النظام",
      previousAdvancesNote: "متابعة عبر سجل السلف",
      reasonShort: doc.reason,
      reasonFull: doc.reason,
      submittedAt: createdAt.toLocaleDateString("ar-EG", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      submittedOrder: orderIndex,
      status: doc.status,
      avatarTone:
        doc.status === "rejected"
          ? ("error" as const)
          : doc.status === "approved"
            ? ("tertiary" as const)
            : doc.status === "accounting"
              ? ("secondary" as const)
              : ("primary" as const),
      actionStatusChip,
    };
  }

  async list() {
    const docs = await this.advanceModel
      .find()
      .sort({ createdAt: -1 })
      .lean();
    const total = docs.length;
    return {
      items: docs.map((d, idx) => this.formatItem(d, total - idx)),
    };
  }

  async create(dto: CreateAdvanceRequestDto) {
    if (!Types.ObjectId.isValid(dto.employeeId)) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    const user = await this.userModel.findById(dto.employeeId).lean();
    if (!user) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    const dept = await this.deptModel
      .findOne({ departmentId: user.departmentId })
      .lean();

    const year = new Date().getUTCFullYear();
    const requestCode = `ADV-${year}-${randomInt(100, 999)}`;
    const monthlyInstallment = Math.max(
      1,
      Math.round(dto.amount / dto.installmentMonths),
    );

    const created = await this.advanceModel.create({
      requestCode,
      employeeId: String(user._id),
      employeeName: user.fullName,
      employeeCode: user.code,
      jobTitle: user.jobTitle || dept?.nameAr || user.roleId,
      departmentId: user.departmentId,
      departmentName: dept?.nameAr ?? user.departmentId,
      baseSalarySnapshot: user.baseSalary ?? 0,
      amount: dto.amount,
      installmentMonths: dto.installmentMonths,
      monthlyInstallment,
      reason: dto.reason.trim(),
      status: "new",
    });

    return { item: this.formatItem(created.toObject(), 1) };
  }

  async updateStatus(
    idOrCode: string,
    dto: UpdateAdvanceStatusDto,
    callerName: string,
  ) {
    const filter = Types.ObjectId.isValid(idOrCode)
      ? { _id: idOrCode }
      : { requestCode: idOrCode };

    const updated = await this.advanceModel
      .findOneAndUpdate(
        filter,
        {
          $set: {
            status: dto.status,
            decidedBy: callerName,
            decidedAt: new Date(),
            ...(dto.decisionNote !== undefined
              ? { decisionNote: dto.decisionNote.trim() }
              : {}),
          },
        },
        { new: true },
      )
      .lean();

    if (!updated) {
      throw new NotFoundException("طلب السلفة غير موجود.");
    }

    return { item: this.formatItem(updated, 1) };
  }

  async listMy(employeeId: string) {
    const docs = await this.advanceModel
      .find({ employeeId })
      .sort({ createdAt: -1 })
      .lean();
    const total = docs.length;
    return {
      items: docs.map((d, idx) => this.formatItem(d, total - idx)),
    };
  }
}
