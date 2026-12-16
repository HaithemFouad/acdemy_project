// app/admin/(panel)/finance/subscriptions/data.ts
// Mock data & types for Accountant Subscriptions & Renewals (إدارة دورات الاشتراكات والتجديد - قسم الحسابات)

export type SubscriptionMainTabKey = "new" | "renewed" | "pending" | "cs";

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

export interface SubscriptionRecord {
  id: string;
  subscriptionId: string;
  planTypeLabel: string;
  studentName: string;
  studentInitials: string;
  avatarTone: "secondary" | "primary" | "error" | "tertiary";
  studentCodeAndGrade: string;
  parentName: string;
  parentPhone: string;
  trackKey: AcademicTrackKey;
  trackTitle: string;
  trackGroupLabel: string;
  cycleStartDate: string;
  cycleStartNote: string;
  deadlineDate: string;
  deadlineRemainingLabel: string;
  deadlineTone: "secondary" | "ping" | "outline" | "error" | "tertiary";
  statusKey: SubscriptionWindowStatus;
  statusBadgeLabel: string;
  actionVariant: "reminder_with_eye" | "urgent_reminder_with_eye" | "details_only" | "send_to_cs";
  sentToCs?: boolean;
  planFee?: number;
}

export const INITIAL_SUBSCRIPTIONS: SubscriptionRecord[] = [];
