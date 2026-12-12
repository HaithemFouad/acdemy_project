import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { AuditService } from "../audit/audit.service";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import {
  TemporaryBranchAssignment,
  TemporaryBranchAssignmentDocument,
} from "../schemas/temporary-branch-assignment.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type {
  CreateBranchAssignmentDto,
  DecideBranchAssignmentDto,
} from "./branch-assignments.dto";

export interface ActorInfo {
  userId: string;
  fullName: string;
  roleId: string;
}

@Injectable()
export class BranchAssignmentsService {
  constructor(
    @InjectModel(TemporaryBranchAssignment.name)
    private readonly assignmentModel: Model<TemporaryBranchAssignmentDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Branch.name)
    private readonly branchModel: Model<BranchDocument>,
    private readonly auditService: AuditService,
  ) {}

  getCairoDateKey(date = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
    }).format(date);
  }

  async getEffectiveBranchId(
    employeeId: string,
    dateKey?: string,
  ): Promise<{
    branchId: string | null;
    assignment: TemporaryBranchAssignment | null;
  }> {
    const today = dateKey ?? this.getCairoDateKey();
    const active = await this.assignmentModel
      .findOne({
        employeeId,
        status: "approved",
        startDate: { $lte: today },
        endDate: { $gte: today },
      })
      .sort({ startDate: -1 })
      .lean();

    return {
      branchId: active ? active.targetBranchId : null,
      assignment: active ?? null,
    };
  }

  private computeEffectiveState(
    row: TemporaryBranchAssignment,
    today: string,
  ): string {
    if (row.status !== "approved") return row.status;
    if (today < row.startDate) return "scheduled";
    if (today > row.endDate) return "expired";
    return "active";
  }

  async list(employeeId?: string) {
    const filter = employeeId ? { employeeId } : {};
    const [items, branches] = await Promise.all([
      this.assignmentModel.find(filter).sort({ createdAt: -1 }).lean(),
      this.branchModel.find().lean(),
    ]);
    const branchMap = new Map(branches.map((b) => [b.branchId, b.nameAr]));
    const today = this.getCairoDateKey();

    return {
      today,
      items: items.map((item) => ({
        id: String(item._id),
        employeeId: item.employeeId,
        employeeCode: item.employeeCode,
        employeeName: item.employeeName,
        originalBranchId: item.originalBranchId,
        originalBranchName:
          branchMap.get(item.originalBranchId) ?? item.originalBranchId,
        targetBranchId: item.targetBranchId,
        targetBranchName:
          branchMap.get(item.targetBranchId) ?? item.targetBranchId,
        startDate: item.startDate,
        endDate: item.endDate,
        reason: item.reason,
        status: item.status,
        effectiveState: this.computeEffectiveState(item, today),
        createdByName: item.createdByName,
        decidedByName: item.decidedByName,
        decidedAt: item.decidedAt,
        decisionNote: item.decisionNote,
        createdAt: (item as unknown as { createdAt?: Date }).createdAt ?? null,
      })),
    };
  }

  async create(dto: CreateBranchAssignmentDto, actor: ActorInfo) {
    if (dto.startDate > dto.endDate) {
      throw new BadRequestException(
        "تاريخ البداية يجب أن يكون قبل أو مساوياً لتاريخ النهاية.",
      );
    }
    if (!Types.ObjectId.isValid(dto.employeeId)) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    const [user, targetBranch] = await Promise.all([
      this.userModel.findById(dto.employeeId).lean(),
      this.branchModel.findOne({ branchId: dto.targetBranchId }).lean(),
    ]);

    if (!user || !user.isActive) {
      throw new NotFoundException("الموظف غير موجود أو غير نشط.");
    }
    if (!targetBranch) {
      throw new NotFoundException("الفرع الوجهة غير موجود.");
    }
    if (dto.targetBranchId === user.branchId) {
      throw new BadRequestException(
        "الفرع الوجهة مطابق للفرع الأساسي للموظف بالفعل.",
      );
    }

    const conflict = await this.assignmentModel
      .findOne({
        employeeId: String(user._id),
        status: { $in: ["pending_ceo", "approved"] },
        startDate: { $lte: dto.endDate },
        endDate: { $gte: dto.startDate },
      })
      .lean();

    if (conflict) {
      throw new ConflictException(
        `يوجد تكليف فرع مؤقت متداخل لهذا الموظف (${conflict.startDate} إلى ${conflict.endDate}).`,
      );
    }

    const created = await this.assignmentModel.create({
      employeeId: String(user._id),
      employeeCode: user.code,
      employeeName: user.fullName,
      originalBranchId: user.branchId,
      targetBranchId: dto.targetBranchId,
      startDate: dto.startDate,
      endDate: dto.endDate,
      reason: dto.reason?.trim() ?? "",
      status: "pending_ceo",
      createdById: actor.userId,
      createdByName: actor.fullName,
    });

    // Post-insert deterministic tie-breaker: only roll back if an earlier (_id < created._id) overlapping assignment exists
    const raceConflict = await this.assignmentModel
      .findOne({
        _id: { $lt: created._id },
        employeeId: String(user._id),
        status: { $in: ["pending_ceo", "approved"] },
        startDate: { $lte: dto.endDate },
        endDate: { $gte: dto.startDate },
      })
      .lean();
    if (raceConflict) {
      await this.assignmentModel.deleteOne({ _id: created._id });
      throw new ConflictException(
        `يوجد تكليف فرع مؤقت متداخل لهذا الموظف (${raceConflict.startDate} إلى ${raceConflict.endDate}).`,
      );
    }

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "branch_assignment",
      actionType: "create",
      targetEmployeeId: String(user._id),
      targetEmployeeName: user.fullName,
      relatedEntityId: String(created._id),
      previousValue: { branchId: user.branchId },
      updatedValue: {
        targetBranchId: dto.targetBranchId,
        startDate: dto.startDate,
        endDate: dto.endDate,
        status: "pending_ceo",
      },
      note: dto.reason?.trim() ?? "",
    });

    return { id: String(created._id), status: created.status };
  }

  async decide(id: string, dto: DecideBranchAssignmentDto, actor: ActorInfo) {
    if (actor.roleId !== "ceo") {
      throw new ForbiddenException(
        "فقط المدير التنفيذي للأكاديمية (CEO) يملك صلاحية اعتماد أو رفض التكليفات المؤقتة.",
      );
    }
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("طلب التكليف غير موجود.");
    }

    const doc = await this.assignmentModel.findById(id).exec();
    if (!doc) {
      throw new NotFoundException("طلب التكليف غير موجود.");
    }
    if (doc.status !== "pending_ceo") {
      throw new BadRequestException("تم البت في هذا الطلب مسبقاً.");
    }

    if (dto.status === "approved") {
      const conflict = await this.assignmentModel
        .findOne({
          _id: { $ne: doc._id },
          employeeId: doc.employeeId,
          status: "approved",
          startDate: { $lte: doc.endDate },
          endDate: { $gte: doc.startDate },
        })
        .lean();
      if (conflict) {
        throw new ConflictException(
          `يوجد تكليف معتمد متداخل (${conflict.startDate} إلى ${conflict.endDate}).`,
        );
      }
    }

    const prevStatus = doc.status;
    doc.status = dto.status;
    doc.decidedById = actor.userId;
    doc.decidedByName = actor.fullName;
    doc.decidedAt = new Date();
    doc.decisionNote = dto.decisionNote?.trim() ?? "";
    await doc.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "branch_assignment",
      actionType: dto.status === "approved" ? "approve" : "reject",
      targetEmployeeId: doc.employeeId,
      targetEmployeeName: doc.employeeName,
      relatedEntityId: String(doc._id),
      previousValue: { status: prevStatus },
      updatedValue: {
        status: doc.status,
        targetBranchId: doc.targetBranchId,
        startDate: doc.startDate,
        endDate: doc.endDate,
      },
      note: doc.decisionNote,
    });

    return { id: String(doc._id), status: doc.status };
  }

  async cancel(id: string, actor: ActorInfo) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException("طلب التكليف غير موجود.");
    }
    const doc = await this.assignmentModel.findById(id).exec();
    if (!doc) {
      throw new NotFoundException("طلب التكليف غير موجود.");
    }
    if (doc.status !== "pending_ceo" && doc.status !== "approved") {
      throw new BadRequestException("لا يمكن إلغاء هذا التكليف في حالته الحالية.");
    }

    const prevStatus = doc.status;
    doc.status = "cancelled";
    doc.decidedById = actor.userId;
    doc.decidedByName = actor.fullName;
    doc.decidedAt = new Date();
    await doc.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "branch_assignment",
      actionType: "cancel",
      targetEmployeeId: doc.employeeId,
      targetEmployeeName: doc.employeeName,
      relatedEntityId: String(doc._id),
      previousValue: { status: prevStatus },
      updatedValue: { status: "cancelled" },
    });

    return { id: String(doc._id), status: doc.status };
  }
}
