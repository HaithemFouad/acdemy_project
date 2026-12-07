import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type StaffTaskDocument = HydratedDocument<StaffTask>;

@Schema({ timestamps: true, collection: "staff_tasks" })
export class StaffTask {
  @Prop({ required: true, unique: true })
  code: string;

  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ required: true })
  departmentId: string;

  @Prop({ required: true })
  departmentName: string;

  @Prop({ required: true })
  branchId: string;

  @Prop({ required: true })
  branchName: string;

  @Prop({ required: true })
  title: string;

  @Prop({ default: "" })
  description: string;

  @Prop({
    required: true,
    enum: ["normal", "high", "urgent"],
    default: "normal",
  })
  priority: "normal" | "high" | "urgent";

  @Prop({ required: true })
  dueDate: string; // yyyy-mm-dd

  @Prop({ default: "16:00" })
  dueTime: string;

  @Prop({
    required: true,
    enum: ["new", "in_progress", "overdue", "completed"],
    default: "new",
    index: true,
  })
  status: "new" | "in_progress" | "overdue" | "completed";

  @Prop({ required: true })
  createdBy: string;
}

export const StaffTaskSchema = SchemaFactory.createForClass(StaffTask);
