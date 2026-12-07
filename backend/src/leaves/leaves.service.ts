import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import {
  LeaveBalance,
  LeaveBalanceDocument,
} from "../schemas/leave-balance.schema";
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
  annual: 21,
  sick: 15,
  emergency: 5,
  unpaid: 0,
};

@Injectable()
export class LeavesService {
  constructor(
    @InjectModel(LeaveRequest.name)
    private readonly requestModel: Model<LeaveRequestDocument>,
    @InjectModel(LeavePolicy.name)
    private readonly policyModel: Model<LeavePolicyDocument>,
    @InjectModel(LeaveBalance.name)
    private readonly balanceModel: Model<LeaveBalanceDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
  ) {}

  private async ensureDefaultPolicies() {
    const count = await this.policyModel.countDocuments();
    if (count > 0) return;

    const yearStart = `${new Date().getUTCFullYear()}-01-01`;
    const types: LeaveType[] = ["annual", "sick", "emergency", "unpaid"];
    await this.policyModel.insertMany(
      types.map((leaveType) => ({
        leaveType,
        salaryEffect: { mode: "unset" } as SalaryEffect,
        effectiveFrom: yearStart,
        effectiveTo: null,
        createdBy: "system",
      })),
    );
  }

  private async ensureEmployeeBalancesForYear(year: number) {
    const employees = await this.userModel
      .find({ roleId: { $ne: "ceo" }, isActive: true })
      .lean();
    const balanceTypes: LeaveType[] = ["annual", "sick", "emergency"];

    for (const emp of employees) {
      const empId = String(emp._id);
      for (const leaveType of balanceTypes) {
        await this.balanceModel.updateOne(
          { employeeId: empId, leaveType, year },
          {
            $setOnInsert: {
              employeeId: empId,
              employeeName: emp.fullName,
              employeeCode: emp.code,
              leaveType,
              year,
              entitled: DEFAULT_ENTITLEMENT[leaveType],
              used: 0,
            },
          },
          { upsert: true },
        );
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

    const year = Number(dto.startDate.slice(0, 4)) || new Date().getUTCFullYear();
    let balance: { entitled: number; used: number } | undefined;
    if (dto.leaveType !== "unpaid") {
      const b = await this.balanceModel
        .findOne({
          employeeId: String(user._id),
          leaveType: dto.leaveType,
          year,
        })
        .lean();
      balance = b
        ? { entitled: b.entitled, used: b.used }
        : { entitled: DEFAULT_ENTITLEMENT[dto.leaveType], used: 0 };
    }

    return { item: this.formatRequest(created.toObject(), balance) };
  }

  async decideRequests(dto: DecideLeaveRequestsDto, callerName: string) {
    await this.ensureDefaultPolicies();

    const validIds = dto.ids.filter((id) => Types.ObjectId.isValid(id));
    if (validIds.length === 0) {
      throw new BadRequestException("معرّفات الطلبات غير صالحة.");
    }

    const pendingRequests = await this.requestModel
      .find({ _id: { $in: validIds }, status: "pending" })
      .exec();

    const now = new Date();
    const updatedIds: string[] = [];

    for (const reqDoc of pendingRequests) {
      const activePolicy = await this.policyModel
        .findOne({ leaveType: reqDoc.leaveType, effectiveTo: null })
        .sort({ effectiveFrom: -1 })
        .lean();

      reqDoc.status = dto.status;
      reqDoc.decidedBy = callerName;
      reqDoc.decidedAt = now;
      reqDoc.policyId = activePolicy ? String(activePolicy._id) : null;
      await reqDoc.save();
      updatedIds.push(String(reqDoc._id));

      if (dto.status === "approved" && reqDoc.leaveType !== "unpaid") {
        const year =
          Number(reqDoc.startDate.slice(0, 4)) || now.getUTCFullYear();
        await this.balanceModel.updateOne(
          {
            employeeId: reqDoc.employeeId,
            leaveType: reqDoc.leaveType,
            year,
          },
          {
            $setOnInsert: {
              employeeId: reqDoc.employeeId,
              employeeName: reqDoc.employeeName,
              employeeCode: reqDoc.employeeCode,
              leaveType: reqDoc.leaveType,
              year,
              entitled: DEFAULT_ENTITLEMENT[reqDoc.leaveType],
            },
            $inc: { used: reqDoc.days },
          },
          { upsert: true },
        );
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

  async cancelRequest(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("طلب الإجازة غير موجود.");
    }
    const reqDoc = await this.requestModel.findById(id).exec();
    if (!reqDoc) {
      throw new NotFoundException("طلب الإجازة غير موجود.");
    }
    if (reqDoc.status === "cancelled") {
      return { item: this.formatRequest(reqDoc.toObject()) };
    }

    const wasApproved = reqDoc.status === "approved";
    reqDoc.status = "cancelled";
    await reqDoc.save();

    if (wasApproved && reqDoc.leaveType !== "unpaid") {
      const year =
        Number(reqDoc.startDate.slice(0, 4)) || new Date().getUTCFullYear();
      await this.balanceModel.updateOne(
        {
          employeeId: reqDoc.employeeId,
          leaveType: reqDoc.leaveType,
          year,
        },
        { $inc: { used: -reqDoc.days } },
      );
    }

    return { item: this.formatRequest(reqDoc.toObject()) };
  }

  async getPoliciesAndBalances(year?: number) {
    await this.ensureDefaultPolicies();
    const targetYear = year ?? new Date().getUTCFullYear();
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
      effectiveFrom: dto.effectiveFrom,
      effectiveTo: null,
      createdBy: callerName,
    });

    const { policies } = await this.getPoliciesAndBalances();
    return {
      policy: {
        id: String(created._id),
        leaveType: created.leaveType,
        salaryEffect: created.salaryEffect,
        effectiveFrom: created.effectiveFrom,
        effectiveTo: created.effectiveTo,
      },
      policies,
    };
  }

  async updateBalance(id: string, entitled: number) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("سجل الرصيد غير موجود.");
    }
    const updated = await this.balanceModel
      .findByIdAndUpdate(id, { $set: { entitled } }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException("سجل الرصيد غير موجود.");
    }
    return {
      balance: {
        id: String(updated._id),
        person: { name: updated.employeeName, code: updated.employeeCode },
        leaveType: updated.leaveType,
        year: updated.year,
        entitled: updated.entitled,
        used: updated.used,
      },
    };
  }

  async getMyLeaves(employeeId: string) {
    const year = new Date().getUTCFullYear();
    const [requests, balances] = await Promise.all([
      this.requestModel.find({ employeeId }).sort({ createdAt: -1 }).lean(),
      this.balanceModel.find({ employeeId, year }).lean(),
    ]);

    const balanceTypes: LeaveType[] = ["annual", "sick", "emergency"];
    const balanceMap = new Map(balances.map((b) => [b.leaveType, b]));

    return {
      requests: requests.map((r) => this.formatRequest(r)),
      balances: balanceTypes.map((t) => {
        const b = balanceMap.get(t);
        const entitled = b?.entitled ?? DEFAULT_ENTITLEMENT[t];
        const used = b?.used ?? 0;
        return {
          leaveType: t,
          entitled,
          used,
          remaining: Math.max(0, entitled - used),
        };
      }),
    };
  }
}
