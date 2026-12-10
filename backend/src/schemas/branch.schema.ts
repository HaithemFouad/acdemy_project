import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type BranchDocument = HydratedDocument<Branch>;

@Schema({ timestamps: true, collection: "branches" })
export class Branch {
  @Prop({ required: true, unique: true })
  branchId: string;

  @Prop({ required: true })
  nameAr: string;

  @Prop({ required: true, default: "Africa/Cairo" })
  timezone: string;

  @Prop({ required: true, enum: ["physical", "virtual"], default: "physical" })
  type: "physical" | "virtual";

  @Prop({ required: true, default: 30.0444 })
  lat: number;

  @Prop({ required: true, default: 31.2357 })
  lng: number;

  @Prop({ required: true, default: 150 })
  radiusMeters: number;

  @Prop({ type: [String], default: [] })
  allowedIps: string[];
}

export const BranchSchema = SchemaFactory.createForClass(Branch);
