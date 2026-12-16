import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { randomBytes } from "crypto";
import { Model, Types } from "mongoose";
import { AuditService } from "../audit/audit.service";
import {
  AdvanceRequest,
  AdvanceRequestDocument,
} from "../schemas/advance-request.schema";
import {
  FinancePayment,
  FinancePaymentDocument,
} from "../schemas/finance-payment.schema";
import {
  FinanceRefundRequest,
  FinanceRefundRequestDocument,
} from "../schemas/finance-refund-request.schema";
import {
  FinanceSubscription,
  FinanceSubscriptionDocument,
} from "../schemas/finance-subscription.schema";
import {
  FinanceTeacherDue,
  FinanceTeacherDueDocument,
} from "../schemas/finance-teacher-due.schema";
import {
  FinanceTemporaryApproval,
  FinanceTemporaryApprovalDocument,
} from "../schemas/finance-temporary-approval.schema";
import {
  FinanceTreasuryConfig,
  FinanceTreasuryConfigDocument,
} from "../schemas/finance-treasury-config.schema";
import {
  FinanceWallet,
  FinanceWalletDocument,
  FinanceWalletLedger,
  FinanceWalletLedgerDocument,
} from "../schemas/finance-wallet.schema";
import {
  FinanceWalletWithdrawal,
  FinanceWalletWithdrawalDocument,
} from "../schemas/finance-wallet-withdrawal.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type {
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

export interface FinanceActor {
  userId: string;
  fullName: string;
  roleId: string;
}

@Injectable()
export class FinanceService {
  constructor(
    @InjectModel(FinanceSubscription.name)
    private readonly subModel: Model<FinanceSubscriptionDocument>,
    @InjectModel(FinancePayment.name)
    private readonly paymentModel: Model<FinancePaymentDocument>,
    @InjectModel(FinanceTemporaryApproval.name)
    private readonly tempApprovalModel: Model<FinanceTemporaryApprovalDocument>,
    @InjectModel(FinanceWallet.name)
    private readonly walletModel: Model<FinanceWalletDocument>,
    @InjectModel(FinanceWalletLedger.name)
    private readonly walletLedgerModel: Model<FinanceWalletLedgerDocument>,
    @InjectModel(FinanceRefundRequest.name)
    private readonly refundModel: Model<FinanceRefundRequestDocument>,
    @InjectModel(FinanceWalletWithdrawal.name)
    private readonly withdrawalModel: Model<FinanceWalletWithdrawalDocument>,
    @InjectModel(FinanceTreasuryConfig.name)
    private readonly treasuryModel: Model<FinanceTreasuryConfigDocument>,
    @InjectModel(FinanceTeacherDue.name)
    private readonly teacherDueModel: Model<FinanceTeacherDueDocument>,
    @InjectModel(AdvanceRequest.name)
    private readonly advanceModel: Model<AdvanceRequestDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    private readonly auditService: AuditService,
  ) {}

  private genCode(prefix: string): string {
    const year = new Date().getFullYear();
    const rand = randomBytes(2).readUInt16BE(0) % 9000 + 1000;
    return `${prefix}-${year}-${rand}`;
  }

