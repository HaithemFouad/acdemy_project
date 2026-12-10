import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import {
  SubstituteAssignment,
  SubstituteAssignmentDocument,
} from "../schemas/substitute-assignment.schema";
import {
  TeacherContract,
  TeacherContractDocument,
} from "../schemas/teacher-contract.schema";
import {
  TeacherSessionEvent,
  TeacherSessionEventDocument,
} from "../schemas/teacher-session-event.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type {
  CreateSubAssignmentDto,
  CreateTeacherContractDto,
  CreateTeacherEventDto,
} from "./teacher-affairs.dto";

@Injectable()
export class TeacherAffairsService {
  constructor(
    @InjectModel(TeacherContract.name)
    private readonly contractModel: Model<TeacherContractDocument>,
    @InjectModel(TeacherSessionEvent.name)
    private readonly eventModel: Model<TeacherSessionEventDocument>,
    @InjectModel(SubstituteAssignment.name)
    private readonly subModel: Model<SubstituteAssignmentDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
  ) {}

  async getOverview() {
    const [users, depts, contracts, events, subs] = await Promise.all([
      this.userModel.find({ roleId: { $ne: "ceo" } }).lean(),
      this.deptModel.find().lean(),
      this.contractModel.find().sort({ effectiveFrom: -1 }).lean(),
      this.eventModel.find().sort({ scheduledAt: -1 }).lean(),
      this.subModel.find().sort({ scheduledAt: -1 }).lean(),
    ]);

    const deptMap = new Map(depts.map((d) => [d.departmentId, d]));
    const teacherUsers = users.filter((u) => {
      const title = (u.jobTitle ?? "").toLowerCase();
      const deptName = (deptMap.get(u.departmentId)?.nameAr ?? "").toLowerCase();
      return (
        u.roleId === "technical" ||
        u.departmentId === "tech" ||
        title.includes("معلم") ||
        title.includes("مدرس") ||
        title.includes("مدرب") ||
        title.includes("أستاذ") ||
        title.includes("teacher") ||
        title.includes("instructor") ||
        deptName.includes("معلم") ||
        deptName.includes("تدريس")
      );
    });

    const teachers = teacherUsers.map((u) => {
      const dept = deptMap.get(u.departmentId);
      return {
        id: String(u._id),
        name: u.fullName,
        code: u.code,
        specialty: u.jobTitle || dept?.nameAr || "معلم / مدرب",
        status: u.isActive ? ("active" as const) : ("inactive" as const),
      };
    });

    const formattedContracts = contracts.map((c) => ({
      id: String(c._id),
      teacherId: c.teacherId,
      model: c.model,
      fixedAmount: c.fixedAmount ?? undefined,
      percentage: c.percentage ?? undefined,
      currency: c.currency,
      effectiveFrom: c.effectiveFrom,
      effectiveTo: c.effectiveTo,
    }));

    const formattedEvents = events.map((e) => ({
      id: String(e._id),
      teacherId: e.teacherId,
      type: e.type,
      sessionTitle: e.sessionTitle,
      scheduledAt: e.scheduledAt,
      noticeGivenAt: e.noticeGivenAt,
      minutesLate: e.minutesLate ?? undefined,
      classValue: e.classValue,
      currency: e.currency,
      approvedBy: e.approvedBy,
    }));

    const formattedSubs = subs.map((s) => ({
      id: String(s._id),
      sessionTitle: s.sessionTitle,
      scheduledAt: s.scheduledAt,
      originalTeacherId: s.originalTeacherId,
      substituteTeacherId: s.substituteTeacherId,
      selectedBy: s.selectedBy,
      actualMinutes: s.actualMinutes,
      hrApprovedBy: s.hrApprovedBy,
    }));

    const entitlements = subs
      .filter((s) => Boolean(s.hrApprovedBy))
      .map((s) => ({
        id: `ent_${String(s._id)}`,
        teacherId: s.substituteTeacherId,
        role: "substitute" as const,
        minutes: s.actualMinutes ?? 60,
        earned: 0,
        deduction: 0,
        currency: "EGP",
      }));

    return {
      teachers,
      contracts: formattedContracts,
      events: formattedEvents,
      subs: formattedSubs,
      entitlements,
    };
  }

  async createContract(dto: CreateTeacherContractDto, callerName: string) {
    const prev = new Date(`${dto.effectiveFrom}T00:00:00Z`);
    prev.setUTCDate(prev.getUTCDate() - 1);
    const dayBefore = prev.toISOString().slice(0, 10);

    await this.contractModel.updateMany(
      { teacherId: dto.teacherId, effectiveTo: null },
      { $set: { effectiveTo: dayBefore } },
    );

    const created = await this.contractModel.create({
      teacherId: dto.teacherId,
      model: dto.model,
      fixedAmount: dto.fixedAmount ?? null,
      percentage: dto.percentage ?? null,
      currency: dto.currency,
      effectiveFrom: dto.effectiveFrom,
      effectiveTo: null,
      createdBy: callerName,
    });

    return {
      contract: {
        id: String(created._id),
        teacherId: created.teacherId,
        model: created.model,
        fixedAmount: created.fixedAmount ?? undefined,
        percentage: created.percentage ?? undefined,
        currency: created.currency,
        effectiveFrom: created.effectiveFrom,
        effectiveTo: created.effectiveTo,
      },
    };
  }

  async createEvent(dto: CreateTeacherEventDto) {
    const created = await this.eventModel.create({
      teacherId: dto.teacherId,
      type: dto.type,
      sessionTitle: dto.sessionTitle.trim(),
      scheduledAt: dto.scheduledAt,
      noticeGivenAt: dto.noticeGivenAt ?? null,
      minutesLate: dto.minutesLate ?? 0,
      classValue: dto.classValue,
      currency: dto.currency ?? "EGP",
      approvedBy: null,
    });
    return { id: String(created._id) };
  }

  async approveEvent(id: string, callerName: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("حدث الحصة غير موجود.");
    }
    const updated = await this.eventModel
      .findByIdAndUpdate(
        id,
        { $set: { approvedBy: callerName } },
        { new: true },
      )
      .lean();
    if (!updated) {
      throw new NotFoundException("حدث الحصة غير موجود.");
    }
    return { ok: true, id: String(updated._id), approvedBy: updated.approvedBy };
  }

  async createSub(dto: CreateSubAssignmentDto, callerName: string) {
    const created = await this.subModel.create({
      sessionTitle: dto.sessionTitle.trim(),
      scheduledAt: dto.scheduledAt,
      originalTeacherId: dto.originalTeacherId,
      substituteTeacherId: dto.substituteTeacherId,
      selectedBy: dto.selectedBy ?? callerName,
      actualMinutes: dto.actualMinutes ?? null,
      hrApprovedBy: null,
    });
    return { id: String(created._id) };
  }

  async approveSub(id: string, callerName: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("تكليف البديل غير موجود.");
    }
    const updated = await this.subModel
      .findByIdAndUpdate(
        id,
        { $set: { hrApprovedBy: callerName } },
        { new: true },
      )
      .lean();
    if (!updated) {
      throw new NotFoundException("تكليف البديل غير موجود.");
    }
    return {
      ok: true,
      id: String(updated._id),
      hrApprovedBy: updated.hrApprovedBy,
    };
  }
}
