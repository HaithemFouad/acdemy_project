import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { AuditService } from "../audit/audit.service";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import {
  LeaveBalance,
  LeaveBalanceDocument,
} from "../schemas/leave-balance.schema";
import {
  LeaveBalanceHistory,
  LeaveBalanceHistoryDocument,
} from "../schemas/leave-balance-history.schema";
import {
  LeavePolicy,
  LeavePolicyDocument,
  type SalaryEffect,
} from "../schemas/leave-policy.schema";
import {
  LeaveRequest,
  LeaveRequestDocument,
  type LeaveType,
} from "../schemas/leave-request.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type {
  CreateLeavePolicyDto,
  CreateLeaveRequestDto,
  DecideLeaveRequestsDto,
} from "./leaves.dto";

const DEFAULT_ENTITLEMENT: Record<LeaveType, number> = {
  regular: 14,
  casual: 7,
  sick: 10,
  unpaid: 0,
  // Preserved for historical records only:
  annual: 21,
  emergency: 5,
};

const ACTIVE_BALANCE_TYPES: LeaveType[] = ["regular", "casual", "sick"];

@Injectable()
export class LeavesService {
  constructor(
    @InjectModel(LeaveRequest.name)
    private readonly requestModel: Model<LeaveRequestDocument>,
    @InjectModel(LeavePolicy.name)
    private readonly policyModel: Model<LeavePolicyDocument>,
    @InjectModel(LeaveBalance.name)
    private readonly balanceModel: Model<LeaveBalanceDocument>,
    @InjectModel(LeaveBalanceHistory.name)
    private readonly historyModel: Model<LeaveBalanceHistoryDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
    private readonly auditService: AuditService,
  ) {}

