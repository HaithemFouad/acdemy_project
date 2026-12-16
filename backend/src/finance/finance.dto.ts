import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from "class-validator";

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------
export class CreateSubscriptionDto {
  @IsString()
  @IsNotEmpty()
  studentName: string;

  @IsString()
  @IsNotEmpty()
  studentCode: string;

  @IsOptional()
  @IsString()
  studentGrade?: string;

  @IsString()
  @IsNotEmpty()
  parentName: string;

  @IsString()
  @IsNotEmpty()
  parentPhone: string;

  @IsOptional()
  @IsEnum(["ai", "math", "programming", "languages", "sciences", "design"])
  trackKey?: "ai" | "math" | "programming" | "languages" | "sciences" | "design";

  @IsString()
  @IsNotEmpty()
  trackTitle: string;

  @IsOptional()
  @IsString()
  trackGroupLabel?: string;

  @IsString()
  @IsNotEmpty()
  cycleStartDate: string;

  @IsString()
  @IsNotEmpty()
  deadlineDate: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  planFee?: number;

  @IsOptional()
  @IsEnum(["in-window", "24h", "expired", "new-paid", "renewed-paid"])
  statusKey?: "in-window" | "24h" | "expired" | "new-paid" | "renewed-paid";
}

export class UpdateSubscriptionStatusDto {
  @IsEnum(["in-window", "24h", "expired", "new-paid", "renewed-paid"])
  statusKey: "in-window" | "24h" | "expired" | "new-paid" | "renewed-paid";
}

// ---------------------------------------------------------------------------
// Payments & Proxy Payments
// ---------------------------------------------------------------------------
export class CreatePaymentDto {
  @IsOptional()
  @IsEnum(["standard", "proxy"])
  paymentCategory?: "standard" | "proxy";

  @IsString()
  @IsNotEmpty()
  studentName: string;

  @IsString()
  @IsNotEmpty()
  studentCode: string;

  @IsOptional()
  @IsString()
  studentGrade?: string;

  @IsString()
  @IsNotEmpty()
  parentName: string;

  @IsOptional()
  @IsString()
  parentPhone?: string;

  @IsOptional()
  @IsString()
  payerName?: string;

  @IsOptional()
  @IsString()
  payerPhone?: string;

  @IsOptional()
  @IsString()
  payerParentCode?: string;

  @IsOptional()
  @IsEmail()
  beneficiaryEmail?: string;

  @IsString()
  @IsNotEmpty()
  subscriptionCode: string;

  @IsOptional()
  @IsString()
  subscriptionTitle?: string;

  @IsNumber()
  @Min(0)
  requiredAmount: number;

  @IsNumber()
  @Min(0)
  paidAmount: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  paymentMethodTitle?: string;

  @IsOptional()
  @IsEnum(["bank"], { message: "طريقة الدفع المعتمدة هي التحويل البنكي فقط." })
  paymentMethodIcon?: "bank";

  @IsOptional()
  @IsString()
  bankReference?: string;

  @IsOptional()
  @IsString()
  senderNameOnSlip?: string;

  @IsOptional()
  @IsString()
  proofFileName?: string;
}

export class RejectPaymentDto {
  @IsString()
  @IsNotEmpty({ message: "سبب الرفض مطلوب." })
  reason: string;
}

export class BatchApprovePaymentsDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}

// ---------------------------------------------------------------------------
// Temporary Approvals
// ---------------------------------------------------------------------------
export class GrantTemporaryApprovalDto {
  @IsString()
  @IsNotEmpty()
  paymentId: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  durationHours?: number;

  @IsString()
  @IsNotEmpty({ message: "سبب الموافقة المؤقتة مطلوب." })
  reason: string;
}

export class ExtendTemporaryApprovalDto {
  @IsNumber()
  @Min(1)
  addedHours: number;

  @IsString()
  @IsNotEmpty({ message: "سبب التمديد مطلوب." })
  reason: string;
}

// ---------------------------------------------------------------------------
// Wallets
// ---------------------------------------------------------------------------
export class CreateWalletDto {
  @IsString()
  @IsNotEmpty()
  parentName: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsOptional()
  @IsString()
  parentCode?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  initialBalance?: number;
}

export class WalletAdjustmentDto {
  @IsEnum(["credit", "debit", "reversal"])
  type: "credit" | "debit" | "reversal";

