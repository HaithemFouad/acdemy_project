import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AllowedAudiences, AudienceGuard } from "../auth/audience.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequirePermissions, Roles, RolesGuard } from "../auth/roles.guard";
import {
  BatchApprovePaymentsDto,
  BatchExecuteRefundsDto,
  BatchPrepareDuesDto,
  CalculateRefundDto,
  CreatePaymentDto,
  CreateRefundRequestDto,
  CreateSubscriptionDto,
  CreateWalletDto,
  CreateWithdrawalDto,
  ExecuteRefundDto,
  ExecuteWithdrawalDto,
  ExtendTemporaryApprovalDto,
  FinanceLoanDecisionDto,
  GrantTemporaryApprovalDto,
  MarkDuePaidDto,
  RejectPaymentDto,
  RejectRefundDto,
  RejectWithdrawalDto,
  UpdateDueStatusDto,
  UpdateSubscriptionStatusDto,
  UpdateTreasuryDto,
  UpsertTeacherDueDto,
  WalletAdjustmentDto,
  WalletStatusDto,
} from "./finance.dto";
import { FinanceService, type FinanceActor } from "./finance.service";

interface AuthenticatedReq {
  user: FinanceActor;
}

@UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
@AllowedAudiences("web_admin")
@Roles("ceo", "accountant", "admin")
@Controller("finance")
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  // -------------------------------------------------------------------------
  // Dashboard & Audit
  // -------------------------------------------------------------------------
  @RequirePermissions("finance.dashboard.view")
  @Get("dashboard")
  getDashboardOverview() {
    return this.financeService.getDashboardOverview();
  }

  @RequirePermissions("finance.dashboard.view")
  @Get("audit-logs")
  getAuditLogs(@Query("limit") limit?: string) {
    const parsed = limit ? Number(limit) : 100;
    return this.financeService.getAuditLogs(
      Number.isFinite(parsed) && parsed > 0 ? parsed : 100,
    );
  }

  // -------------------------------------------------------------------------
  // Subscriptions & Renewals
  // -------------------------------------------------------------------------
  @RequirePermissions("finance.subscriptions.view")
  @Get("subscriptions")
  listSubscriptions(
    @Query("statusKey") statusKey?: string,
    @Query("trackKey") trackKey?: string,
    @Query("search") search?: string,
  ) {
    return this.financeService.listSubscriptions(statusKey, trackKey, search);
  }

  @RequirePermissions("finance.subscriptions.view")
  @Post("subscriptions")
  createSubscription(
    @Body() dto: CreateSubscriptionDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.createSubscription(dto, req.user);
  }

  @RequirePermissions("finance.subscriptions.view")
  @Patch("subscriptions/:id/status")
  updateSubscriptionStatus(
    @Param("id") id: string,
    @Body() dto: UpdateSubscriptionStatusDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.updateSubscriptionStatus(id, dto, req.user);
  }

  @RequirePermissions("finance.subscriptions.view")
  @Post("subscriptions/:id/reminder")
  sendSubscriptionReminder(
    @Param("id") id: string,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.sendSubscriptionReminder(id, req.user);
  }

  @RequirePermissions("finance.subscriptions.view")
  @Post("subscriptions/:id/transfer-cs")
  transferSubscriptionToCs(
    @Param("id") id: string,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.transferSubscriptionToCs(id, req.user);
  }

  // -------------------------------------------------------------------------
  // Payments, Proxy Payments & Temporary Approvals
  // -------------------------------------------------------------------------
  @RequirePermissions("finance.payments.view")
  @Get("payments")
  listPayments(
    @Query("category") category?: string,
    @Query("status") status?: string,
    @Query("search") search?: string,
  ) {
    return this.financeService.listPayments(category, status, search);
  }

  @RequirePermissions("finance.payments.view")
  @Post("payments")
  createPayment(@Body() dto: CreatePaymentDto, @Req() req: AuthenticatedReq) {
    return this.financeService.createPayment(dto, req.user);
  }

  @RequirePermissions("finance.payments.view")
  @Post("payments/:id/approve")
  approvePayment(@Param("id") id: string, @Req() req: AuthenticatedReq) {
    return this.financeService.approvePayment(id, req.user);
  }

  @RequirePermissions("finance.payments.view")
  @Post("payments/:id/reject")
  rejectPayment(
    @Param("id") id: string,
    @Body() dto: RejectPaymentDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.rejectPayment(id, dto, req.user);
  }

  @RequirePermissions("finance.payments.view")
  @Post("payments/batch-approve")
  batchApprovePayments(
    @Body() dto: BatchApprovePaymentsDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.batchApprovePayments(dto, req.user);
  }

  @RequirePermissions("finance.payments.view")
  @Get("temporary-approvals")
  listTemporaryApprovals() {
    return this.financeService.listTemporaryApprovals();
  }

  @RequirePermissions("finance.payments.view")
  @Post("temporary-approvals")
  grantTemporaryApproval(
    @Body() dto: GrantTemporaryApprovalDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.grantTemporaryApproval(dto, req.user);
  }

  @RequirePermissions("finance.payments.view")
  @Patch("temporary-approvals/:id/extend")
  extendTemporaryApproval(
    @Param("id") id: string,
    @Body() dto: ExtendTemporaryApprovalDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.extendTemporaryApproval(id, dto, req.user);
  }

  @RequirePermissions("finance.payments.view")
  @Post("temporary-approvals/:id/revoke")
  revokeTemporaryApproval(
    @Param("id") id: string,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.revokeTemporaryApproval(id, req.user);
  }

  // -------------------------------------------------------------------------
  // Wallets & Ledger
  // -------------------------------------------------------------------------
  @RequirePermissions("finance.wallets.view")
  @Get("wallets")
  listWallets(
    @Query("status") status?: string,
    @Query("search") search?: string,
  ) {
    return this.financeService.listWallets(status, search);
  }

  @RequirePermissions("finance.wallets.view")
  @Get("wallets/:id")
  getWalletDetail(@Param("id") id: string) {
    return this.financeService.getWalletDetail(id);
  }

  @RequirePermissions("finance.wallets.view")
  @Post("wallets")
  createWallet(@Body() dto: CreateWalletDto, @Req() req: AuthenticatedReq) {
    return this.financeService.createWallet(dto, req.user);
  }

  @RequirePermissions("finance.wallets.view")
  @Post("wallets/:id/adjust")
  adjustWalletBalance(
    @Param("id") id: string,
    @Body() dto: WalletAdjustmentDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.adjustWalletBalance(id, dto, req.user);
  }

  @RequirePermissions("finance.wallets.view")
  @Patch("wallets/:id/status")
  updateWalletStatus(
    @Param("id") id: string,
    @Body() dto: WalletStatusDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.updateWalletStatus(id, dto, req.user);
  }

  // -------------------------------------------------------------------------
  // Refunds & Wallet Withdrawals
  // -------------------------------------------------------------------------
  @RequirePermissions("finance.refunds.view")
  @Get("refunds")
  listRefunds(@Query("status") status?: string) {
    return this.financeService.listRefunds(status);
  }

  @RequirePermissions("finance.refunds.view")
  @Post("refunds")
  createRefundRequest(
    @Body() dto: CreateRefundRequestDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.createRefundRequest(dto, req.user);
  }

  @RequirePermissions("finance.refunds.view")
  @Patch("refunds/:id/calculate")
  calculateAndScheduleRefund(
    @Param("id") id: string,
    @Body() dto: CalculateRefundDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.calculateAndScheduleRefund(id, dto, req.user);
  }

  @RequirePermissions("finance.refunds.view")
  @Post("refunds/:id/execute")
  executeRefund(
    @Param("id") id: string,
    @Body() dto: ExecuteRefundDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.executeRefund(id, dto, req.user);
  }

  @RequirePermissions("finance.refunds.view")
  @Post("refunds/:id/reject")
  rejectRefund(
    @Param("id") id: string,
    @Body() dto: RejectRefundDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.rejectRefund(id, dto, req.user);
  }

  @RequirePermissions("finance.refunds.view")
  @Post("refunds/batch-execute")
  batchExecuteRefunds(
    @Body() dto: BatchExecuteRefundsDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.batchExecuteRefunds(dto, req.user);
  }

  @RequirePermissions("finance.refunds.view")
  @Get("withdrawals")
  listWithdrawals() {
    return this.financeService.listWithdrawals();
  }

  @RequirePermissions("finance.refunds.view")
  @Post("withdrawals")
  createWithdrawal(
    @Body() dto: CreateWithdrawalDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.createWithdrawal(dto, req.user);
  }

  @RequirePermissions("finance.refunds.view")
  @Post("withdrawals/:id/execute")
  executeWithdrawal(
    @Param("id") id: string,
    @Body() dto: ExecuteWithdrawalDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.executeWithdrawal(id, dto, req.user);
  }

  @RequirePermissions("finance.refunds.view")
  @Post("withdrawals/:id/reject")
  rejectWithdrawal(
    @Param("id") id: string,
    @Body() dto: RejectWithdrawalDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.rejectWithdrawal(id, dto, req.user);
  }

  // -------------------------------------------------------------------------
  // Employee Loans & Treasury
  // -------------------------------------------------------------------------
  @RequirePermissions("finance.employee_advances.view")
  @Get("employee-loans")
  listEmployeeLoans(@Query("status") status?: string) {
    return this.financeService.listEmployeeLoans(status);
  }

  @RequirePermissions("finance.employee_advances.view")
  @Patch("treasury")
  updateTreasury(@Body() dto: UpdateTreasuryDto, @Req() req: AuthenticatedReq) {
    return this.financeService.updateTreasury(dto, req.user);
  }

  @RequirePermissions("finance.employee_advances.view")
  @Post("employee-loans/:id/decision")
  decideEmployeeLoan(
    @Param("id") id: string,
    @Body() dto: FinanceLoanDecisionDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.decideEmployeeLoan(id, dto, req.user);
  }

  // -------------------------------------------------------------------------
  // Teacher Salaries & Dues
  // -------------------------------------------------------------------------
  @RequirePermissions("finance.payroll_dues.view")
  @Get("teacher-dues")
  listTeacherDues(@Query("periodKey") periodKey?: string) {
    return this.financeService.listTeacherDues(periodKey);
  }

  @RequirePermissions("finance.payroll_dues.view")
  @Post("teacher-dues")
  upsertTeacherDue(
    @Body() dto: UpsertTeacherDueDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.upsertTeacherDue(dto, req.user);
  }

  @RequirePermissions("finance.payroll_dues.view")
  @Post("teacher-dues/batch-prepare")
  batchPrepareDues(
    @Body() dto: BatchPrepareDuesDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.batchPrepareDues(dto, req.user);
  }

  @RequirePermissions("finance.payroll_dues.view")
  @Post("teacher-dues/:id/mark-paid")
  markDuePaid(
    @Param("id") id: string,
    @Body() dto: MarkDuePaidDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.markDuePaid(id, dto, req.user);
  }

  @RequirePermissions("finance.payroll_dues.view")
  @Patch("teacher-dues/:id/status")
  updateDueStatus(
    @Param("id") id: string,
    @Body() dto: UpdateDueStatusDto,
    @Req() req: AuthenticatedReq,
  ) {
    return this.financeService.updateDueStatus(id, dto, req.user);
  }
}
