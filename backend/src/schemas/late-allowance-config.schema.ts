import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type LateAllowanceConfigDocument =
  HydratedDocument<LateAllowanceConfig>;

@Schema({ timestamps: true, collection: "late_allowance_configs" })
export class LateAllowanceConfig {
  @Prop({ required: true, unique: true, default: "default" })
  configKey: string;

  @Prop({ required: true, default: 120, min: 1 })
  monthlyMinutes: number;

  @Prop({ required: true, default: 1, min: 1, max: 28 })
  renewalDay: number;

  @Prop({ required: true, default: "00:00" })
  renewalTimeHHmm: string;

  @Prop({ required: true, default: "Africa/Cairo" })
  timezone: string;

  @Prop({ required: true, default: false })
  reasonRequired: boolean;

  @Prop({ default: "system" })
  updatedByName: string;
}

export const LateAllowanceConfigSchema =
  SchemaFactory.createForClass(LateAllowanceConfig);