  @IsNumber()
  @Min(1)
  amount: number;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsOptional()
  @IsString()
  referenceMeta?: string;
}

export class WalletStatusDto {
  @IsEnum(["active", "disabled"])
  status: "active" | "disabled";

  @IsOptional()
  @IsString()
  reason?: string;
}

// ---------------------------------------------------------------------------
// Refunds & Withdrawals
// ---------------------------------------------------------------------------
export class CreateRefundRequestDto {
  @IsString()
  @IsNotEmpty()
  guardianName: string;

  @IsString()
  @IsNotEmpty()
  guardianPhone: string;

  @IsOptional()
  @IsEmail()
  guardianEmail?: string;

  @IsOptional()
  @IsString()
  linkedWalletId?: string;

  @IsString()
  @IsNotEmpty()
  studentName: string;

  @IsString()
  @IsNotEmpty()
  studentCode: string;

  @IsOptional()
  @IsString()
  programTitle?: string;

  @IsOptional()
  @IsString()
  originalReceiptId?: string;

  @IsOptional()
  @IsString()
  originalPaymentMethod?: string;

  @IsNumber()
  @Min(1)
  originalPaidEgp: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  totalDurationDays?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  consumedDays?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  materialsValueEgp?: number;

  @IsOptional()
  @IsBoolean()
  isImmediateUnder30Exception?: boolean;
}

export class CalculateRefundDto {
  @IsNumber()
  @Min(0)
  consumedDays: number;

  @IsNumber()
  @Min(0)
  dailyRateEgp: number;

  @IsNumber()
  @Min(0)
  materialsValueEgp: number;
}

export class ExecuteRefundDto {
  @IsOptional()
  @IsString()
  bankSettlementRef?: string;
}

export class RejectRefundDto {
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class BatchExecuteRefundsDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}

export class CreateWithdrawalDto {
  @IsString()
  @IsNotEmpty()
  walletId: string;

  @IsNumber()
  @Min(1)
  requestedAmountEgp: number;

  @IsString()
  @IsNotEmpty()
  bankAccountHolderName: string;

  @IsString()
  @IsNotEmpty()
  ibanFull: string;
}

export class ExecuteWithdrawalDto {
  @IsOptional()
  @IsString()
  bankArnRef?: string;
}

export class RejectWithdrawalDto {
  @IsString()
  @IsNotEmpty()
  reason: string;
}

// ---------------------------------------------------------------------------
// Employee Loans & Treasury
// ---------------------------------------------------------------------------
export class UpdateTreasuryDto {
  @IsNumber()
  @Min(0)
  treasuryAvailableEgp: number;
}

export class FinanceLoanDecisionDto {
  @IsEnum(["approve", "reject"])
  decision: "approve" | "reject";

  @IsOptional()
  @IsString()
  note?: string;
}

// ---------------------------------------------------------------------------
// Teacher Salaries & Dues
// ---------------------------------------------------------------------------
export class UpsertTeacherDueDto {
  @IsString()
  @IsNotEmpty()
  periodKey: string;

  @IsString()
  @IsNotEmpty()
  teacherCode: string;

  @IsString()
  @IsNotEmpty()
  teacherName: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsNumber()
  @Min(0)
  sessionsCount: number;

  @IsNumber()
  @Min(0)
  baseDues: number;

  @IsOptional()
  @IsNumber()
  bonuses?: number;

  @IsOptional()
  @IsNumber()
  deductions?: number;

  @IsOptional()
  @IsNumber()
  loansDeducted?: number;

  @IsOptional()
  @IsString()
  loansNote?: string;

  @IsOptional()
  @IsNumber()
  leaveImpact?: number;

  @IsOptional()
  @IsEnum(["EGP", "SAR", "USD"])
  currency?: "EGP" | "SAR" | "USD";
}

export class BatchPrepareDuesDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}

export class MarkDuePaidDto {
  @IsOptional()
  @IsString()
  referenceCode?: string;

  @IsOptional()
  @IsString()
  paidDate?: string;
}

export class UpdateDueStatusDto {
  @IsEnum(["Pending", "Prepared", "Paid", "Failed", "On Hold"])
  disbursementStatus: "Pending" | "Prepared" | "Paid" | "Failed" | "On Hold";
}
