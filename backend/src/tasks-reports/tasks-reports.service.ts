import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { randomInt } from "crypto";
import { Model, Types } from "mongoose";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import {
  DailyReport,
  DailyReportDocument,
} from "../schemas/daily-report.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { StaffTask, StaffTaskDocument } from "../schemas/staff-task.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type {
  CreateStaffTasksDto,
  ReviewDailyReportDto,
  SubmitDailyReportDto,
  UpdateTaskStatusDto,
} from "./tasks-reports.dto";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`;
  }
  return name.slice(0, 2);
}

function mapDeptKey(
  deptId: string,
): "tech" | "acad" | "marketing" | "cs" | "finance" {
  const lower = deptId.toLowerCase();
  if (lower.includes("tech")) return "tech";
  if (lower.includes("cs")) return "cs";
  if (lower.includes("acc") || lower.includes("fin")) return "finance";
  if (lower.includes("acad")) return "acad";
  return "marketing";
}

function mapBranchKey(
  branchId: string,
  workMode: string,
): "riyadh" | "remote" | "jeddah" {
  if (workMode === "remote" || branchId === "br_online") return "remote";
  if (branchId === "br_damietta") return "jeddah";
  return "riyadh";
}

const TASK_BADGE: Record<StaffTask["status"], string> = {
  new: "مهمة جديدة",
  in_progress: "قيد التنفيذ",
  overdue: "متأخرة",
  completed: "مكتملة",
};

const REPORT_BADGE: Record<DailyReport["status"], string> = {
  received: "تم الاستلام",
  review: "قيد المراجعة",
  not_sent: "لم يُرسل",
  late: "تأخير",
};

@Injectable()
export class TasksReportsService {
  constructor(
    @InjectModel(StaffTask.name)
    private readonly taskModel: Model<StaffTaskDocument>,
    @InjectModel(DailyReport.name)
    private readonly reportModel: Model<DailyReportDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
    @InjectModel(Branch.name)
    private readonly branchModel: Model<BranchDocument>,
  ) {}

  private formatTask(t: StaffTask & { _id: unknown; createdAt?: Date }) {
    const sentDate = t.createdAt
      ? new Date(t.createdAt).toLocaleDateString("ar-EG", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : t.dueDate;

    return {
      code: t.code,
      title: t.title,
      employeeName: t.employeeName,
      employeeFullWithCode: `${t.employeeName} (${t.employeeCode})`,
      employeeInitials: getInitials(t.employeeName),
      avatarTone:
        t.status === "overdue"
          ? ("error" as const)
          : t.status === "completed"
            ? ("tertiary" as const)
            : ("primary" as const),
      deptAndBranch: `${t.departmentName} - ${t.branchName}`,
      departmentFull: t.departmentName,
      sentDate,
      dueDateLabel: `${t.dueDate} (${t.dueTime})`,
      dueDateShort: t.dueDate,
      dueTone:
        t.status === "overdue" || t.priority === "urgent"
          ? ("error" as const)
          : t.status === "completed"
            ? ("tertiary" as const)
            : ("normal" as const),
      status: t.status,
      statusBadgeLabel: TASK_BADGE[t.status],
      drawerStatusLabel: TASK_BADGE[t.status],
      description: t.description || t.title,
    };
  }

  async getOverview() {
    const [users, depts, branches, tasks, reports] = await Promise.all([
      this.userModel.find({ roleId: { $ne: "ceo" }, isActive: true }).lean(),
      this.deptModel.find().lean(),
      this.branchModel.find().lean(),
      this.taskModel.find().sort({ createdAt: -1 }).lean(),
      this.reportModel.find().sort({ reportDate: -1, createdAt: -1 }).lean(),
    ]);

    const deptMap = new Map(depts.map((d) => [d.departmentId, d]));
    const branchMap = new Map(branches.map((b) => [b.branchId, b]));

    const assignableStaff = users.map((u) => {
      const dept = deptMap.get(u.departmentId);
      const branch = branchMap.get(u.branchId);
      return {
        id: String(u._id),
        name: u.fullName,
        code: u.code,
        initials: getInitials(u.fullName),
        avatarTone: "primary" as const,
        jobTitle: u.jobTitle || dept?.nameAr || u.roleId,
        deptKey: mapDeptKey(u.departmentId),
        teamLabel: u.team ?? "بدون فريق",
        branchLabel: branch?.nameAr ?? u.branchId,
      };
    });

    const formattedTasks = tasks.map((t) => this.formatTask(t));

    const dailyReports = reports.map((r) => ({
      id: String(r._id),
      employeeName: r.employeeName,
      employeeCode: r.employeeCode,
      employeeInitials: getInitials(r.employeeName),
      avatarTone:
        r.status === "not_sent"
          ? ("error" as const)
          : r.status === "late"
            ? ("secondary" as const)
            : ("primary" as const),
      departmentKey: mapDeptKey(r.departmentId),
      departmentLabel: r.departmentName,
      branchKey: mapBranchKey(r.branchId, "office"),
      branchLabel: r.branchName,
      reportDate: r.reportDate,
      sentTime: r.sentTime,
      sentTimeTone:
        r.status === "late" || r.status === "not_sent"
          ? ("error" as const)
          : ("normal" as const),
      progressPercent: r.progressPercent,
      progressTone:
        (r.progressPercent ?? 0) >= 85
          ? ("tertiary" as const)
          : ("primary" as const),
      status: r.status,
      statusLabel: REPORT_BADGE[r.status],
      modalTimeLabel: `${r.reportDate} • ${r.sentTime}`,
      summary: r.summary ?? "",
      hrAuditNote: r.hrAuditNote ?? "",
    }));

    const complianceRows = users.map((u) => {
      const empId = String(u._id);
      const dept = deptMap.get(u.departmentId);
      const branch = branchMap.get(u.branchId);
      const empTasks = tasks.filter((t) => t.employeeId === empId);
      const totalTasks = empTasks.length;
      const onTimeTasks = empTasks.filter(
        (t) => t.status === "completed",
      ).length;
      const lateTasks = empTasks.filter((t) => t.status === "overdue").length;
      const rate =
        totalTasks === 0 ? 100 : Math.round((onTimeTasks / totalTasks) * 100);
      return {
        employeeDisplay: `${u.fullName} (${u.code})`,
        employeeNameOnly: u.fullName,
        employeeCode: u.code,
        deptAndBranch: `${dept?.nameAr ?? u.departmentId} - ${branch?.nameAr ?? u.branchId}`,
        totalTasks,
        onTimeTasks,
        lateTasks,
        notSubmittedTasks: 0,
        complianceLabel: `${rate}% التزام`,
        complianceTone:
          rate >= 80
            ? ("tertiary" as const)
            : rate >= 50
              ? ("secondary" as const)
              : ("error" as const),
        needsAction: lateTasks > 0,
      };
    });

    const overdueAlerts = tasks
      .filter((t) => t.status === "overdue")
      .map((t) => ({
        code: t.code,
        delayBadge: "متأخرة",
        delayPeriod: "تجاوز الموعد",
        title: t.title,
        description: t.description || t.title,
        employeeName: t.employeeName,
        employeeCode: t.employeeCode,
        employeeInitials: getInitials(t.employeeName),
        avatarTone: "error" as const,
        departmentAndBranch: `${t.departmentName} - ${t.branchName}`,
        departmentOnly: t.departmentName,
        branchOnly: t.branchName,
        dueLabel: `${t.dueDate} (${t.dueTime})`,
        originalDueDetailed: `${t.dueDate} الساعة ${t.dueTime}`,
      }));

    return {
      assignableStaff,
      tasks: formattedTasks,
      dailyReports,
      complianceRows,
      overdueAlerts,
    };
  }

  async createTasks(dto: CreateStaffTasksDto, callerName: string) {
    const validIds = dto.employeeIds.filter((id) => Types.ObjectId.isValid(id));
    if (validIds.length === 0) {
      throw new NotFoundException("لم يتم تحديد موظفين صالحين.");
    }

    const [users, depts, branches] = await Promise.all([
      this.userModel.find({ _id: { $in: validIds } }).lean(),
      this.deptModel.find().lean(),
      this.branchModel.find().lean(),
    ]);

    if (users.length === 0) {
      throw new NotFoundException("الموظفون المحددون غير موجودين.");
    }

    const deptMap = new Map(depts.map((d) => [d.departmentId, d]));
    const branchMap = new Map(branches.map((b) => [b.branchId, b]));
    const year = new Date().getUTCFullYear();

    const createdItems = [];
    for (const u of users) {
      const dept = deptMap.get(u.departmentId);
      const branch = branchMap.get(u.branchId);
      const code = `TSK-${year}-${randomInt(100, 999)}`;

      const created = await this.taskModel.create({
        code,
        employeeId: String(u._id),
        employeeName: u.fullName,
        employeeCode: u.code,
        departmentId: u.departmentId,
        departmentName: dept?.nameAr ?? u.departmentId,
        branchId: u.branchId,
        branchName: branch?.nameAr ?? u.branchId,
        title: dto.title.trim(),
        description: dto.description?.trim() ?? "",
        priority: dto.priority ?? "normal",
        dueDate: dto.dueDate,
        dueTime: dto.dueTime ?? "16:00",
        status: "new",
        createdBy: callerName,
      });

      createdItems.push(this.formatTask(created.toObject()));
    }

    return { items: createdItems };
  }

  async updateTaskStatus(codeOrId: string, dto: UpdateTaskStatusDto) {
    const filter = Types.ObjectId.isValid(codeOrId)
      ? { _id: codeOrId }
      : { code: codeOrId };
    const updated = await this.taskModel
      .findOneAndUpdate(filter, { $set: { status: dto.status } }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException("المهمة غير موجودة.");
    }
    return { item: this.formatTask(updated) };
  }

  async submitDailyReport(dto: SubmitDailyReportDto) {
    if (!Types.ObjectId.isValid(dto.employeeId)) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    const user = await this.userModel.findById(dto.employeeId).lean();
    if (!user) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    const [dept, branch] = await Promise.all([
      this.deptModel.findOne({ departmentId: user.departmentId }).lean(),
      this.branchModel.findOne({ branchId: user.branchId }).lean(),
    ]);

    const now = new Date();
    const reportDate = dto.reportDate ?? now.toISOString().slice(0, 10);
    const sentTime = now.toTimeString().slice(0, 5);

    const updated = await this.reportModel
      .findOneAndUpdate(
        { employeeId: dto.employeeId, reportDate },
        {
          $set: {
            employeeName: user.fullName,
            employeeCode: user.code,
            departmentId: user.departmentId,
            departmentName: dept?.nameAr ?? user.departmentId,
            branchId: user.branchId,
            branchName: branch?.nameAr ?? user.branchId,
            sentTime,
            progressPercent: dto.progressPercent ?? 100,
            status: "received",
            summary: dto.summary.trim(),
          },
        },
        { upsert: true, new: true },
      )
      .lean();

    return { item: updated };
  }

  async reviewDailyReport(id: string, dto: ReviewDailyReportDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("التقرير غير موجود.");
    }
    const updated = await this.reportModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            status: dto.status,
            ...(dto.hrAuditNote !== undefined
              ? { hrAuditNote: dto.hrAuditNote.trim() }
              : {}),
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) {
      throw new NotFoundException("التقرير غير موجود.");
    }
    return { item: updated };
  }

  async getMyWorkspace(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new NotFoundException("الموظف غير موجود.");
    }
    const user = await this.userModel.findById(userId).lean();
    if (!user) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    const [dept, branch, tasks, reports] = await Promise.all([
      this.deptModel.findOne({ departmentId: user.departmentId }).lean(),
      this.branchModel.findOne({ branchId: user.branchId }).lean(),
      this.taskModel
        .find({ employeeId: userId })
        .sort({ createdAt: -1 })
        .lean(),
      this.reportModel
        .find({ employeeId: userId })
        .sort({ reportDate: -1, createdAt: -1 })
        .limit(30)
        .lean(),
    ]);

    return {
      employee: {
        id: String(user._id),
        fullName: user.fullName,
        code: user.code,
        email: user.email,
        jobTitle: user.jobTitle || dept?.nameAr || user.roleId,
        departmentId: user.departmentId,
        departmentName: dept?.nameAr ?? user.departmentId,
        branchId: user.branchId,
        branchName: branch?.nameAr ?? user.branchId,
        workMode: user.workMode,
        shiftStart: dept?.shiftStartHHmm ?? "11:00",
        shiftEnd: dept?.shiftEndHHmm ?? "20:00",
      },
      tasks: tasks.map((t) => this.formatTask(t)),
      reports: reports.map((r) => ({
        id: String(r._id),
        reportDate: r.reportDate,
        sentTime: r.sentTime,
        progressPercent: r.progressPercent,
        status: r.status,
        summary: r.summary,
        hrAuditNote: r.hrAuditNote,
      })),
    };
  }

  async updateMyTaskStatus(
    userId: string,
    codeOrId: string,
    status: "in_progress" | "completed",
  ) {
    const filter = Types.ObjectId.isValid(codeOrId)
      ? { _id: codeOrId, employeeId: userId }
      : { code: codeOrId, employeeId: userId };
    const updated = await this.taskModel
      .findOneAndUpdate(filter, { $set: { status } }, { new: true })
      .lean();
    if (!updated) {
      throw new NotFoundException("المهمة غير موجودة أو غير مسندة لك.");
    }
    return { item: this.formatTask(updated) };
  }
}
