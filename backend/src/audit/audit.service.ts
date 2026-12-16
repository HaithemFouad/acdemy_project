import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { AuditLog, AuditLogDocument } from "../schemas/audit-log.schema";

export interface RecordAuditParams {
  actorId: string;
  actorName: string;
  actorRole?: string;
  module:
    | "branch_assignment"
    | "employee_id"
    | "leave"
    | "after_hours"
    | "late_permission"
    | "finance";
  actionType: string;
  targetEmployeeId?: string | null;
  targetEmployeeName?: string | null;
  relatedEntityId?: string | null;
  previousValue?: Record<string, unknown> | null;
  updatedValue?: Record<string, unknown> | null;
  note?: string;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditModel: Model<AuditLogDocument>,
  ) {}

  async record(params: RecordAuditParams): Promise<void> {
    await this.auditModel.create({
      actorId: params.actorId,
      actorName: params.actorName,
      actorRole: params.actorRole ?? "",
      module: params.module,
      actionType: params.actionType,
      targetEmployeeId: params.targetEmployeeId ?? null,
      targetEmployeeName: params.targetEmployeeName ?? null,
      relatedEntityId: params.relatedEntityId ?? null,
      previousValue: params.previousValue ?? null,
      updatedValue: params.updatedValue ?? null,
      note: params.note ?? "",
    });
  }

  async listRecent(module?: string, targetEmployeeId?: string, limit = 100) {
    const filter: Record<string, unknown> = {};
    if (module) filter.module = module;
    if (targetEmployeeId) filter.targetEmployeeId = targetEmployeeId;
    return this.auditModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 200))
      .lean();
  }
}
