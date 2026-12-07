import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import {
  AttendanceLog,
  AttendanceLogDocument,
} from "../schemas/attendance-log.schema";
import {
  AttendanceViolation,
  AttendanceViolationDocument,
} from "../schemas/attendance-violation.schema";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import {
  EmployeeEvaluation,
  EmployeeEvaluationDocument,
} from "../schemas/employee-evaluation.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type {
  CreateViolationDto,
  DecideEvaluationDto,
  UpdateViolationActionDto,
} from "./performance.dto";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`;
  }
  return name.slice(0, 2);
}

function mapDeptKey(
  deptId: string,
): "tech" | "marketing" | "acad" | "cs" | "finance" {
  const lower = deptId.toLowerCase();
  if (lower.includes("tech")) return "tech";
  if (lower.includes("cs")) return "cs";
  if (lower.includes("acc") || lower.includes("fin")) return "finance";
  if (lower.includes("acad")) return "acad";
  return "marketing";
}

@Injectable()
export class PerformanceService {
  constructor(
    @InjectModel(EmployeeEvaluation.name)
    private readonly evalModel: Model<EmployeeEvaluationDocument>,
    @InjectModel(AttendanceViolation.name)
    private readonly violationModel: Model<AttendanceViolationDocument>,
    @InjectModel(AttendanceLog.name)
    private readonly logModel: Model<AttendanceLogDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
    @InjectModel(Branch.name)
    private readonly branchModel: Model<BranchDocument>,
  ) {}

  async getEvaluations(cycleKey?: string) {
    const targetCycle = cycleKey ?? new Date().toISOString().slice(0, 7);
    const [users, depts, branches, logs, existingEvals, violations] =
      await Promise.all([
        this.userModel.find({ roleId: { $ne: "ceo" }, isActive: true }).lean(),
        this.deptModel.find().lean(),
        this.branchModel.find().lean(),
        this.logModel.find({ dateKey: { $regex: `^${targetCycle}` } }).lean(),
        this.evalModel.find({ cycleKey: targetCycle }).lean(),
        this.violationModel.find({ monthKey: targetCycle }).lean(),
      ]);

    const deptMap = new Map(depts.map((d) => [d.departmentId, d]));
    const branchMap = new Map(branches.map((b) => [b.branchId, b]));
    const evalMap = new Map(existingEvals.map((e) => [e.employeeId, e]));
    const violMap = new Map(violations.map((v) => [v.employeeId, v]));

    const records = [];
    for (const u of users) {
      const empId = String(u._id);
      const dept = deptMap.get(u.departmentId);
      const branch = branchMap.get(u.branchId);
      const empLogs = logs.filter((l) => l.employeeId === empId);
      const lateDays = empLogs.filter((l) => (l.lateMinutes ?? 0) > 0).length;
      const totalLateMinutes = empLogs.reduce(
        (sum, l) => sum + (l.lateMinutes ?? 0),
        0,
      );
      const viol = violMap.get(empId);
      const unresolvedViol = viol?.unresolved ?? 0;

      const attendanceScore =
        empLogs.length === 0
          ? 100
          : Math.max(40, Math.round(100 - lateDays * 8));
      const disciplineScore = Math.max(40, 100 - unresolvedViol * 15);
      const reportsScore = 85;
      const tasksScore = 85;
      const overallScore = Math.round(
        attendanceScore * 0.3 +
          reportsScore * 0.25 +
          tasksScore * 0.3 +
          disciplineScore * 0.15,
      );

      let saved: EmployeeEvaluation & { _id: unknown } | undefined =
        evalMap.get(empId);
      if (!saved) {
        const rec =
          overallScore >= 90
            ? "retain_promote"
            : overallScore >= 75
              ? "retain_stable"
              : overallScore >= 60
                ? "probation_pip"
                : "terminate_remove";

        const created = await this.evalModel.create({
          cycleKey: targetCycle,
          employeeId: empId,
          employeeName: u.fullName,
          employeeCode: u.code,
          jobTitle: u.jobTitle || dept?.nameAr || u.roleId,
          departmentId: u.departmentId,
          departmentName: dept?.nameAr ?? u.departmentId,
          branchId: u.branchId,
          branchName: branch?.nameAr ?? u.branchId,
          workMode: u.workMode,
          attendanceScore,
          reportsScore,
          tasksScore,
          disciplineScore,
          overallScore,
          recommendation: rec,
          decisionStatus: "pending",
        });
        saved = created.toObject() as unknown as EmployeeEvaluation & {
          _id: unknown;
        };
      }

      records.push({
        id: String(saved._id),
        employeeId: empId,
        employeeName: saved.employeeName,
        employeeCode: saved.employeeCode,
        initials: getInitials(saved.employeeName),
        avatarTone:
          saved.recommendation === "terminate_remove"
            ? "error"
            : saved.recommendation === "probation_pip"
              ? "secondary"
              : saved.recommendation === "retain_promote"
                ? "tertiary"
                : "primary",
        jobTitle: saved.jobTitle,
        departmentKey: mapDeptKey(saved.departmentId),
        departmentLabel: saved.departmentName,
        teamLabel: u.team ?? "بدون فريق",
        branchKey: saved.workMode === "remote" ? "remote" : "riyadh",
        branchLabel: saved.branchName,
        workModeLabel: saved.workMode === "remote" ? "عن بُعد" : "مكتبي",
        hiredAt: u.hiredAt ? new Date(u.hiredAt).toISOString().slice(0, 10) : "2026-01-01",
        tenureLabel: "موظف نشط",
        attendanceScore: saved.attendanceScore,
        attendedDays: empLogs.length,
        scheduledDays: Math.max(empLogs.length, 22),
        lateDays,
        totalLateMinutes,
        absentDays: 0,
        reportsScore: saved.reportsScore,
        submittedReports: 0,
        requiredReports: 0,
        lateReports: 0,
        missingReports: 0,
        avgDailyCompletionRate: saved.reportsScore,
        tasksScore: saved.tasksScore,
        totalAssignedTasks: 0,
        completedOnTimeTasks: 0,
        overdueTasks: 0,
        notSubmittedTasks: 0,
        compensatoryTasksCount: 0,
        disciplineScore: saved.disciplineScore,
        disciplinePoints: viol?.points ?? 0,
        unresolvedViolations: unresolvedViol,
        resolvedViolations: viol?.resolvedThisMonth ?? 0,
        correctionStreak: viol?.streak ?? 0,
        overallScore: saved.overallScore,
        previousMonthScore: saved.overallScore,
        trendDelta: 0,
        recommendation: saved.recommendation,
        decisionStatus: saved.decisionStatus,
        executiveSummary: `تقييم دوري محسوب من سجلات الحضور (${empLogs.length} يوم مسجل) ونقاط الانضباط.`,
        strengths:
          lateDays === 0
            ? ["التزام كامل بمواعيد الحضور دون تأخير"]
            : ["أداء مستقر في المهام المسندة"],
        riskFactors:
          unresolvedViol > 0
            ? [`وجود ${unresolvedViol} مخالفة غير محلولة`]
            : [],
        suggestedHrDecision:
          saved.recommendation === "retain_promote"
            ? "بقاء ومكافأة تميز"
            : saved.recommendation === "retain_stable"
              ? "بقاء واستقرار وظيفي"
              : saved.recommendation === "probation_pip"
                ? "إدراج في خطة تحسين (PIP)"
                : "مراجعة إنهاء التعاقد",
        suggestedFinancialAction:
          saved.recommendation === "retain_promote"
            ? "مؤهل لمكافأة التميز"
            : "الراتب الأساسي بدون تعديل",
      });
    }

    const cycleLabel = new Date(`${targetCycle}-01T12:00:00Z`).toLocaleDateString(
      "ar-EG",
      { month: "long", year: "numeric" },
    );

    return {
      cycles: [
        {
          id: targetCycle,
          label: `دورة ${cycleLabel} (الجارية)`,
          status: "تقييم نشط",
        },
      ],
      evaluations: records,
    };
  }

  async decideEvaluation(
    id: string,
    dto: DecideEvaluationDto,
    callerName: string,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("سجل التقييم غير موجود.");
    }
    const updated = await this.evalModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            decisionStatus: dto.decisionStatus,
            recommendation: dto.recommendation,
            decidedBy: callerName,
            decidedAt: new Date(),
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) {
      throw new NotFoundException("سجل التقييم غير موجود.");
    }
    return { ok: true, id: String(updated._id), decisionStatus: updated.decisionStatus };
  }

  async batchApprove(cycleKey: string | undefined, callerName: string) {
    const targetCycle = cycleKey ?? new Date().toISOString().slice(0, 7);
    const pending = await this.evalModel
      .find({ cycleKey: targetCycle, decisionStatus: "pending" })
      .exec();

    const now = new Date();
    for (const item of pending) {
      item.decisionStatus =
        item.recommendation === "terminate_remove"
          ? "approved_terminate"
          : item.recommendation === "probation_pip"
            ? "approved_pip"
            : "approved_retain";
      item.decidedBy = callerName;
      item.decidedAt = now;
      await item.save();
    }

    return { ok: true, approvedCount: pending.length };
  }

  async getViolations(monthKey?: string) {
    const targetMonth = monthKey ?? new Date().toISOString().slice(0, 7);
    const [users, depts, existingViolations] = await Promise.all([
      this.userModel.find({ roleId: { $ne: "ceo" }, isActive: true }).lean(),
      this.deptModel.find().lean(),
      this.violationModel.find({ monthKey: targetMonth }).lean(),
    ]);

    const deptMap = new Map(depts.map((d) => [d.departmentId, d]));
    const violMap = new Map(existingViolations.map((v) => [v.employeeId, v]));

    const rows = users.map((u) => {
      const empId = String(u._id);
      const dept = deptMap.get(u.departmentId);
      const v = violMap.get(empId);
      return {
        id: v ? String(v._id) : empId,
        employeeId: empId,
        name: u.fullName,
        job: u.jobTitle || dept?.nameAr || u.roleId,
        departmentId: u.departmentId,
        departmentName: dept?.nameAr ?? u.departmentId,
        unresolved: v?.unresolved ?? 0,
        resolvedThisMonth: v?.resolvedThisMonth ?? 0,
        lastDay: v?.lastDay ?? undefined,
        lastLateMinutes: v?.lastLateMinutes ?? undefined,
        streak: v?.streak ?? 0,
        deduction: v?.deduction ?? ("none" as const),
        points: v?.points ?? 0,
      };
    });

    return {
      monthKey: targetMonth,
      rows,
      departments: depts.map((d) => ({ id: d.departmentId, nameAr: d.nameAr })),
    };
  }

  async createViolation(dto: CreateViolationDto) {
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

    const now = new Date();
    const monthKey = now.toISOString().slice(0, 7);
    const day = dto.day ?? now.getUTCDate();

    const updated = await this.violationModel
      .findOneAndUpdate(
        { monthKey, employeeId: dto.employeeId },
        {
          $setOnInsert: {
            monthKey,
            employeeId: dto.employeeId,
            employeeName: user.fullName,
            jobTitle: user.jobTitle || dept?.nameAr || user.roleId,
            departmentId: user.departmentId,
          },
          $inc: { unresolved: 1 },
          $set: {
            lastDay: day,
            lastLateMinutes: dto.lateMinutes,
            streak: 0,
          },
        },
        { upsert: true, new: true },
      )
      .exec();

    if (updated.unresolved >= 3 && updated.deduction === "none") {
      updated.deduction = "active";
      await updated.save();
    }

    return { ok: true, id: String(updated._id) };
  }

  async updateViolationAction(
    idOrEmployeeId: string,
    dto: UpdateViolationActionDto,
  ) {
    const monthKey = new Date().toISOString().slice(0, 7);
    let doc = Types.ObjectId.isValid(idOrEmployeeId)
      ? await this.violationModel.findById(idOrEmployeeId).exec()
      : null;

    if (!doc && Types.ObjectId.isValid(idOrEmployeeId)) {
      const user = await this.userModel.findById(idOrEmployeeId).lean();
      if (user) {
        const dept = await this.deptModel
          .findOne({ departmentId: user.departmentId })
          .lean();
        doc = await this.violationModel
          .findOneAndUpdate(
            { monthKey, employeeId: idOrEmployeeId },
            {
              $setOnInsert: {
                monthKey,
                employeeId: idOrEmployeeId,
                employeeName: user.fullName,
                jobTitle: user.jobTitle || dept?.nameAr || user.roleId,
                departmentId: user.departmentId,
              },
            },
            { upsert: true, new: true },
          )
          .exec();
      }
    }

    if (!doc) {
      throw new NotFoundException("سجل المخالفات غير موجود.");
    }

    if (dto.action === "resolve" && doc.unresolved > 0) {
      doc.unresolved -= 1;
      doc.resolvedThisMonth += 1;
      if (doc.unresolved < 3 && doc.deduction === "active") {
        doc.deduction = "cancelled";
      }
    } else if (dto.action === "cancel_deduction") {
      doc.deduction = "cancelled";
    } else if (dto.action === "award_point") {
      doc.points += 1;
    }

    await doc.save();
    return { ok: true, id: String(doc._id) };
  }
}
