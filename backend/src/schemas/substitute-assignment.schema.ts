import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type SubstituteAssignmentDocument =
  HydratedDocument<SubstituteAssignment>;

@Schema({ timestamps: true, collection: "substitute_assignments" })
export class SubstituteAssignment {
  @Prop({ required: true })
  sessionTitle: string;

  @Prop({ required: true })
  scheduledAt: string; // yyyy-mm-ddTHH:mm

  @Prop({ required: true })
  originalTeacherId: string;

  @Prop({ required: true })
  substituteTeacherId: string;

  @Prop({ required: true, default: "HR" })
  selectedBy: string;

  @Prop({ type: Number, default: null })
  actualMinutes: number | null;

  @Prop({ type: String, default: null })
  hrApprovedBy: string | null;
}

export const SubstituteAssignmentSchema =
  SchemaFactory.createForClass(SubstituteAssignment);
