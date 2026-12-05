import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { InjectModel } from "@nestjs/mongoose";
import * as bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { Model } from "mongoose";
import { QrToken, QrTokenDocument } from "../schemas/qr-token.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { TokenAudience } from "./audience.guard";
import type { JwtPayload } from "./jwt.strategy";

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(QrToken.name)
    private readonly qrTokenModel: Model<QrTokenDocument>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .exec();

    if (!user || !user.isActive) {
      throw new UnauthorizedException("بيانات الدخول غير صحيحة.");
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException("بيانات الدخول غير صحيحة.");
    }

    const tokens = await this.issueTokenPair(user, "web_admin");
    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  async mobileLogin(employeeCodeOrEmail: string, password: string) {
    const raw = employeeCodeOrEmail.trim();
    const query = raw.includes("@")
      ? { email: raw.toLowerCase() }
      : { code: raw.toUpperCase() };

    const user = await this.userModel.findOne(query).exec();
    if (!user || !user.isActive) {
      throw new UnauthorizedException("بيانات الدخول غير صحيحة.");
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException("بيانات الدخول غير صحيحة.");
    }

    if (user.roleId === "ceo" || user.attendanceRequired === false) {
      throw new ForbiddenException(
        "هذا الحساب غير مؤهل لاستخدام تطبيق الحضور والانصراف.",
      );
    }

    const tokens = await this.issueTokenPair(user, "mobile_attendance");
    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  async refresh(refreshToken: string, expectedAudience: TokenAudience) {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>("JWT_REFRESH_SECRET"),
      });
    } catch {
      throw new UnauthorizedException("انتهت صلاحية جلسة التجديد (Refresh Token).");
    }

    const tokenAud: TokenAudience = payload.aud ?? "web_admin";
    if (tokenAud !== expectedAudience) {
      throw new ForbiddenException("نطاق التوكن غير مطابق للجلسة المطلوبة.");
    }

    const user = await this.userModel.findById(payload.sub).exec();
    if (!user || !user.isActive) {
      throw new UnauthorizedException("الجلسة غير صالحة.");
    }

    const storedHash =
      expectedAudience === "mobile_attendance"
        ? user.mobileRefreshTokenHash
        : user.webRefreshTokenHash ?? user.refreshTokenHash;

    if (!storedHash) {
      throw new UnauthorizedException("الجلسة غير صالحة.");
    }

    const matches = await bcrypt.compare(refreshToken, storedHash);
    if (!matches) {
      throw new UnauthorizedException("تم إلغاء جلسة التجديد.");
    }

    const tokens = await this.issueTokenPair(user, expectedAudience);
    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  async logoutWeb(userId: string) {
    await this.userModel.updateOne(
      { _id: userId },
      { $set: { webRefreshTokenHash: null, refreshTokenHash: null } },
    );
    return { ok: true };
  }

  async issueQrChallenge(branchId: string, departmentId: string) {
    const tokenId = `hra_in_${randomBytes(12).toString("hex")}`;
    const browserVerifier = randomBytes(32).toString("hex");
    const browserVerifierHash = this.sha256(browserVerifier);
    const issuedAt = new Date();
    const expiresAt = new Date(issuedAt.getTime() + 24 * 60 * 60 * 1000);

    await this.qrTokenModel.create({
      tokenId,
      branchId,
      departmentId,
      actionType: "CHECK_IN",
      channel: "web_login",
      status: "pending",
      browserVerifierHash,
      expiresAt,
      consumedByEmployeeIds: [],
    });

    return {
      tokenId,
      browserVerifier,
      cookieName: this.qrCookieName(tokenId),
      issuedAt: issuedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };
  }

  async exchangeQrChallenge(tokenId: string, browserVerifier: string | undefined) {
    if (!browserVerifier) {
      throw new ForbiddenException("معرف المتصفح غير موجود.");
    }

    const verifierHash = this.sha256(browserVerifier);
    const now = new Date();
    const token = await this.qrTokenModel.findOne({ tokenId }).lean();

    if (!token || token.channel !== "web_login") {
      return { status: "expired" as const };
    }

    if (token.browserVerifierHash !== verifierHash) {
      throw new ForbiddenException("هذا المتصفح غير مخوّل لاستلام هذه الجلسة.");
    }

    if (new Date() > new Date(token.expiresAt) && token.status !== "exchanged") {
      return { status: "expired" as const };
    }

    if (token.status === "pending" || token.status === "processing") {
      return { status: "pending" as const };
    }

    if (token.status === "consumed") {
      return { status: "expired" as const };
    }

    if (token.status === "exchanging") {
      if (token.exchangeLockUntil && new Date(token.exchangeLockUntil) > now) {
        return { status: "pending" as const };
      }
    }

    if (
      token.status === "exchanged" &&
      (!token.exchangeGraceUntil || new Date(token.exchangeGraceUntil) <= now)
    ) {
      await this.qrTokenModel.updateOne(
        { tokenId, status: "exchanged" },
        { $set: { status: "consumed", exchangeLockUntil: null, exchangeLeaseId: null } },
      );
      return { status: "expired" as const };
    }

    // Atomic transition -> exchanging (prevents concurrent double-exchange & concurrent grace retries,
    // and recovers expired exchanging locks after crash)
    const exchangeLeaseId = randomBytes(12).toString("hex");
    const locked = await this.qrTokenModel.findOneAndUpdate(
      {
        tokenId,
        browserVerifierHash: verifierHash,
        $or: [
          { status: "authorized" },
          { status: "exchanged", exchangeGraceUntil: { $gt: now } },
          { status: "exchanging", exchangeLockUntil: { $lt: now } },
        ],
      },
      {
        $set: {
          status: "exchanging",
          exchangeLockUntil: new Date(now.getTime() + 2_000),
          exchangeLeaseId,
        },
      },
      { new: true },
    );

    if (!locked) {
      return { status: "pending" as const };
    }

    if (!locked.authorizedUserId) {
      return { status: "expired" as const };
    }

    const user = await this.userModel.findById(locked.authorizedUserId).exec();
    if (!user || !user.isActive) {
      return { status: "expired" as const };
    }

    const tokens = await this.issueTokenPair(user, "web_admin");
    const graceUntil =
      locked.exchangeGraceUntil && new Date(locked.exchangeGraceUntil) > now
        ? locked.exchangeGraceUntil
        : new Date(Date.now() + 15_000);

    await this.qrTokenModel.updateOne(
      { tokenId, status: "exchanging", exchangeLeaseId },
      {
        $set: {
          status: "exchanged",
          exchangeLockUntil: null,
          exchangeLeaseId: null,
          exchangeGraceUntil: graceUntil,
        },
      },
    );

    return {
      status: "authorized" as const,
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  qrCookieName(tokenId: string): string {
    return `hra_qr_v_${tokenId.slice(-12)}`;
  }

  private sha256(value: string): string {
    return createHash("sha256").update(value).digest("hex");
  }

  private async issueTokenPair(user: UserDocument, aud: TokenAudience) {
    const payload: JwtPayload = {
      sub: String(user._id),
      email: user.email,
      roleId: user.roleId,
      aud,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>("JWT_ACCESS_SECRET"),
      expiresIn: "15m",
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>("JWT_REFRESH_SECRET"),
      expiresIn: "7d",
    });

    const hash = await bcrypt.hash(refreshToken, 10);
    if (aud === "mobile_attendance") {
      user.mobileRefreshTokenHash = hash;
    } else {
      user.webRefreshTokenHash = hash;
      user.refreshTokenHash = null; // Clean up legacy field on web rotation
    }
    await user.save();

    return { accessToken, refreshToken };
  }

  private sanitizeUser(user: UserDocument) {
    return {
      id: String(user._id),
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
      mustChangePassword: Boolean(user.mustChangePassword),
    };
  }
}
