import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  AdvanceRequest,
  AdvanceRequestSchema,
} from "../schemas/advance-request.schema";
import {
  FinancePayment,
  FinancePaymentSchema,
} from "../schemas/finance-payment.schema";
import {
  FinanceRefundRequest,
  FinanceRefundRequestSchema,
} from "../schemas/finance-refund-request.schema";
import {
  FinanceSubscription,
  FinanceSubscriptionSchema,
} from "../schemas/finance-subscription.schema";
import {
  FinanceTeacherDue,
  FinanceTeacherDueSchema,
} from "../schemas/finance-teacher-due.schema";
import {
  FinanceTemporaryApproval,
  FinanceTemporaryApprovalSchema,
} from "../schemas/finance-temporary-approval.schema";
import {
  FinanceTreasuryConfig,
  FinanceTreasuryConfigSchema,
} from "../schemas/finance-treasury-config.schema";
import {
  FinanceWallet,
  FinanceWalletLedger,
  FinanceWalletLedgerSchema,
  FinanceWalletSchema,
} from "../schemas/finance-wallet.schema";
import {
  FinanceWalletWithdrawal,
  FinanceWalletWithdrawalSchema,
} from "../schemas/finance-wallet-withdrawal.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { FinanceController } from "./finance.controller";
import { FinanceService } from "./finance.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FinanceSubscription.name, schema: FinanceSubscriptionSchema },
      { name: FinancePayment.name, schema: FinancePaymentSchema },
      {
        name: FinanceTemporaryApproval.name,
        schema: FinanceTemporaryApprovalSchema,
      },
      { name: FinanceWallet.name, schema: FinanceWalletSchema },
      { name: FinanceWalletLedger.name, schema: FinanceWalletLedgerSchema },
      {
        name: FinanceRefundRequest.name,
        schema: FinanceRefundRequestSchema,
      },
      {
        name: FinanceWalletWithdrawal.name,
        schema: FinanceWalletWithdrawalSchema,
      },
      {
        name: FinanceTreasuryConfig.name,
        schema: FinanceTreasuryConfigSchema,
      },
      { name: FinanceTeacherDue.name, schema: FinanceTeacherDueSchema },
      { name: AdvanceRequest.name, schema: AdvanceRequestSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [FinanceController],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}
