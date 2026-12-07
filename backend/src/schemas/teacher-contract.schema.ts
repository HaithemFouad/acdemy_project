import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type TeacherContractDocument = HydratedDocument<TeacherContract>;

@Schema({ timestamps: true, collection: "teacher_contracts" })
export class TeacherContract {
  @Prop({ required: true, index: true })
  teacherId: string;

  @Prop({
    required: true,
    enum: ["fixed", "percentage", "fixed_plus_percentage"],
  })
  model: "fixed" | "percentage" | "fixed_plus_percentage";

  @Prop({ type: Number, default: null })
  fixedAmount: number | null;

  @Prop({ type: Number, default: null })
  percentage: number | null;

  @Prop({ required: true, default: "EGP" })
  currency: string;

  @Prop({ required: true })
  effectiveFrom: string; // yyyy-mm-dd

  @Prop({ type: String, default: null })
  effectiveTo: string | null;

  @Prop({ required: true })
  createdBy: string;
}

export const TeacherContractSchema =
  SchemaFactory.createForClass(TeacherContract);
