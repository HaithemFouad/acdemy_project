import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type DepartmentDocument = HydratedDocument<Department>;

@Schema({ timestamps: true, collection: "departments" })
export class Department {
  @Prop({ required: true, unique: true })
  departmentId: string;

  @Prop({ required: true })
  nameAr: string;

  @Prop({ type: String, default: "", trim: true })
  nameEn: string;

  @Prop({ required: true, default: "br_cairo" })
  branchId: string;

  @Prop({ default: "" })
  managerName: string;

  @Prop({ required: true, default: "11:00" })
  shiftStartHHmm: string;

  @Prop({ required: true, default: "20:00" })
  shiftEndHHmm: string;

  @Prop({ required: true, default: 30 })
  earlyCheckInMinutes: number;

  @Prop({ required: true, default: 10 })
  graceMinutes: number;

  @Prop({ required: true, default: 15 })
  qrCheckInCutoffMinutes: number;
}

export const DepartmentSchema = SchemaFactory.createForClass(Department);
