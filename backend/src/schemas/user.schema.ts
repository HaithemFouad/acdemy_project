import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true, collection: "users" })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ type: String, default: "", trim: true })
  firstNameEn?: string;

  @Prop({ type: String, default: "", trim: true })
  secondNameEn?: string;

  @Prop({ type: String, default: "", trim: true })
  thirdNameEn?: string;

  @Prop({ type: String, default: "", trim: true })
  phone: string;

  @Prop({ type: String, default: "", trim: true })
  jobTitle: string;

  @Prop({ type: String, default: null, trim: true })
  team: string | null;

  @Prop({ type: Date, default: null })
  hiredAt: Date | null;

  @Prop({ type: Number, default: 0 })
  baseSalary: number;

  @Prop({ type: String, default: "", trim: true })
  bankAccountHolderName?: string;

  @Prop({ type: String, default: "", trim: true })
  bankName?: string;

  @Prop({ type: String, default: "", trim: true })
  bankAccountNumber?: string;

  @Prop({ type: String, default: "", uppercase: true, trim: true })
  bankIban?: string;

  @Prop({ type: String, default: "", uppercase: true, trim: true })
  bankSwiftCode?: string;

  @Prop({ required: true, unique: true })
  code: string;

  @Prop({ required: true, default: "hr" })
  roleId: string; // ceo | hr | technical | accountant | cs | admin

  @Prop({ required: true, default: "br_cairo" })
  branchId: string;

  @Prop({ required: true, default: "hr" })
  departmentId: string;

  @Prop({ required: true, enum: ["office", "remote"], default: "office" })
  workMode: "office" | "remote";

  @Prop({ required: true, default: "/admin/overview" })
  dashboardRoute: string;

  @Prop({ type: [String], default: [] })
  permissions: string[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: true })
  attendanceRequired: boolean;

  @Prop({ default: false })
  mustChangePassword: boolean;

  /** Legacy field kept for zero-downtime migration of existing sessions */
  @Prop({ type: String, default: null })
  refreshTokenHash: string | null;

  @Prop({ type: String, default: null })
  webRefreshTokenHash: string | null;

  @Prop({ type: String, default: null })
  mobileRefreshTokenHash: string | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
