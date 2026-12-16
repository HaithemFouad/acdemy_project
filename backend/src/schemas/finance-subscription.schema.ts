import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type FinanceSubscriptionDocument = HydratedDocument<FinanceSubscription>;

export type SubscriptionWindowStatus =
  | "in-window"
  | "24h"
  | "expired"
  | "new-paid"
  | "renewed-paid";

export type AcademicTrackKey =
  | "ai"
  | "math"
  | "programming"
  | "languages"
  | "sciences"
  | "design";

@Schema({ timestamps: true, collection: "finance_subscriptions" })
export class FinanceSubscription {
  @Prop({ required: true, unique: true, trim: true })
  subscriptionCode: string;

  @Prop({ required: true, default: "اشتراك شهري", trim: true })
  planTypeLabel: string;

  @Prop({ required: true, trim: true })
  studentName: string;

  @Prop({ required: true, trim: true, index: true })
  studentCode: string;

  @Prop({ default: "", trim: true })
  studentGrade: string;

  @Prop({ required: true, trim: true })
  parentName: string;

  @Prop({ required: true, trim: true })
  parentPhone: string;

  @Prop({
    required: true,
    enum: ["ai", "math", "programming", "languages", "sciences", "design"],
    default: "ai",
    index: true,
  })
  trackKey: AcademicTrackKey;

  @Prop({ required: true, trim: true })
  trackTitle: string;

  @Prop({ default: "", trim: true })
  trackGroupLabel: string;

  @Prop({ required: true, trim: true })
  cycleStartDate: string;

  @Prop({ required: true, trim: true })
  deadlineDate: string;

  @Prop({
    required: true,
    enum: ["in-window", "24h", "expired", "new-paid", "renewed-paid"],
    default: "in-window",
    index: true,
  })
  statusKey: SubscriptionWindowStatus;

  @Prop({ default: 0, min: 0 })
  planFee: number;

  @Prop({ default: "EGP", trim: true })
  currency: string;

  @Prop({ default: false, index: true })
  sentToCs: boolean;

  @Prop({ type: Date, default: null })
  sentToCsAt: Date | null;

  @Prop({ default: 0 })
  reminderCount: number;

  @Prop({ type: Date, default: null })
  lastReminderAt: Date | null;
}

export const FinanceSubscriptionSchema =
  SchemaFactory.createForClass(FinanceSubscription);
FinanceSubscriptionSchema.index({ statusKey: 1, trackKey: 1 });
