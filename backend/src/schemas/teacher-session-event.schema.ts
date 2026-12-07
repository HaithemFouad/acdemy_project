import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type TeacherSessionEventDocument = HydratedDocument<TeacherSessionEvent>;

@Schema({ timestamps: true, collection: "teacher_session_events" })
export class TeacherSessionEvent {
  @Prop({ required: true, index: true })
  teacherId: string;

  @Prop({ required: true, enum: ["absent", "late", "left_early"] })
  type: "absent" | "late" | "left_early";

  @Prop({ required: true })
  sessionTitle: string;

  @Prop({ required: true })
  scheduledAt: string; // yyyy-mm-ddTHH:mm

  @Prop({ type: String, default: null })
  noticeGivenAt: string | null;

  @Prop({ type: Number, default: 0 })
  minutesLate: number;

  @Prop({ required: true, min: 0 })
  classValue: number;

  @Prop({ required: true, default: "EGP" })
  currency: string;

  @Prop({ type: String, default: null })
  approvedBy: string | null;
}

export const TeacherSessionEventSchema =
  SchemaFactory.createForClass(TeacherSessionEvent);