  private getCairoYear(date = new Date()): number {
    return Number(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Cairo",
        year: "numeric",
      }).format(date),
    );
  }

  private async ensureDefaultPolicies() {
    const yearStart = `${this.getCairoYear()}-01-01`;
    const types: LeaveType[] = ["regular", "casual", "sick", "unpaid"];
    for (const leaveType of types) {
      const exists = await this.policyModel.exists({
        leaveType,
        effectiveTo: null,
      });
      if (!exists) {
        await this.policyModel.create({
          leaveType,
          salaryEffect: { mode: "unset" } as SalaryEffect,
          carryOverEnabled: false,
          maxCarryOverDays: 0,
          effectiveFrom: yearStart,
          effectiveTo: null,
          createdBy: "system",
        });
      }
    }
  }

  private async ensureBalanceForEmployeeYear(
    emp: { _id: unknown; fullName: string; code: string },
    leaveType: LeaveType,
    year: number,
  ) {
    const empId = String(emp._id);
    const existing = await this.balanceModel
      .findOne({ employeeId: empId, leaveType, year })
      .lean();
    if (existing) return existing;

    let carriedOver = 0;
    if (leaveType === "regular") {
      const activePolicy = await this.policyModel
        .findOne({ leaveType: "regular", effectiveTo: null })
        .sort({ effectiveFrom: -1 })
        .lean();
      if (activePolicy?.carryOverEnabled) {
        const prev = await this.balanceModel
          .findOne({ employeeId: empId, leaveType: "regular", year: year - 1 })
          .lean();
        if (prev) {
          const unusedPrev = Math.max(0, prev.entitled - prev.used);
          carriedOver =
            (activePolicy.maxCarryOverDays ?? 0) > 0
              ? Math.min(unusedPrev, activePolicy.maxCarryOverDays)
              : unusedPrev;
        }
      }
    }

    const baseEntitled = DEFAULT_ENTITLEMENT[leaveType];
    const totalEntitled = baseEntitled + carriedOver;

    const res = await this.balanceModel.updateOne(
      { employeeId: empId, leaveType, year },
      {
        $setOnInsert: {
          employeeId: empId,
          employeeName: emp.fullName,
          employeeCode: emp.code,
          leaveType,
          year,
          entitled: totalEntitled,
          used: 0,
          carriedOver,
        },
      },
      { upsert: true },
    );

    if (res.upsertedCount > 0) {
      await this.historyModel.create({
        employeeId: empId,
        employeeName: emp.fullName,
        employeeCode: emp.code,
        leaveType,
        year,
        changeType: "entitlement_init",
        delta: baseEntitled,
        balanceBefore: 0,
        balanceAfter: baseEntitled,
        relatedRequestId: null,
        actorId: "system",
        actorName: "النظام (تجديد سنوي)",
        note: `تخصيص رصيد السنة ${year}`,
      });
      if (carriedOver > 0) {
        await this.historyModel.create({
          employeeId: empId,
          employeeName: emp.fullName,
          employeeCode: emp.code,
          leaveType,
          year,
          changeType: "carry_over",
          delta: carriedOver,
          balanceBefore: baseEntitled,
          balanceAfter: totalEntitled,
          relatedRequestId: null,
          actorId: "system",
          actorName: "النظام (ترحيل رصيد)",
          note: `ترحيل ${carriedOver} يوم من سنة ${year - 1}`,
        });
      }
    }

    return this.balanceModel
      .findOne({ employeeId: empId, leaveType, year })
      .lean();
  }

  private async ensureEmployeeBalancesForYear(year: number) {
    const employees = await this.userModel
      .find({ roleId: { $ne: "ceo" }, isActive: true })
      .lean();

    for (const emp of employees) {
      for (const leaveType of ACTIVE_BALANCE_TYPES) {
        await this.ensureBalanceForEmployeeYear(emp, leaveType, year);
      }
    }
  }

  private formatRequest(
    doc: LeaveRequest & { _id: unknown },
    balance?: { entitled: number; used: number },
  ) {
    return {
      id: String(doc._id),
      person: {
        id: doc.employeeId,
        name: doc.employeeName,
        code: doc.employeeCode,
        title: doc.jobTitle || doc.departmentName,
        department: doc.departmentName,
        kind: doc.personKind,
      },
      leaveType: doc.leaveType,
      startDate: doc.startDate,
      endDate: doc.endDate,
      days: doc.days,
      status: doc.status,
      reason: doc.reason,
      balance,
      substitute: doc.substitute,
      disciplinePointsUsed: doc.disciplinePointsUsed ?? 0,
      decidedBy: doc.decidedBy ?? undefined,
    };
  }

  async listRequests() {
    const year = new Date().getUTCFullYear();
    const [requests, balances] = await Promise.all([
      this.requestModel.find().sort({ createdAt: -1 }).lean(),
      this.balanceModel.find({ year }).lean(),
    ]);

    const balanceMap = new Map(
      balances.map((b) => [`${b.employeeId}:${b.leaveType}`, b]),
    );

    return requests.map((r) => {
      if (r.leaveType === "unpaid") {
        return this.formatRequest(r);
      }
      const b = balanceMap.get(`${r.employeeId}:${r.leaveType}`);
      const balance = b
        ? { entitled: b.entitled, used: b.used }
        : { entitled: DEFAULT_ENTITLEMENT[r.leaveType], used: 0 };
      return this.formatRequest(r, balance);
    });
  }

  async createRequest(dto: CreateLeaveRequestDto) {
    if (!Types.ObjectId.isValid(dto.employeeId)) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    const user = await this.userModel.findById(dto.employeeId).lean();
    if (!user) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    if (dto.endDate < dto.startDate) {
      throw new BadRequestException(
        "تاريخ النهاية لا يمكن أن يكون قبل تاريخ البداية.",
      );
    }

    const dept = await this.deptModel
      .findOne({ departmentId: user.departmentId })
      .lean();

    const start = new Date(`${dto.startDate}T00:00:00Z`);
    const end = new Date(`${dto.endDate}T00:00:00Z`);
    const computedDays =
      Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
    const days = dto.days ?? Math.max(1, computedDays);
    const year = Number(dto.startDate.slice(0, 4)) || this.getCairoYear();

    let balance: { entitled: number; used: number } | undefined;
    if (dto.leaveType !== "unpaid") {
      const b = await this.ensureBalanceForEmployeeYear(
        user,
        dto.leaveType,
        year,
      );
      const entitled = b?.entitled ?? DEFAULT_ENTITLEMENT[dto.leaveType];
      const used = b?.used ?? 0;
      const pendingRows = await this.requestModel
        .find({
          employeeId: String(user._id),
          leaveType: dto.leaveType,
          status: "pending",
          startDate: { $regex: `^${year}-` },
        })
        .select("days")
        .lean();
      const pendingDays = pendingRows.reduce(
        (sum, r) => sum + (r.days ?? 0),
        0,
      );
      const remaining = Math.max(0, entitled - used - pendingDays);
      if (days > remaining) {
        throw new BadRequestException(
          `الرصيد المتاح لهذا النوع بعد احتساب الطلبات المعلقة (${remaining} يوم) غير كافٍ للمدة المطلوبة (${days} يوم).`,
        );
      }
      balance = { entitled, used };
    }

    const created = await this.requestModel.create({
      employeeId: String(user._id),
      employeeName: user.fullName,
      employeeCode: user.code,
      jobTitle: user.jobTitle || dept?.nameAr || user.roleId,
      departmentName: dept?.nameAr ?? user.departmentId,
      personKind: user.roleId === "technical" ? "teacher" : "employee",
      leaveType: dto.leaveType,
      startDate: dto.startDate,
      endDate: dto.endDate,
      days,
      status: "pending",
      reason: dto.reason?.trim() ?? "",
      substitute: dto.substitute?.trim() ? dto.substitute.trim() : null,
    });

    await this.auditService.record({
      actorId: String(user._id),
      actorName: user.fullName,
      actorRole: user.roleId,
      module: "leave",
      actionType: "create",
      targetEmployeeId: String(user._id),
      targetEmployeeName: user.fullName,
      relatedEntityId: String(created._id),
      updatedValue: {
        leaveType: dto.leaveType,
        startDate: dto.startDate,
        endDate: dto.endDate,
        days,
        status: "pending",
      },
    });

    return { item: this.formatRequest(created.toObject(), balance) };
  }

  async decideRequests(
    dto: DecideLeaveRequestsDto,
    callerName: string,
    callerId = "hr",
  ) {
    await this.ensureDefaultPolicies();

    const validIds = dto.ids.filter((id) => Types.ObjectId.isValid(id));
    if (validIds.length === 0) {
      throw new BadRequestException("معرّفات الطلبات غير صالحة.");
    }

    const now = new Date();
    const updatedIds: string[] = [];

    for (const reqId of validIds) {
      const reqDoc = await this.requestModel
        .findOne({ _id: reqId, status: "pending" })
        .exec();
      if (!reqDoc) continue;

      const activePolicy = await this.policyModel
        .findOne({ leaveType: reqDoc.leaveType, effectiveTo: null })
        .sort({ effectiveFrom: -1 })
        .lean();

      if (dto.status === "approved" && reqDoc.leaveType !== "unpaid") {
        const year =
          Number(reqDoc.startDate.slice(0, 4)) || this.getCairoYear(now);
        const empUser = await this.userModel.findById(reqDoc.employeeId).lean();
        if (empUser) {
          await this.ensureBalanceForEmployeeYear(
            empUser,
            reqDoc.leaveType,
            year,
          );
        }

        // Atomic status transition first to avoid double deduction under concurrency
        const lockedReq = await this.requestModel
          .findOneAndUpdate(
            { _id: reqDoc._id, status: "pending" },
            {
              $set: {
                status: "approved",
                decidedBy: callerName,
                decidedAt: now,
                policyId: activePolicy ? String(activePolicy._id) : null,
              },
            },
            { new: true },
          )
          .lean();
        if (!lockedReq) continue;

        const updatedBalance = await this.balanceModel
          .findOneAndUpdate(
            {
              employeeId: reqDoc.employeeId,
              leaveType: reqDoc.leaveType,
              year,
              $expr: {
                $lte: [{ $add: ["$used", reqDoc.days] }, "$entitled"],
              },
            },
            { $inc: { used: reqDoc.days } },
            { new: true },
          )
          .lean();

        if (!updatedBalance) {
          await this.requestModel.updateOne(
            { _id: reqDoc._id },
            {
              $set: {
                status: "pending",
                decidedBy: null,
                decidedAt: null,
                policyId: null,
              },
            },
          );
          throw new BadRequestException(
            `رصيد الموظف ${reqDoc.employeeName} غير كافٍ لاعتماد هذا الطلب.`,
          );
        }

        const beforeRem =
          updatedBalance.entitled - (updatedBalance.used - reqDoc.days);
        const afterRem = updatedBalance.entitled - updatedBalance.used;

        await this.historyModel.create({
          employeeId: reqDoc.employeeId,
          employeeName: reqDoc.employeeName,
          employeeCode: reqDoc.employeeCode,
          leaveType: reqDoc.leaveType,
          year,
          changeType: "deduction",
          delta: -reqDoc.days,
          balanceBefore: beforeRem,
          balanceAfter: afterRem,
          relatedRequestId: String(reqDoc._id),
          actorId: callerId,
          actorName: callerName,
          note: `خصم إجازة معتمدة (${reqDoc.startDate} إلى ${reqDoc.endDate})`,
        });

        await this.auditService.record({
          actorId: callerId,
          actorName: callerName,
          module: "leave",
          actionType: "approve",
          targetEmployeeId: reqDoc.employeeId,
          targetEmployeeName: reqDoc.employeeName,
          relatedEntityId: String(reqDoc._id),
          previousValue: { status: "pending", remaining: beforeRem },
          updatedValue: { status: "approved", remaining: afterRem },
        });
        updatedIds.push(String(reqDoc._id));
      } else {
        const lockedReq = await this.requestModel
          .findOneAndUpdate(
            { _id: reqDoc._id, status: "pending" },
            {
              $set: {
                status: dto.status,
                decidedBy: callerName,
                decidedAt: now,
                policyId: activePolicy ? String(activePolicy._id) : null,
              },
            },
            { new: true },
          )
          .lean();
        if (!lockedReq) continue;

        await this.auditService.record({
          actorId: callerId,
          actorName: callerName,
          module: "leave",
          actionType: dto.status === "rejected" ? "reject" : "approve",
          targetEmployeeId: reqDoc.employeeId,
          targetEmployeeName: reqDoc.employeeName,
          relatedEntityId: String(reqDoc._id),
          previousValue: { status: "pending" },
          updatedValue: { status: dto.status },
        });
        updatedIds.push(String(reqDoc._id));
      }
    }

    return {
      ok: true,
      updatedCount: updatedIds.length,
      updatedIds,
      decidedBy: callerName,
      items: await this.listRequests(),
    };
  }

  async cancelRequest(id: string, actorId = "hr", actorName = "الموارد البشرية") {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("طلب الإجازة غير موجود.");
    }
    const existing = await this.requestModel.findById(id).lean();
    if (!existing) {
      throw new NotFoundException("طلب الإجازة غير موجود.");
    }
    if (existing.status === "cancelled") {
      return { item: this.formatRequest(existing) };
    }
    if (existing.status === "rejected") {
      throw new BadRequestException("لا يمكن إلغاء طلب مرفوض.");
    }

    // Atomic state transition prevents duplicate restoration
    const updated = await this.requestModel
      .findOneAndUpdate(
        { _id: id, status: { $in: ["pending", "approved"] } },
        { $set: { status: "cancelled" } },
        { new: true },
      )
      .lean();
    if (!updated) {
      throw new BadRequestException("تم إلغاء الطلب مسبقاً.");
    }

    if (existing.status === "approved" && existing.leaveType !== "unpaid") {
      const year =
        Number(existing.startDate.slice(0, 4)) || this.getCairoYear();
      const restored = await this.balanceModel
        .findOneAndUpdate(
          {
            employeeId: existing.employeeId,
            leaveType: existing.leaveType,
            year,
          },
          { $inc: { used: -existing.days } },
          { new: true },
        )
        .lean();

      if (restored) {
        if (restored.used < 0) {
          await this.balanceModel.updateOne(
            { _id: restored._id },
            { $set: { used: 0 } },
          );
          restored.used = 0;
        }
        const afterRem = Math.max(0, restored.entitled - restored.used);
        const beforeRem = Math.max(0, afterRem - existing.days);

        await this.historyModel.create({
          employeeId: existing.employeeId,
          employeeName: existing.employeeName,
          employeeCode: existing.employeeCode,
          leaveType: existing.leaveType,
          year,
          changeType: "restoration",
          delta: existing.days,
          balanceBefore: beforeRem,
          balanceAfter: afterRem,
          relatedRequestId: String(existing._id),
          actorId,
          actorName,
          note: `استرجاع رصيد بعد إلغاء إجازة معتمدة (${existing.startDate} إلى ${existing.endDate})`,
        });
      }
    }

    await this.auditService.record({
      actorId,
      actorName,
      module: "leave",
      actionType: "cancel",
      targetEmployeeId: existing.employeeId,
      targetEmployeeName: existing.employeeName,
      relatedEntityId: String(existing._id),
      previousValue: { status: existing.status },
      updatedValue: { status: "cancelled" },
    });

    return { item: this.formatRequest(updated) };
  }

  async cancelMyRequest(id: string, employeeId: string, employeeName: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("طلب الإجازة غير موجود.");
    }
    const existing = await this.requestModel.findById(id).lean();
    if (!existing || existing.employeeId !== employeeId) {
      throw new NotFoundException("طلب الإجازة غير موجود.");
    }
    return this.cancelRequest(id, employeeId, employeeName);
  }

  async getPoliciesAndBalances(year?: number) {
    await this.ensureDefaultPolicies();
    const targetYear = year ?? this.getCairoYear();
    await this.ensureEmployeeBalancesForYear(targetYear);

    const [policies, balances] = await Promise.all([
      this.policyModel.find().sort({ effectiveFrom: -1 }).lean(),
      this.balanceModel
        .find({ year: targetYear })
        .sort({ employeeName: 1, leaveType: 1 })
        .lean(),
    ]);

    return {
      policies: policies.map((p) => ({
        id: String(p._id),
        leaveType: p.leaveType,
        salaryEffect: p.salaryEffect,
        carryOverEnabled: Boolean(p.carryOverEnabled),
        maxCarryOverDays: p.maxCarryOverDays ?? 0,
        effectiveFrom: p.effectiveFrom,
        effectiveTo: p.effectiveTo,
      })),
      balances: balances.map((b) => ({
        id: String(b._id),
        person: { name: b.employeeName, code: b.employeeCode },
        leaveType: b.leaveType,
        year: b.year,
        entitled: b.entitled,
        used: b.used,
        carriedOver: b.carriedOver ?? 0,
      })),
    };
  }

  async createPolicy(dto: CreateLeavePolicyDto, callerName: string) {
    await this.ensureDefaultPolicies();

    const prevDate = new Date(`${dto.effectiveFrom}T00:00:00Z`);
    prevDate.setUTCDate(prevDate.getUTCDate() - 1);
    const dayBefore = prevDate.toISOString().slice(0, 10);

    await this.policyModel.updateMany(
      { leaveType: dto.leaveType, effectiveTo: null },
      { $set: { effectiveTo: dayBefore } },
    );

    const created = await this.policyModel.create({
      leaveType: dto.leaveType,
      salaryEffect: dto.salaryEffect,
      carryOverEnabled: Boolean(dto.carryOverEnabled),
      maxCarryOverDays: dto.maxCarryOverDays ?? 0,
      effectiveFrom: dto.effectiveFrom,
      effectiveTo: null,
      createdBy: callerName,
    });

    await this.auditService.record({
      actorId: callerName,
      actorName: callerName,
      module: "leave",
      actionType: "policy_update",
      relatedEntityId: String(created._id),
      updatedValue: {
        leaveType: created.leaveType,
        salaryEffect: created.salaryEffect,
        carryOverEnabled: created.carryOverEnabled,
        maxCarryOverDays: created.maxCarryOverDays,
        effectiveFrom: created.effectiveFrom,
      },
    });

    const { policies } = await this.getPoliciesAndBalances();
    return {
      policy: {
        id: String(created._id),
        leaveType: created.leaveType,
        salaryEffect: created.salaryEffect,
        carryOverEnabled: Boolean(created.carryOverEnabled),
        maxCarryOverDays: created.maxCarryOverDays ?? 0,
        effectiveFrom: created.effectiveFrom,
        effectiveTo: created.effectiveTo,
      },
      policies,
    };
  }

  async updateBalance(
    id: string,
    entitled: number,
    actorId = "hr",
    actorName = "الموارد البشرية",
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("سجل الرصيد غير موجود.");
    }
    const existing = await this.balanceModel.findById(id).lean();
    if (!existing) {
      throw new NotFoundException("سجل الرصيد غير موجود.");
    }
    const updated = await this.balanceModel
      .findByIdAndUpdate(id, { $set: { entitled } }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException("سجل الرصيد غير موجود.");
    }

    const beforeRem = Math.max(0, existing.entitled - existing.used);
    const afterRem = Math.max(0, updated.entitled - updated.used);
    await this.historyModel.create({
      employeeId: updated.employeeId,
      employeeName: updated.employeeName,
      employeeCode: updated.employeeCode,
      leaveType: updated.leaveType,
      year: updated.year,
      changeType: "manual_adjustment",
      delta: updated.entitled - existing.entitled,
      balanceBefore: beforeRem,
      balanceAfter: afterRem,
      relatedRequestId: null,
      actorId,
      actorName,
      note: `تعديل إجمالي الاستحقاق من ${existing.entitled} إلى ${updated.entitled}`,
    });

    await this.auditService.record({
      actorId,
      actorName,
      module: "leave",
      actionType: "manual_adjustment",
      targetEmployeeId: updated.employeeId,
      targetEmployeeName: updated.employeeName,
      relatedEntityId: String(updated._id),
      previousValue: { entitled: existing.entitled },
      updatedValue: { entitled: updated.entitled },
    });

    return {
      balance: {
        id: String(updated._id),
        person: { name: updated.employeeName, code: updated.employeeCode },
        leaveType: updated.leaveType,
        year: updated.year,
        entitled: updated.entitled,
        used: updated.used,
        carriedOver: updated.carriedOver ?? 0,
      },
    };
  }

  async getBalanceHistory(employeeId?: string) {
    const filter = employeeId ? { employeeId } : {};
    const items = await this.historyModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(150)
      .lean();
    return {
      items: items.map((h) => ({
        id: String(h._id),
        employeeId: h.employeeId,
        employeeName: h.employeeName,
        employeeCode: h.employeeCode,
        leaveType: h.leaveType,
        year: h.year,
        changeType: h.changeType,
        delta: h.delta,
        balanceBefore: h.balanceBefore,
        balanceAfter: h.balanceAfter,
        relatedRequestId: h.relatedRequestId,
        actorName: h.actorName,
        note: h.note,
        createdAt: (h as unknown as { createdAt?: Date }).createdAt ?? null,
      })),
    };
  }

  async getMyLeaves(employeeId: string) {
    const year = this.getCairoYear();
    const user = await this.userModel.findById(employeeId).lean();
    if (user) {
      for (const t of ACTIVE_BALANCE_TYPES) {
        await this.ensureBalanceForEmployeeYear(user, t, year);
      }
    }

    const [requests, balances, history] = await Promise.all([
      this.requestModel.find({ employeeId }).sort({ createdAt: -1 }).lean(),
      this.balanceModel.find({ employeeId, year }).lean(),
      this.historyModel
        .find({ employeeId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    const balanceMap = new Map(balances.map((b) => [b.leaveType, b]));

    return {
      year,
      requests: requests.map((r) => this.formatRequest(r)),
      balances: ACTIVE_BALANCE_TYPES.map((t) => {
        const b = balanceMap.get(t);
        const entitled = b?.entitled ?? DEFAULT_ENTITLEMENT[t];
        const used = b?.used ?? 0;
        return {
          leaveType: t,
          entitled,
          used,
          carriedOver: b?.carriedOver ?? 0,
          remaining: Math.max(0, entitled - used),
        };
      }),
      history: history.map((h) => ({
        id: String(h._id),
        leaveType: h.leaveType,
        year: h.year,
        changeType: h.changeType,
        delta: h.delta,
        balanceBefore: h.balanceBefore,
        balanceAfter: h.balanceAfter,
        actorName: h.actorName,
        note: h.note,
        createdAt: (h as unknown as { createdAt?: Date }).createdAt ?? null,
      })),
    };
  }
}
