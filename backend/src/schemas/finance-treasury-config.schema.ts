import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type FinanceTreasuryConfigDocument =
  HydratedDocument<FinanceTreasuryConfig>;

@Schema({ timestamps: true, collection: "finance_treasury_configs" })
export class FinanceTreasuryConfig {
  @Prop({ required: true, unique: true, default: "default" })
  configKey: string;

  @Prop({ required: true, default: 312450, min: 0 })
  treasuryAvailableEgp: number;

  @Prop({ required: true, default: "EGP" })
  currency: string;

  @Prop({ default: "System" })
  updatedBy: string;
}

export const FinanceTreasuryConfigSchema = SchemaFactory.createForClass(
  FinanceTreasuryConfig,
);
