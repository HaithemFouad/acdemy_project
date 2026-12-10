import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import { PassportStrategy } from "@nestjs/passport";
import type { Request } from "express";
import { Model } from "mongoose";
import { ExtractJwt, Strategy } from "passport-jwt";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { TokenAudience } from "./audience.guard";
import { getDepartmentLeadPermissions } from "./role-permissions";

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
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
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
    const managedDept = await this.deptModel
      .findOne({ managerId: String(user._id) })
      .select("departmentId")
      .lean();

    const isDeptManager =
      user.roleId === "team_lead" ||
      user.roleId === "department_head" ||
      Boolean(managedDept);

    const ownDeptPermissions = isDeptManager
      ? getDepartmentLeadPermissions(
          managedDept?.departmentId ?? user.departmentId,
        )
      : [];

    const mergedPermissions = isDeptManager
      ? Array.from(
          new Set([...(user.permissions ?? []), ...ownDeptPermissions]),
        )
      : (user.permissions ?? []);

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
      permissions: mergedPermissions,
      attendanceRequired: user.attendanceRequired !== false,
      aud: payload.aud ?? "web_admin",
    };
  }
}
