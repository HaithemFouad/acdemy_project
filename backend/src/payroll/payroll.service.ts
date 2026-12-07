import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { HrAction, HrActionDocument } from "../schemas/hr-action.schema";
import {
  PayrollPeriod,
  PayrollPeriodDocument,
} from "../schemas/payroll-period.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { CreateHrActionDto } from "./payroll.dto";

@Injectable()
export class PayrollService {
  constructor(
    @InjectModel(PayrollPeriod.name)
    private readonly periodModel: Model<PayrollPeriodDocument>,
    @InjectModel(HrAction.name)
    private readonly actionModel: Model<HrActionDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
  ) {}

  private async ensureCurrentPeriod() {
    const count = await this.periodModel.countDocuments();
    if (count > 0) return;

    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1;
    const periodKey = `${year}-${String(month).padStart(2, "0")}`;
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const label = now.toLocaleDateString("ar-EG", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });

    await this.periodModel.create({
      periodKey,
      label,
      start: `${periodKey}-01`,
      end: `${periodKey}-${String(lastDay).padStart(2, "0")}`,
      status: "draft",
    });
  }

  async getOverview() {
    await this.ensureCurrentPeriod();

    const [periods, users, depts, actions] = await Promise.all([
      this.periodModel.find().sort({ start: -1 }).lean(),
      this.userModel.find({ roleId: { $ne: "ceo" }, isActive: true }).lean(),
      this.deptModel.find().lean(),
      this.actionModel.find().lean(),
    ]);

    const deptMap = new Map(depts.map((d) => [d.departmentId, d]));

    const formattedPeriods = periods.map((p) => ({
      id: String(p._id),
      label: p.label,
      start: p.start,
      end: p.end,
      status: p.status,
      approvedBy: p.approvedBy ?? undefined,
      approvedAt: p.approvedAt ?? undefined,
    }));

    const snapshots = formattedPeriods.flatMap((period) =>
      users.map((u) => {
        const dept = deptMap.get(u.departmentId);
        const empId = String(u._id);
        const lines: Array<{
          type: "base" | "class_pay" | "leave_effect" | "deduction" | "bonus";
          description: string;
          amount: number;
          source?: "hr_action" | "class_entitlement" | "leave_request";
        }> = [
          {
            type: "base",
            description: "الراتب الأساسي الشهري",
            amount: u.baseSalary ?? 0,
          },
        ];

        const periodActions = actions.filter(
          (a) =>
            a.employeeId === empId &&
            a.effectiveDate >= period.start &&
            a.effectiveDate <= period.end &&
            (a.type === "bonus" || a.type === "deduction") &&
            (a.amount ?? 0) > 0,
        );

        for (const act of periodActions) {
          lines.push({
            type: act.type === "bonus" ? "bonus" : "deduction",
            description: act.reason,
            amount: act.amount ?? 0,
            source: "hr_action",
          });
        }

        return {
          id: `${period.id}_${empId}`,
          periodId: period.id,
          currency: "EGP",
          person: {
            name: u.fullName,
            code: u.code,
            title: u.jobTitle || dept?.nameAr || u.roleId,
            department: dept?.nameAr ?? u.departmentId,
            kind:
              u.roleId === "technical"
                ? ("teacher" as const)
                : ("employee" as const),
          },
          lines,
        };
      }),
    );

    return { periods: formattedPeriods, snapshots };
  }

  async approvePeriod(id: string, callerName: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("فترة الرواتب غير موجودة.");
    }
    const today = new Date().toISOString().slice(0, 10);
    const updated = await this.periodModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            status: "approved",
            approvedBy: callerName,
            approvedAt: today,
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) {
      throw new NotFoundException("فترة الرواتب غير موجودة.");
    }

    return {
      period: {
        id: String(updated._id),
        label: updated.label,
        start: updated.start,
        end: updated.end,
        status: updated.status,
        approvedBy: updated.approvedBy ?? undefined,
        approvedAt: updated.approvedAt ?? undefined,
      },
    };
  }

  async getAdjustments() {
    await this.ensureCurrentPeriod();

    const [periods, users, depts, actions] = await Promise.all([
      this.periodModel.find().sort({ start: -1 }).lean(),
      this.userModel.find({ roleId: { $ne: "ceo" }, isActive: true }).lean(),
      this.deptModel.find().lean(),
      this.actionModel.find().sort({ createdAt: -1 }).lean(),
    ]);

    const deptMap = new Map(depts.map((d) => [d.departmentId, d]));

    return {
      people: users.map((u) => {
        const dept = deptMap.get(u.departmentId);
        return {
          id: String(u._id),
          name: u.fullName,
          code: u.code,
          title: u.jobTitle || dept?.nameAr || u.roleId,
          department: dept?.nameAr ?? u.departmentId,
          kind:
            u.roleId === "technical"
              ? ("teacher" as const)
              : ("employee" as const),
        };
      }),
      periods: periods.map((p) => ({
        id: String(p._id),
        label: p.label,
        start: p.start,
        end: p.end,
        status: p.status,
      })),
      actions: actions.map((a) => ({
        id: String(a._id),
        userId: a.employeeId,
        type: a.type,
        amount: a.amount,
        currency: a.currency,
        reason: a.reason,
        createdBy: a.createdBy,
        createdAt: `${a.effectiveDate}T12:00`,
      })),
    };
  }

  async createAction(dto: CreateHrActionDto, callerName: string) {
    if (!Types.ObjectId.isValid(dto.employeeId)) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    const userExists = await this.userModel.exists({ _id: dto.employeeId });
    if (!userExists) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    const effectiveDate =
      dto.effectiveDate ?? new Date().toISOString().slice(0, 10);

    const created = await this.actionModel.create({
      employeeId: dto.employeeId,
      type: dto.type,
      amount: dto.type === "other" ? null : (dto.amount ?? 0),
      currency: dto.type === "other" ? null : (dto.currency ?? "EGP"),
      reason: dto.reason.trim(),
      createdBy: callerName,
      effectiveDate,
    });

    return {
      action: {
        id: String(created._id),
        userId: created.employeeId,
        type: created.type,
        amount: created.amount,
        currency: created.currency,
        reason: created.reason,
        createdBy: created.createdBy,
        createdAt: `${created.effectiveDate}T12:00`,
      },
    };
  }
}
