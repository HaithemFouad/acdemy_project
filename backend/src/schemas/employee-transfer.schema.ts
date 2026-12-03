import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type EmployeeTransferDocument = HydratedDocument<EmployeeTransfer>;

@Schema({ timestamps: true, collection: "employee_transfers" })
export class EmployeeTransfer {
  @Prop({ required: true })
  employeeId: string;

  @Prop({ required: true })
  employeeName: string;

  @Prop({ required: true })
  employeeCode: string;

  @Prop({ required: true })
  fromDepartmentId: string;

  @Prop({ required: true })
  fromDepartmentName: string;

  @Prop({ required: true })
  toDepartmentId: string;

  @Prop({ required: true })
  toDepartmentName: string;

  @Prop({ default: "غير محدد" })
  toLeadName: string;

  @Prop({ required: true })
  toBranchId: string;

  @Prop({ default: "نقل تنظيمي" })
  reason: string;
}

export const EmployeeTransferSchema =
  SchemaFactory.createForClass(EmployeeTransfer);
