import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import { PassportStrategy } from "@nestjs/passport";
import type { Request } from "express";
import { Model } from "mongoose";
import { ExtractJwt, Strategy } from "passport-jwt";
import { User, UserDocument } from "../schemas/user.schema";
import type { TokenAudience } from "./audience.guard";

export interface JwtPayload {
  sub: string;
  email: string;
  roleId: string;
  aud?: TokenAudience;
}

function extractJwtFromHeaderOrCookie(req: Request): string | null {
  const fromHeader = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
  if (fromHeader) return fromHeader;
  const cookieToken = req?.cookies?.hra_access_token as string | undefined;
  return cookieToken ?? null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {
    super({
      jwtFromRequest: extractJwtFromHeaderOrCookie,
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>("JWT_ACCESS_SECRET"),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.userModel.findById(payload.sub).lean();
    if (!user || !user.isActive) {
      throw new UnauthorizedException("الحساب غير نشط أو غير موجود.");
    }
    return {
      userId: String(user._id),
      email: user.email,
      fullName: user.fullName,
      code: user.code,
      roleId: user.roleId,
      branchId: user.branchId,
      departmentId: user.departmentId,
      workMode: user.workMode,
      dashboardRoute: user.dashboardRoute,
      permissions: user.permissions,
      attendanceRequired: user.attendanceRequired !== false,
      aud: payload.aud ?? "web_admin",
    };
  }
}
