import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type EmployeeEvaluationDocument = HydratedDocument<EmployeeEvaluation>;

@Schema({ timestamps: true, collection: "employee_evaluations" })
export class EmployeeEvaluation {
  @Prop({ required: true, index: true })
  cycleKey: string; // yyyy-mm

  @Prop({ required: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ default: "" })
  jobTitle: string;

  @Prop({ required: true })
  departmentId: string;

  @Prop({ required: true })
  departmentName: string;

  @Prop({ required: true })
  branchId: string;

  @Prop({ required: true })
  branchName: string;

  @Prop({ required: true, enum: ["office", "remote"], default: "office" })
  workMode: "office" | "remote";

  @Prop({ default: 100 })
  attendanceScore: number;

  @Prop({ default: 100 })
  reportsScore: number;

  @Prop({ default: 100 })
  tasksScore: number;

  @Prop({ default: 100 })
  disciplineScore: number;

  @Prop({ default: 100 })
  overallScore: number;

  @Prop({
    required: true,
    enum: [
      "retain_promote",
      "retain_stable",
      "probation_pip",
      "terminate_remove",
    ],
    default: "retain_stable",
  })
  recommendation:
    | "retain_promote"
    | "retain_stable"
    | "probation_pip"
    | "terminate_remove";

  @Prop({
    required: true,
    enum: ["pending", "approved_retain", "approved_pip", "approved_terminate"],
    default: "pending",
  })
  decisionStatus:
    | "pending"
    | "approved_retain"
    | "approved_pip"
    | "approved_terminate";

  @Prop({ type: String, default: null })
  decidedBy: string | null;

  @Prop({ type: Date, default: null })
  decidedAt: Date | null;
}

export const EmployeeEvaluationSchema =
  SchemaFactory.createForClass(EmployeeEvaluation);
EmployeeEvaluationSchema.index({ cycleKey: 1, employeeId: 1 }, { unique: true });
