import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type QrTokenDocument = HydratedDocument<QrToken>;

export type QrTokenChannel = "web_login" | "kiosk";
export type QrTokenStatus =
  | "pending"
  | "processing"
  | "authorized"
  | "exchanging"
  | "exchanged"
  | "consumed";

@Schema({ timestamps: true, collection: "qr_tokens" })
export class QrToken {
  @Prop({ required: true, unique: true })
  tokenId: string;

  @Prop({ required: true })
  branchId: string;

  @Prop({ required: true })
  departmentId: string;

  @Prop({ required: true, enum: ["CHECK_IN", "CHECK_OUT"] })
  actionType: "CHECK_IN" | "CHECK_OUT";

  @Prop({ required: true, enum: ["web_login", "kiosk"], default: "kiosk" })
  channel: QrTokenChannel;

  @Prop({
    required: true,
    enum: ["pending", "processing", "authorized", "exchanging", "exchanged", "consumed"],
    default: "pending",
  })
  status: QrTokenStatus;

  @Prop({ type: String, default: null })
  browserVerifierHash: string | null;

  @Prop({ type: String, default: null })
  authorizedUserId: string | null;

  @Prop({ type: Date, default: null })
  processingStartedAt: Date | null;

  @Prop({ type: String, default: null })
  processingLeaseId: string | null;

  @Prop({ type: Date, default: null })
  exchangeLockUntil: Date | null;

  @Prop({ type: String, default: null })
  exchangeLeaseId: string | null;

  @Prop({ type: Date, default: null })
  exchangeGraceUntil: Date | null;

  @Prop({ required: true, index: { expireAfterSeconds: 0 } })
  expiresAt: Date;

  @Prop({ type: [String], default: [] })
  consumedByEmployeeIds: string[];
}

export const QrTokenSchema = SchemaFactory.createForClass(QrToken);
