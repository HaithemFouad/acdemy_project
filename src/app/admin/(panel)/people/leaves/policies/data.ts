// app/admin/people/dashboard/leave-policies/data.ts
// Mirrors ERD: leave_policy (versioned) and leave_balance (unique user + type + year).
import type { LeaveType } from "../data";

// salary_effect_config is a jsonb whose shape the design doc leaves open ("HR policy per type, NOT assumed paid/unpaid").
// This shape is a PROPOSAL: confirm it before building the backend.
export type SalaryEffect =
  | { mode: "unset" }
  | { mode: "none" } // no deduction
  | { mode: "partial"; percent: number } // deduct % of daily pay
  | { mode: "full" }; // full daily deduction

export interface Policy {
  id: string;
  leaveType: LeaveType;
  salaryEffect: SalaryEffect;
  carryOverEnabled?: boolean;
  maxCarryOverDays?: number;
  effectiveFrom: string; // yyyy-mm-dd
  effectiveTo: string | null; // null = in force
}

export interface Balance {
  id: string;
  person: { name: string; code: string };
  leaveType: LeaveType;
  year: number;
  entitled: number;
  used: number;
}

export const POLICIES: Policy[] = [
  {
    id: "p1",
    leaveType: "annual",
    salaryEffect: { mode: "unset" },
    effectiveFrom: "2026-01-01",
    effectiveTo: null,
  },
  {
    id: "p2",
    leaveType: "sick",
    salaryEffect: { mode: "unset" },
    effectiveFrom: "2026-01-01",
    effectiveTo: null,
  },
  {
    id: "p2o",
    leaveType: "sick",
    salaryEffect: { mode: "unset" },
    effectiveFrom: "2025-01-01",
    effectiveTo: "2025-12-31",
  },
  {
    id: "p3",
    leaveType: "emergency",
    salaryEffect: { mode: "unset" },
    effectiveFrom: "2026-01-01",
    effectiveTo: null,
  },
  {
    id: "p4",
    leaveType: "unpaid",
    salaryEffect: { mode: "unset" },
    effectiveFrom: "2026-01-01",
    effectiveTo: null,
  },
];

export const BALANCES: Balance[] = [
  {
    id: "b1",
    person: { name: "أحمد الشناوي", code: "EMP-1048" },
    leaveType: "annual",
    year: 2026,
    entitled: 21,
    used: 7,
  },
  {
    id: "b2",
    person: { name: "مريم الفهد", code: "EMP-1022" },
    leaveType: "sick",
    year: 2026,
    entitled: 15,
    used: 6,
  },
  {
    id: "b3",
    person: { name: "زياد إبراهيم", code: "EMP-1087" },
    leaveType: "emergency",
    year: 2026,
    entitled: 5,
    used: 3,
  },
  {
    id: "b4",
    person: { name: "خالد السعيد", code: "EMP-1011" },
    leaveType: "annual",
    year: 2026,
    entitled: 30,
    used: 12,
  },
  {
    id: "b5",
    person: { name: "داليا مصطفى", code: "EMP-1094" },
    leaveType: "annual",
    year: 2026,
    entitled: 21,
    used: 10,
  },
  {
    id: "b6",
    person: { name: "داليا مصطفى", code: "EMP-1094" },
    leaveType: "annual",
    year: 2025,
    entitled: 21,
    used: 18,
  },
];