  private assertObjectId(id: string, label = "السجل"): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(`${label} غير موجود.`);
    }
  }

  private toPlain<T extends { _id: unknown }>(doc: T): Record<string, unknown> {
    return { ...doc, id: String(doc._id) };
  }

  private async ensureTreasury(): Promise<FinanceTreasuryConfigDocument> {
    const existing = await this.treasuryModel
      .findOne({ configKey: "default" })
      .exec();
    if (existing) return existing;
    return this.treasuryModel.create({
      configKey: "default",
      treasuryAvailableEgp: 312450,
      currency: "EGP",
      updatedBy: "System",
    });
  }

  // =========================================================================
  // 1. DASHBOARD OVERVIEW & AUDIT
  // =========================================================================
  async getDashboardOverview() {
    const [
      approvedPaymentsAgg,
      pendingPaymentsCount,
      activeTempApprovalsCount,
      pendingRefundsCount,
      pendingWithdrawalsCount,
      pendingLoansCount,
      walletsAgg,
      subscriptionsCount,
      recentPayments,
      recentAudit,
      treasury,
    ] = await Promise.all([
      this.paymentModel.aggregate<{ total: number; count: number }>([
        { $match: { status: "approved" } },
        {
          $group: {
            _id: null,
            total: { $sum: "$paidAmount" },
            count: { $sum: 1 },
          },
        },
      ]),
      this.paymentModel.countDocuments({ status: "pending" }),
      this.tempApprovalModel.countDocuments({
        status: { $in: ["active", "expiring_soon"] },
      }),
      this.refundModel.countDocuments({
        status: { $in: ["Requested", "Calculated", "Scheduled"] },
      }),
      this.withdrawalModel.countDocuments({
        verificationStatus: { $in: ["verified", "scheduled"] },
      }),
      this.advanceModel.countDocuments({ status: "accounting" }),
      this.walletModel.aggregate<{ totalBalance: number; count: number }>([
        { $match: { status: "active" } },
        {
          $group: {
            _id: null,
            totalBalance: { $sum: "$balance" },
            count: { $sum: 1 },
          },
        },
      ]),
      this.subModel.countDocuments(),
      this.paymentModel.find().sort({ createdAt: -1 }).limit(15).lean(),
      this.auditService.listRecent("finance", undefined, 25),
      this.ensureTreasury(),
    ]);

    return {
      kpis: {
        totalCollectionsEgp: approvedPaymentsAgg[0]?.total ?? 0,
        approvedPaymentsCount: approvedPaymentsAgg[0]?.count ?? 0,
        pendingPaymentsCount,
        activeTempApprovalsCount,
        pendingRefundsCount,
        pendingWithdrawalsCount,
        pendingLoansCount,
        activeWalletsCount: walletsAgg[0]?.count ?? 0,
        totalWalletsBalanceEgp: walletsAgg[0]?.totalBalance ?? 0,
        subscriptionsCount,
        treasuryAvailableEgp: treasury.treasuryAvailableEgp,
      },
      recentPayments: recentPayments.map((p) => ({
        id: String(p._id),
        code: p.code,
        paymentCategory: p.paymentCategory,
        studentName: p.studentName,
        parentName: p.parentName,
        amount: p.paidAmount,
        currency: p.currency,
        method: p.paymentMethodTitle,
        bankReference: p.bankReference,
        status: p.status,
        createdAt: (p as unknown as { createdAt?: Date }).createdAt,
      })),
      recentAudit,
    };
  }

  async getAuditLogs(limit = 100) {
    return {
      items: await this.auditService.listRecent("finance", undefined, limit),
    };
  }

  // =========================================================================
  // 2. SUBSCRIPTIONS & RENEWALS
  // =========================================================================
  async listSubscriptions(statusKey?: string, trackKey?: string, search?: string) {
    const filter: Record<string, unknown> = {};
    if (statusKey) filter.statusKey = statusKey;
    if (trackKey) filter.trackKey = trackKey;
    if (search?.trim()) {
      const rx = new RegExp(search.trim(), "i");
      filter.$or = [
        { subscriptionCode: rx },
        { studentName: rx },
        { studentCode: rx },
        { parentName: rx },
      ];
    }
    const items = await this.subModel.find(filter).sort({ createdAt: -1 }).lean();
    return {
      items: items.map((s) => this.toPlain(s)),
    };
  }

  async createSubscription(dto: CreateSubscriptionDto, actor: FinanceActor) {
    const doc = await this.subModel.create({
      subscriptionCode: this.genCode("SUB"),
      planTypeLabel: "اشتراك شهري",
      studentName: dto.studentName.trim(),
      studentCode: dto.studentCode.trim(),
      studentGrade: dto.studentGrade?.trim() ?? "",
      parentName: dto.parentName.trim(),
      parentPhone: dto.parentPhone.trim(),
      trackKey: dto.trackKey ?? "ai",
      trackTitle: dto.trackTitle.trim(),
      trackGroupLabel: dto.trackGroupLabel?.trim() ?? "",
      cycleStartDate: dto.cycleStartDate.trim(),
      deadlineDate: dto.deadlineDate.trim(),
      statusKey: dto.statusKey ?? "in-window",
      planFee: dto.planFee ?? 0,
      currency: "EGP",
    });

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "subscription_create",
      relatedEntityId: String(doc._id),
      updatedValue: {
        subscriptionCode: doc.subscriptionCode,
        studentCode: doc.studentCode,
        planFee: doc.planFee,
      },
    });

    return { subscription: { ...doc.toObject(), id: String(doc._id) } };
  }

  async updateSubscriptionStatus(
    id: string,
    dto: UpdateSubscriptionStatusDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "الاشتراك");
    const sub = await this.subModel.findById(id).exec();
    if (!sub) throw new NotFoundException("الاشتراك غير موجود.");

    const previousStatus = sub.statusKey;
    sub.statusKey = dto.statusKey;
    await sub.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "subscription_status_update",
      relatedEntityId: String(sub._id),
      previousValue: { statusKey: previousStatus },
      updatedValue: { statusKey: sub.statusKey },
    });

    return { subscription: { ...sub.toObject(), id: String(sub._id) } };
  }

  async sendSubscriptionReminder(id: string, actor: FinanceActor) {
    this.assertObjectId(id, "الاشتراك");
    const updated = await this.subModel
      .findByIdAndUpdate(
        id,
        {
          $inc: { reminderCount: 1 },
          $set: { lastReminderAt: new Date() },
        },
        { new: true },
      )
      .lean();
    if (!updated) throw new NotFoundException("الاشتراك غير موجود.");

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "subscription_reminder",
      relatedEntityId: id,
      updatedValue: {
        subscriptionCode: updated.subscriptionCode,
        reminderCount: updated.reminderCount,
      },
    });

    return { subscription: this.toPlain(updated) };
  }

  async transferSubscriptionToCs(id: string, actor: FinanceActor) {
    this.assertObjectId(id, "الاشتراك");
    const sub = await this.subModel.findById(id).exec();
    if (!sub) throw new NotFoundException("الاشتراك غير موجود.");

    sub.sentToCs = true;
    sub.sentToCsAt = new Date();
    await sub.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "subscription_transfer_to_cs",
      relatedEntityId: String(sub._id),
      updatedValue: { subscriptionCode: sub.subscriptionCode, sentToCs: true },
    });

    return { subscription: { ...sub.toObject(), id: String(sub._id) } };
  }

  // =========================================================================
  // 3. PAYMENTS, PROXY PAYMENTS & TEMPORARY APPROVALS
  // =========================================================================
  async listPayments(category?: string, status?: string, search?: string) {
    const filter: Record<string, unknown> = {};
    if (category) filter.paymentCategory = category;
    if (status) filter.status = status;
    if (search?.trim()) {
      const rx = new RegExp(search.trim(), "i");
      filter.$or = [
        { code: rx },
        { studentName: rx },
        { studentCode: rx },
        { parentName: rx },
        { payerName: rx },
        { bankReference: rx },
      ];
    }
    const items = await this.paymentModel
      .find(filter)
      .sort({ createdAt: -1 })
      .lean();
    return { items: items.map((p) => this.toPlain(p)) };
  }

  async createPayment(dto: CreatePaymentDto, actor: FinanceActor) {
    const category = dto.paymentCategory ?? "standard";
    const prefix = category === "proxy" ? "PRX" : "PAY";
    const overpayment = Math.max(0, dto.paidAmount - dto.requiredAmount);

    const doc = await this.paymentModel.create({
      code: this.genCode(prefix),
      paymentCategory: category,
      studentName: dto.studentName.trim(),
      studentCode: dto.studentCode.trim(),
      studentGrade: dto.studentGrade?.trim() ?? "",
      parentName: dto.parentName.trim(),
      parentPhone: dto.parentPhone?.trim() ?? "",
      payerName: dto.payerName?.trim() ?? "",
      payerPhone: dto.payerPhone?.trim() ?? "",
      payerParentCode: dto.payerParentCode?.trim() ?? "",
      beneficiaryEmail: dto.beneficiaryEmail?.trim() ?? "",
      subscriptionCode: dto.subscriptionCode.trim(),
      subscriptionTitle: dto.subscriptionTitle?.trim() ?? "",
      requiredAmount: dto.requiredAmount,
      paidAmount: dto.paidAmount,
      overpaymentAmount: overpayment,
      currency: dto.currency?.trim() || "EGP",
      paymentMethodTitle: dto.paymentMethodTitle?.trim() || "تحويل بنكي",
      paymentMethodIcon: "bank",
      bankReference: dto.bankReference?.trim() ?? "",
      senderNameOnSlip: dto.senderNameOnSlip?.trim() ?? "",
      proofFileName: dto.proofFileName?.trim() ?? "",
      status: "pending",
      reviewerName: "بانتظار تأكيد الإدارة المحاسبية",
    });

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "payment_create",
      relatedEntityId: String(doc._id),
      updatedValue: {
        code: doc.code,
        category,
        paidAmount: doc.paidAmount,
      },
    });

    return { payment: { ...doc.toObject(), id: String(doc._id) } };
  }

  async approvePayment(id: string, actor: FinanceActor) {
    this.assertObjectId(id, "الدفعة");
    const payment = await this.paymentModel
      .findOneAndUpdate(
        { _id: id, status: "pending" },
        {
          $set: {
            status: "approved",
            reviewerId: actor.userId,
            reviewerName: actor.fullName,
            reviewedAt: new Date(),
          },
        },
        { new: true },
      )
      .exec();

    if (!payment) {
      const existing = await this.paymentModel.findById(id).lean();
      if (!existing) throw new NotFoundException("الدفعة غير موجودة.");
      throw new ConflictException("تمت معالجة هذه الدفعة مسبقًا.");
    }

    // If proxy overpayment > 0, credit payer's wallet if found
    let walletCreditedAmount = 0;
    if (
      payment.paymentCategory === "proxy" &&
      payment.overpaymentAmount > 0 &&
      !payment.walletCredited
    ) {
      const walletQuery = payment.payerParentCode
        ? { parentCode: payment.payerParentCode }
        : payment.payerPhone
          ? { phone: payment.payerPhone }
          : null;

      if (walletQuery) {
        const wallet = await this.walletModel
          .findOneAndUpdate(
            { ...walletQuery, status: "active" },
            {
              $inc: {
                balance: payment.overpaymentAmount,
                totalCredit: payment.overpaymentAmount,
              },
              $set: {
                lastTxTitle: `فائض دفع بالنيابة (+${payment.overpaymentAmount} ${payment.currency})`,
                lastTxDate: new Date().toISOString().slice(0, 10),
              },
            },
            { new: true },
          )
          .exec();

        if (wallet) {
          walletCreditedAmount = payment.overpaymentAmount;
          payment.walletCredited = true;
          await payment.save();
          await this.walletLedgerModel.create({
            walletId: wallet.walletId,
            type: "credit",
            amount: payment.overpaymentAmount,
            balanceAfter: wallet.balance,
            badgeText: "Overpayment",
            description: `إضافة المبلغ الزائد من دفعة بالنيابة (${payment.code}) لصالح ${payment.studentName}`,
            referenceMeta: `دفعة: ${payment.code}`,
            actorName: actor.fullName,
          });
        }
      }
    }

    // Mark related subscription as paid if found
    await this.subModel.updateOne(
      { subscriptionCode: payment.subscriptionCode },
      { $set: { statusKey: "renewed-paid" } },
    );

    // Convert active temporary approval if any
    await this.tempApprovalModel.updateMany(
      {
        paymentId: String(payment._id),
        status: { $in: ["active", "expiring_soon"] },
      },
      { $set: { status: "converted" } },
    );

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "payment_approve",
      relatedEntityId: String(payment._id),
      updatedValue: {
        code: payment.code,
        paidAmount: payment.paidAmount,
        walletCreditedAmount,
      },
    });

    return {
      payment: { ...payment.toObject(), id: String(payment._id) },
      walletCreditedAmount,
    };
  }

  async rejectPayment(
    id: string,
    dto: RejectPaymentDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "الدفعة");
    const payment = await this.paymentModel
      .findOneAndUpdate(
        { _id: id, status: "pending" },
        {
          $set: {
            status: "rejected",
            reviewerId: actor.userId,
            reviewerName: actor.fullName,
            reviewedAt: new Date(),
            rejectionReasonNote: dto.reason.trim(),
          },
        },
        { new: true },
      )
      .lean();

    if (!payment) {
      const existing = await this.paymentModel.findById(id).lean();
      if (!existing) throw new NotFoundException("الدفعة غير موجودة.");
      throw new ConflictException("تمت معالجة هذه الدفعة مسبقًا.");
    }

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "payment_reject",
      relatedEntityId: id,
      updatedValue: { code: payment.code, reason: dto.reason.trim() },
    });

    return { payment: this.toPlain(payment) };
  }

  async batchApprovePayments(
    dto: BatchApprovePaymentsDto,
    actor: FinanceActor,
  ) {
    const results = [];
    for (const id of dto.ids) {
      try {
        const res = await this.approvePayment(id, actor);
        results.push({ id, ok: true, code: res.payment.code });
      } catch (err) {
        results.push({
          id,
          ok: false,
          error: err instanceof Error ? err.message : "فشل الاعتماد",
        });
      }
    }
    return { results };
  }

  // --- Temporary Approvals ---
  async listTemporaryApprovals() {
    const items = await this.tempApprovalModel
      .find()
      .sort({ createdAt: -1 })
      .lean();
    return { items: items.map((t) => this.toPlain(t)) };
  }

  async grantTemporaryApproval(
    dto: GrantTemporaryApprovalDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(dto.paymentId, "الدفعة");
    const payment = await this.paymentModel.findById(dto.paymentId).lean();
    if (!payment) throw new NotFoundException("الدفعة غير موجودة.");

    const hours = dto.durationHours ?? 48;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + hours * 3600_000);

    const doc = await this.tempApprovalModel.create({
      code: this.genCode("TMP"),
      paymentId: String(payment._id),
      paymentCode: payment.code,
      studentName: payment.studentName,
      studentCode: payment.studentCode,
      parentName: payment.parentName,
      parentPhone: payment.parentPhone,
      subscriptionCode: payment.subscriptionCode,
      subscriptionTitle: payment.subscriptionTitle,
      requiredAmount: payment.requiredAmount,
      paidAmount: payment.paidAmount,
      currency: payment.currency,
      baseDurationHours: 48,
      totalGrantedHours: hours,
      extensionsCount: 0,
      grantedAt: now,
      expiresAt,
      status: "active",
      grantedBy: actor.fullName,
      grantReason: dto.reason.trim(),
      history: [
        {
          actionType: "grant",
          actionTitle: `منح موافقة مؤقتة (${hours} ساعة)`,
          durationAddedHours: hours,
          timestamp: now.toISOString(),
          accountantName: actor.fullName,
          reason: dto.reason.trim(),
          newExpiresAt: expiresAt.toISOString(),
        },
      ],
    });

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "temp_approval_grant",
      relatedEntityId: String(doc._id),
      updatedValue: {
        code: doc.code,
        paymentCode: doc.paymentCode,
        hours,
      },
    });

    return { temporaryApproval: { ...doc.toObject(), id: String(doc._id) } };
  }

  async extendTemporaryApproval(
    id: string,
    dto: ExtendTemporaryApprovalDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "الموافقة المؤقتة");
    const approval = await this.tempApprovalModel.findById(id).exec();
    if (!approval) throw new NotFoundException("الموافقة المؤقتة غير موجودة.");
    if (approval.status === "revoked" || approval.status === "converted") {
      throw new BadRequestException("لا يمكن تمديد موافقة ملغاة أو معتمدة نهائيًا.");
    }

    const baseTime = Math.max(approval.expiresAt.getTime(), Date.now());
    const newExpiresAt = new Date(baseTime + dto.addedHours * 3600_000);

    approval.expiresAt = newExpiresAt;
    approval.totalGrantedHours += dto.addedHours;
    approval.extensionsCount += 1;
    approval.status = "active";
    approval.latestExtensionReason = dto.reason.trim();
    approval.history.push({
      actionType: "extend",
      actionTitle: `تمديد (+${dto.addedHours} ساعة)`,
      durationAddedHours: dto.addedHours,
      timestamp: new Date().toISOString(),
      accountantName: actor.fullName,
      reason: dto.reason.trim(),
      newExpiresAt: newExpiresAt.toISOString(),
    });
    await approval.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "temp_approval_extend",
      relatedEntityId: String(approval._id),
      updatedValue: {
        code: approval.code,
        addedHours: dto.addedHours,
        newExpiresAt: newExpiresAt.toISOString(),
      },
    });

    return {
      temporaryApproval: { ...approval.toObject(), id: String(approval._id) },
    };
  }

  async revokeTemporaryApproval(id: string, actor: FinanceActor) {
    this.assertObjectId(id, "الموافقة المؤقتة");
    const approval = await this.tempApprovalModel.findById(id).exec();
    if (!approval) throw new NotFoundException("الموافقة المؤقتة غير موجودة.");

    approval.status = "revoked";
    approval.history.push({
      actionType: "revoke",
      actionTitle: "إلغاء الموافقة المؤقتة",
      durationAddedHours: 0,
      timestamp: new Date().toISOString(),
      accountantName: actor.fullName,
      reason: "إلغاء يدوي من المحاسب",
      newExpiresAt: new Date().toISOString(),
    });
    await approval.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "temp_approval_revoke",
      relatedEntityId: String(approval._id),
      updatedValue: { code: approval.code },
    });

    return {
      temporaryApproval: { ...approval.toObject(), id: String(approval._id) },
    };
  }

  // =========================================================================
  // 4. WALLETS & LEDGER
  // =========================================================================
  async listWallets(status?: string, search?: string) {
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (search?.trim()) {
      const rx = new RegExp(search.trim(), "i");
      filter.$or = [
        { walletId: rx },
        { parentName: rx },
        { phone: rx },
        { parentCode: rx },
      ];
    }
    const items = await this.walletModel
      .find(filter)
      .sort({ createdAt: -1 })
      .lean();
    return { items: items.map((w) => this.toPlain(w)) };
  }

  async getWalletDetail(id: string) {
    this.assertObjectId(id, "المحفظة");
    const wallet = await this.walletModel.findById(id).lean();
    if (!wallet) throw new NotFoundException("المحفظة غير موجودة.");
    const ledger = await this.walletLedgerModel
      .find({ walletId: wallet.walletId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return {
      wallet: this.toPlain(wallet),
      ledger: ledger.map((l) => this.toPlain(l)),
    };
  }

  async createWallet(dto: CreateWalletDto, actor: FinanceActor) {
    const initial = dto.initialBalance ?? 0;
    const walletId = this.genCode("WAL");
    const doc = await this.walletModel.create({
      walletId,
      parentName: dto.parentName.trim(),
      phone: dto.phone.trim(),
      parentCode: dto.parentCode?.trim() ?? "",
      balance: initial,
      totalCredit: initial,
      totalDebit: 0,
      status: "active",
      lastTxTitle: initial > 0 ? `رصيد افتتاحي (+${initial} EGP)` : "إنشاء محفظة",
      lastTxDate: new Date().toISOString().slice(0, 10),
    });

    if (initial > 0) {
      await this.walletLedgerModel.create({
        walletId,
        type: "credit",
        amount: initial,
        balanceAfter: initial,
        badgeText: "Opening Balance",
        description: "رصيد افتتاحي عند إنشاء المحفظة",
        actorName: actor.fullName,
      });
    }

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "wallet_create",
      relatedEntityId: String(doc._id),
      updatedValue: { walletId, parentName: doc.parentName, balance: initial },
    });

    return { wallet: { ...doc.toObject(), id: String(doc._id) } };
  }

  async adjustWalletBalance(
    id: string,
    dto: WalletAdjustmentDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "المحفظة");
    const isDebit = dto.type === "debit";

    const filter: Record<string, unknown> = { _id: id, status: "active" };
    if (isDebit) {
      filter.balance = { $gte: dto.amount };
    }

    const updated = await this.walletModel
      .findOneAndUpdate(
        filter,
        {
          $inc: {
            balance: isDebit ? -dto.amount : dto.amount,
            ...(isDebit
              ? { totalDebit: dto.amount }
              : { totalCredit: dto.amount }),
          },
          $set: {
            lastTxTitle: `${dto.description.trim()} (${isDebit ? "-" : "+"}${dto.amount} EGP)`,
            lastTxDate: new Date().toISOString().slice(0, 10),
          },
        },
        { new: true },
      )
      .exec();

    if (!updated) {
      const existing = await this.walletModel.findById(id).lean();
      if (!existing) throw new NotFoundException("المحفظة غير موجودة.");
      if (existing.status !== "active") {
        throw new BadRequestException("المحفظة معطلة حاليًا ولا تقبل عمليات.");
      }
      throw new BadRequestException("رصيد المحفظة غير كافٍ لإجراء الخصم.");
    }

    const ledgerEntry = await this.walletLedgerModel.create({
      walletId: updated.walletId,
      type: dto.type,
      amount: dto.amount,
      balanceAfter: updated.balance,
      badgeText:
        dto.type === "credit"
          ? "Manual Credit"
          : dto.type === "debit"
            ? "Manual Debit"
            : "Reversal",
      description: dto.description.trim(),
      referenceMeta: dto.referenceMeta?.trim() ?? "",
      actorName: actor.fullName,
    });

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: `wallet_${dto.type}`,
      relatedEntityId: String(updated._id),
      updatedValue: {
        walletId: updated.walletId,
        amount: dto.amount,
        balanceAfter: updated.balance,
      },
    });

    return {
      wallet: { ...updated.toObject(), id: String(updated._id) },
      ledgerEntry: { ...ledgerEntry.toObject(), id: String(ledgerEntry._id) },
    };
  }

  async updateWalletStatus(
    id: string,
    dto: WalletStatusDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "المحفظة");
    const updated = await this.walletModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            status: dto.status,
            disabledReason:
              dto.status === "disabled" ? (dto.reason?.trim() ?? "") : "",
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) throw new NotFoundException("المحفظة غير موجودة.");

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: `wallet_status_${dto.status}`,
      relatedEntityId: id,
      updatedValue: {
        walletId: updated.walletId,
        status: updated.status,
        reason: dto.reason?.trim() ?? "",
      },
    });

    return { wallet: this.toPlain(updated) };
  }

  // =========================================================================
  // 5. REFUNDS & WALLET WITHDRAWALS
  // =========================================================================
  async listRefunds(status?: string) {
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    const items = await this.refundModel
      .find(filter)
      .sort({ createdAt: -1 })
      .lean();
    return { items: items.map((r) => this.toPlain(r)) };
  }

  async createRefundRequest(dto: CreateRefundRequestDto, actor: FinanceActor) {
    const totalDays = dto.totalDurationDays ?? 30;
    const consumedDays = dto.consumedDays ?? 0;
    const materials = dto.materialsValueEgp ?? 0;
    const dailyRate =
      Math.round((dto.originalPaidEgp / totalDays) * 100) / 100;
    const consumption =
      Math.round((consumedDays * dailyRate + materials) * 100) / 100;
    const refundAmount = Math.max(
      0,
      Math.round((dto.originalPaidEgp - consumption) * 100) / 100,
    );

    const doc = await this.refundModel.create({
      requestNumber: this.genCode("REF"),
      guardianName: dto.guardianName.trim(),
      guardianPhone: dto.guardianPhone.trim(),
      guardianEmail: dto.guardianEmail?.trim() ?? "",
      linkedWalletId: dto.linkedWalletId?.trim() ?? "",
      studentName: dto.studentName.trim(),
      studentCode: dto.studentCode.trim(),
      programTitle: dto.programTitle?.trim() ?? "",
      originalReceiptId: dto.originalReceiptId?.trim() ?? "",
      originalPaymentMethod: dto.originalPaymentMethod?.trim() ?? "",
      originalPaidEgp: dto.originalPaidEgp,
      totalDurationDays: totalDays,
      dailyRateEgp: dailyRate,
      consumedDays,
      materialsValueEgp: materials,
      consumptionEgp: consumedDays > 0 || materials > 0 ? consumption : null,
      refundAmountEgp: dto.isImmediateUnder30Exception
        ? dto.originalPaidEgp
        : refundAmount,
      status: dto.isImmediateUnder30Exception ? "Scheduled" : "Calculated",
      isImmediateUnder30Exception: Boolean(dto.isImmediateUnder30Exception),
    });

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "refund_create",
      relatedEntityId: String(doc._id),
      updatedValue: {
        requestNumber: doc.requestNumber,
        refundAmountEgp: doc.refundAmountEgp,
      },
    });

    return { refund: { ...doc.toObject(), id: String(doc._id) } };
  }

  async calculateAndScheduleRefund(
    id: string,
    dto: CalculateRefundDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "طلب الاسترداد");
    const refund = await this.refundModel.findById(id).exec();
    if (!refund) throw new NotFoundException("طلب الاسترداد غير موجود.");
    if (refund.status === "Executed" || refund.status === "Rejected") {
      throw new BadRequestException("لا يمكن إعادة احتساب طلب منتهٍ.");
    }

    const consumption =
      Math.round(
        (dto.consumedDays * dto.dailyRateEgp + dto.materialsValueEgp) * 100,
      ) / 100;
    const netRefund = Math.max(
      0,
      Math.round((refund.originalPaidEgp - consumption) * 100) / 100,
    );

    refund.consumedDays = dto.consumedDays;
    refund.dailyRateEgp = dto.dailyRateEgp;
    refund.materialsValueEgp = dto.materialsValueEgp;
    refund.consumptionEgp = consumption;
    refund.refundAmountEgp = netRefund;
    refund.status = "Scheduled";
    refund.accountantName = actor.fullName;
    await refund.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "refund_calculate_schedule",
      relatedEntityId: String(refund._id),
      updatedValue: {
        requestNumber: refund.requestNumber,
        consumptionEgp: consumption,
        refundAmountEgp: netRefund,
        status: "Scheduled",
      },
    });

    return { refund: { ...refund.toObject(), id: String(refund._id) } };
  }

  async executeRefund(
    id: string,
    dto: ExecuteRefundDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "طلب الاسترداد");
    const arnRef =
      dto.bankSettlementRef?.trim() ||
      `ARN-${randomBytes(3).toString("hex").toUpperCase()}`;

    const updated = await this.refundModel
      .findOneAndUpdate(
        {
          _id: id,
          status: { $in: ["Requested", "Calculated", "Scheduled"] },
        },
        {
          $set: {
            status: "Executed",
            bankSettlementRef: arnRef,
            executedAt: new Date(),
            accountantName: actor.fullName,
          },
        },
        { new: true },
      )
      .lean();

    if (!updated) {
      const existing = await this.refundModel.findById(id).lean();
      if (!existing) throw new NotFoundException("طلب الاسترداد غير موجود.");
      throw new ConflictException("تم تنفيذ أو رفض هذا الطلب مسبقًا.");
    }

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "refund_execute",
      relatedEntityId: id,
      updatedValue: {
        requestNumber: updated.requestNumber,
        refundAmountEgp: updated.refundAmountEgp,
        bankSettlementRef: arnRef,
      },
    });

    return { refund: this.toPlain(updated) };
  }

  async rejectRefund(id: string, dto: RejectRefundDto, actor: FinanceActor) {
    this.assertObjectId(id, "طلب الاسترداد");
    const updated = await this.refundModel
      .findOneAndUpdate(
        {
          _id: id,
          status: { $in: ["Requested", "Calculated", "Scheduled"] },
        },
        {
          $set: {
            status: "Rejected",
            rejectionReason: dto.reason.trim(),
            accountantName: actor.fullName,
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) throw new NotFoundException("طلب الاسترداد غير موجود أو منتهٍ.");

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "refund_reject",
      relatedEntityId: id,
      updatedValue: {
        requestNumber: updated.requestNumber,
        reason: dto.reason.trim(),
      },
    });

    return { refund: this.toPlain(updated) };
  }

  async batchExecuteRefunds(dto: BatchExecuteRefundsDto, actor: FinanceActor) {
    const results = [];
    for (const id of dto.ids) {
      try {
        const res = await this.executeRefund(id, {}, actor);
        results.push({ id, ok: true, requestNumber: res.refund.requestNumber });
      } catch (err) {
        results.push({
          id,
          ok: false,
          error: err instanceof Error ? err.message : "فشل التنفيذ",
        });
      }
    }
    return { results };
  }

  // --- Wallet Withdrawals ---
  async listWithdrawals() {
    const items = await this.withdrawalModel
      .find()
      .sort({ createdAt: -1 })
      .lean();
    return { items: items.map((w) => this.toPlain(w)) };
  }

  async createWithdrawal(dto: CreateWithdrawalDto, actor: FinanceActor) {
    const wallet = await this.walletModel
      .findOne({ walletId: dto.walletId.trim() })
      .lean();
    if (!wallet) throw new NotFoundException("المحفظة غير موجودة.");
    if (wallet.status !== "active") {
      throw new BadRequestException("المحفظة معطلة.");
    }
    if (dto.requestedAmountEgp > wallet.balance) {
      throw new BadRequestException("المبلغ المطلوب يتجاوز رصيد المحفظة المتاح.");
    }

    const ibanClean = dto.ibanFull.replace(/\s+/g, "").toUpperCase();
    const ibanMasked =
      ibanClean.length > 8
        ? `${ibanClean.slice(0, 4)}****${ibanClean.slice(-4)}`
        : ibanClean;

    const doc = await this.withdrawalModel.create({
      withdrawalNumber: this.genCode("WTH"),
      walletId: wallet.walletId,
      guardianName: wallet.parentName,
      phone: wallet.phone,
      availableBalanceEgp: wallet.balance,
      requestedAmountEgp: dto.requestedAmountEgp,
      bankAccountHolderName: dto.bankAccountHolderName.trim(),
      isHolderMatched: true,
      ibanMasked,
      ibanFull: ibanClean,
      verificationStatus: "verified",
    });

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "withdrawal_create",
      relatedEntityId: String(doc._id),
      updatedValue: {
        withdrawalNumber: doc.withdrawalNumber,
        walletId: wallet.walletId,
        requestedAmountEgp: doc.requestedAmountEgp,
      },
    });

    return { withdrawal: { ...doc.toObject(), id: String(doc._id) } };
  }

  async executeWithdrawal(
    id: string,
    dto: ExecuteWithdrawalDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "طلب السحب");
    const withdrawal = await this.withdrawalModel
      .findOne({
        _id: id,
        verificationStatus: { $in: ["verified", "scheduled"] },
      })
      .exec();
    if (!withdrawal) {
      throw new NotFoundException("طلب السحب غير موجود أو تمت معالجته.");
    }

    // Atomically deduct from wallet
    const wallet = await this.walletModel
      .findOneAndUpdate(
        {
          walletId: withdrawal.walletId,
          status: "active",
          balance: { $gte: withdrawal.requestedAmountEgp },
        },
        {
          $inc: {
            balance: -withdrawal.requestedAmountEgp,
            totalDebit: withdrawal.requestedAmountEgp,
          },
          $set: {
            lastTxTitle: `سحب بنكي (-${withdrawal.requestedAmountEgp} EGP)`,
            lastTxDate: new Date().toISOString().slice(0, 10),
          },
        },
        { new: true },
      )
      .exec();

    if (!wallet) {
      throw new BadRequestException(
        "رصيد المحفظة غير كافٍ أو المحفظة غير نشطة لإتمام السحب.",
      );
    }

    const arn =
      dto.bankArnRef?.trim() ||
      `ARN-${randomBytes(3).toString("hex").toUpperCase()}`;

    withdrawal.verificationStatus = "executed";
    withdrawal.bankArnRef = arn;
    withdrawal.executedAt = new Date();
    withdrawal.accountantName = actor.fullName;
    await withdrawal.save();

    await this.walletLedgerModel.create({
      walletId: wallet.walletId,
      type: "withdrawal",
      amount: withdrawal.requestedAmountEgp,
      balanceAfter: wallet.balance,
      badgeText: "Withdrawal",
      description: `سحب رصيد محفظة إلى الحساب البنكي (${withdrawal.ibanMasked})`,
      referenceMeta: `سحب: ${withdrawal.withdrawalNumber} • ARN: ${arn}`,
      actorName: actor.fullName,
    });

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "withdrawal_execute",
      relatedEntityId: String(withdrawal._id),
      updatedValue: {
        withdrawalNumber: withdrawal.withdrawalNumber,
        amount: withdrawal.requestedAmountEgp,
        arn,
      },
    });

    return {
      withdrawal: { ...withdrawal.toObject(), id: String(withdrawal._id) },
    };
  }

  async rejectWithdrawal(
    id: string,
    dto: RejectWithdrawalDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "طلب السحب");
    const updated = await this.withdrawalModel
      .findOneAndUpdate(
        {
          _id: id,
          verificationStatus: { $in: ["verified", "scheduled"] },
        },
        {
          $set: {
            verificationStatus: "rejected_corporate_iban",
            rejectionReason: dto.reason.trim(),
            accountantName: actor.fullName,
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) {
      throw new NotFoundException("طلب السحب غير موجود أو تمت معالجته.");
    }

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "withdrawal_reject",
      relatedEntityId: id,
      updatedValue: {
        withdrawalNumber: updated.withdrawalNumber,
        reason: dto.reason.trim(),
      },
    });

    return { withdrawal: this.toPlain(updated) };
  }

  // =========================================================================
  // 6. EMPLOYEE LOANS & TREASURY LIQUIDITY (Integrated with HR AdvanceRequest)
  // =========================================================================
  async listEmployeeLoans(status?: string) {
    const treasury = await this.ensureTreasury();
    const filter: Record<string, unknown> = {};
    if (status) {
      filter.status = status;
    } else {
      filter.status = { $in: ["accounting", "approved", "rejected", "received"] };
    }

    const loans = await this.advanceModel
      .find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return {
      treasuryAvailableEgp: treasury.treasuryAvailableEgp,
      currency: treasury.currency,
      items: loans.map((l) => ({
        id: String(l._id),
        orderCode: l.requestCode,
        employeeId: l.employeeId,
        employeeName: l.employeeName,
        employeeCode: l.employeeCode,
        departmentId: l.departmentId,
        departmentLabel: l.departmentName,
        jobTitle: l.jobTitle,
        amountEgp: l.amount,
        installmentMonths: l.installmentMonths,
        monthlyInstallment: l.monthlyInstallment,
        reason: l.reason,
        status:
          l.status === "accounting"
            ? "pending"
            : l.status === "received"
              ? "approved"
              : l.status,
        rawStatus: l.status,
        decidedBy: l.decidedBy,
        decidedAt: l.decidedAt,
        decisionNote: l.decisionNote,
        createdAt: (l as unknown as { createdAt?: Date }).createdAt,
      })),
    };
  }

  async updateTreasury(dto: UpdateTreasuryDto, actor: FinanceActor) {
    const prev = await this.ensureTreasury();
    const previousAmount = prev.treasuryAvailableEgp;
    prev.treasuryAvailableEgp = dto.treasuryAvailableEgp;
    prev.updatedBy = actor.fullName;
    await prev.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "treasury_update",
      previousValue: { treasuryAvailableEgp: previousAmount },
      updatedValue: { treasuryAvailableEgp: dto.treasuryAvailableEgp },
    });

    return {
      treasuryAvailableEgp: prev.treasuryAvailableEgp,
      currency: prev.currency,
    };
  }

  async decideEmployeeLoan(
    id: string,
    dto: FinanceLoanDecisionDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "طلب السلفة");
    const loan = await this.advanceModel.findById(id).exec();
    if (!loan) throw new NotFoundException("طلب السلفة غير موجود.");
    if (loan.status !== "accounting") {
      throw new BadRequestException(
        "طلب السلفة ليس في مرحلة المراجعة المالية حاليًا.",
      );
    }

    await this.ensureTreasury();

    if (dto.decision === "approve") {
      // Atomic treasury guard to prevent concurrent over-commitment
      const updatedTreasury = await this.treasuryModel
        .findOneAndUpdate(
          {
            configKey: "default",
            treasuryAvailableEgp: { $gte: loan.amount },
          },
          {
            $inc: { treasuryAvailableEgp: -loan.amount },
            $set: { updatedBy: actor.fullName },
          },
          { new: true },
        )
        .exec();

      if (!updatedTreasury) {
        throw new BadRequestException(
          "رصيد السيولة المتاح في الخزينة غير كافٍ لاعتماد هذه السلفة.",
        );
      }

      loan.status = "approved";
      loan.decidedBy = actor.fullName;
      loan.decidedAt = new Date();
      loan.decisionNote = dto.note?.trim() || "تم تأكيد توفر السيولة من الحسابات";
      await loan.save();

      await this.auditService.record({
        actorId: actor.userId,
        actorName: actor.fullName,
        actorRole: actor.roleId,
        module: "finance",
        actionType: "employee_loan_approve",
        targetEmployeeId: loan.employeeId,
        targetEmployeeName: loan.employeeName,
        relatedEntityId: String(loan._id),
        updatedValue: {
          orderCode: loan.requestCode,
          amount: loan.amount,
          treasuryRemaining: updatedTreasury.treasuryAvailableEgp,
        },
      });

      return {
        loan: { ...loan.toObject(), id: String(loan._id) },
        treasuryAvailableEgp: updatedTreasury.treasuryAvailableEgp,
      };
    }

    loan.status = "rejected";
    loan.decidedBy = actor.fullName;
    loan.decidedAt = new Date();
    loan.decisionNote = dto.note?.trim() || "مرفوض لعدم توفر السيولة بالخزينة";
    await loan.save();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "employee_loan_reject",
      targetEmployeeId: loan.employeeId,
      targetEmployeeName: loan.employeeName,
      relatedEntityId: String(loan._id),
      updatedValue: {
        orderCode: loan.requestCode,
        note: loan.decisionNote,
      },
    });

    const treasury = await this.ensureTreasury();
    return {
      loan: { ...loan.toObject(), id: String(loan._id) },
      treasuryAvailableEgp: treasury.treasuryAvailableEgp,
    };
  }

  // =========================================================================
  // 7. SALARIES & TEACHER DUES
  // =========================================================================
  async listTeacherDues(periodKey?: string) {
    const filter: Record<string, unknown> = {};
    if (periodKey) filter.periodKey = periodKey;
    const items = await this.teacherDueModel
      .find(filter)
      .sort({ periodKey: -1, teacherName: 1 })
      .lean();
    return { items: items.map((d) => this.toPlain(d)) };
  }

  async upsertTeacherDue(dto: UpsertTeacherDueDto, actor: FinanceActor) {
    const matchedUser = await this.userModel
      .findOne({ code: dto.teacherCode.trim() })
      .lean();

    const bonuses = dto.bonuses ?? 0;
    const deductions = dto.deductions ?? 0;
    const loansDeducted = dto.loansDeducted ?? 0;
    const leaveImpact = dto.leaveImpact ?? 0;
    const netSalary = Math.max(
      0,
      dto.baseDues + bonuses + deductions + loansDeducted + leaveImpact,
    );

    const bankHolder = matchedUser?.bankAccountHolderName?.trim() || "";
    const bankName = matchedUser?.bankName?.trim() || "";
    const accNum = matchedUser?.bankAccountNumber?.trim() || "";
    const iban = matchedUser?.bankIban?.trim() || "";
    const swift = matchedUser?.bankSwiftCode?.trim() || "";
    const bankComplete = Boolean(bankHolder && bankName && accNum && iban && swift);
    const accountMasked = accNum
      ? accNum.startsWith("*")
        ? accNum
        : `****${accNum.slice(-4)}`
      : "";

    const updated = await this.teacherDueModel
      .findOneAndUpdate(
        {
          periodKey: dto.periodKey.trim(),
          teacherCode: dto.teacherCode.trim(),
        },
        {
          $set: {
            teacherId: matchedUser ? String(matchedUser._id) : null,
            teacherName: dto.teacherName.trim(),
            subject: dto.subject?.trim() ?? "",
            sessionsCount: dto.sessionsCount,
            baseDues: dto.baseDues,
            bonuses,
            deductions,
            loansDeducted,
            loansNote: dto.loansNote?.trim() ?? "",
            leaveImpact,
            netSalary,
            currency: dto.currency ?? "EGP",
            bankComplete,
            bankHolder,
            bankName,
            accountMasked,
            iban,
            swift,
            ...(bankComplete ? {} : { disbursementStatus: "On Hold" }),
          },
        },
        { upsert: true, new: true },
      )
      .lean();

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "teacher_due_upsert",
      targetEmployeeId: matchedUser ? String(matchedUser._id) : null,
      targetEmployeeName: dto.teacherName.trim(),
      relatedEntityId: updated ? String(updated._id) : null,
      updatedValue: {
        periodKey: dto.periodKey,
        teacherCode: dto.teacherCode,
        netSalary,
      },
    });

    return { due: updated ? this.toPlain(updated) : null };
  }

  async batchPrepareDues(dto: BatchPrepareDuesDto, actor: FinanceActor) {
    const objectIds = dto.ids
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));

    const res = await this.teacherDueModel.updateMany(
      {
        _id: { $in: objectIds },
        bankComplete: true,
        disbursementStatus: { $in: ["Pending", "Failed"] },
      },
      { $set: { disbursementStatus: "Prepared", accountantName: actor.fullName } },
    );

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "teacher_dues_batch_prepare",
      updatedValue: { requestedCount: dto.ids.length, modifiedCount: res.modifiedCount },
    });

    return { modifiedCount: res.modifiedCount };
  }

  async markDuePaid(id: string, dto: MarkDuePaidDto, actor: FinanceActor) {
    this.assertObjectId(id, "مستحق المدرس");
    const ref =
      dto.referenceCode?.trim() ||
      `TRN-${randomBytes(3).toString("hex").toUpperCase()}`;
    const paidDate = dto.paidDate?.trim() || new Date().toISOString().slice(0, 10);

    const updated = await this.teacherDueModel
      .findOneAndUpdate(
        { _id: id, bankComplete: true },
        {
          $set: {
            disbursementStatus: "Paid",
            referenceCode: ref,
            paidDate,
            accountantName: actor.fullName,
          },
        },
        { new: true },
      )
      .lean();

    if (!updated) {
      const existing = await this.teacherDueModel.findById(id).lean();
      if (!existing) throw new NotFoundException("مستحق المدرس غير موجود.");
      throw new BadRequestException(
        "بيانات الحساب البنكي للمدرس غير مكتملة ولا يمكن إتمام الصرف.",
      );
    }

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "teacher_due_paid",
      targetEmployeeId: updated.teacherId,
      targetEmployeeName: updated.teacherName,
      relatedEntityId: id,
      updatedValue: {
        teacherCode: updated.teacherCode,
        netSalary: updated.netSalary,
        referenceCode: ref,
      },
    });

    return { due: this.toPlain(updated) };
  }

  async updateDueStatus(
    id: string,
    dto: UpdateDueStatusDto,
    actor: FinanceActor,
  ) {
    this.assertObjectId(id, "مستحق المدرس");
    const updated = await this.teacherDueModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            disbursementStatus: dto.disbursementStatus,
            accountantName: actor.fullName,
          },
        },
        { new: true },
      )
      .lean();
    if (!updated) throw new NotFoundException("مستحق المدرس غير موجود.");

    await this.auditService.record({
      actorId: actor.userId,
      actorName: actor.fullName,
      actorRole: actor.roleId,
      module: "finance",
      actionType: "teacher_due_status_update",
      relatedEntityId: id,
      updatedValue: {
        teacherCode: updated.teacherCode,
        disbursementStatus: dto.disbursementStatus,
      },
    });

    return { due: this.toPlain(updated) };
  }
}
