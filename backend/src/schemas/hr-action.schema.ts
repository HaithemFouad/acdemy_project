import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type HrActionDocument = HydratedDocument<HrAction>;
export type HrActionType = "bonus" | "deduction" | "other";

@Schema({ timestamps: true, collection: "hr_actions" })
export class HrAction {
  @Prop({ required: true, index: true })
  employeeId: string;

  @Prop({ required: true, enum: ["bonus", "deduction", "other"] })
  type: HrActionType;

  @Prop({ type: Number, default: null })
  amount: number | null;

  @Prop({ type: String, default: "EGP" })
  currency: string | null;

  @Prop({ required: true })
  reason: string;

  @Prop({ required: true })
  createdBy: string;

  @Prop({ required: true, index: true })
  effectiveDate: string; // yyyy-mm-dd
}

export const HrActionSchema = SchemaFactory.createForClass(HrAction);
