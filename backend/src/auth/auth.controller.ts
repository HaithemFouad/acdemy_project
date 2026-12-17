import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { AllowedAudiences, AudienceGuard } from "./audience.guard";
import {
  ChangePasswordDto,
  LoginDto,
  MobileLoginDto,
  RefreshTokenDto,
} from "./auth.dto";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";

const isProd = process.env.NODE_ENV === "production";

function setWebAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
) {
  res.cookie("hra_access_token", accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60 * 1000,
  });
  res.cookie("hra_refresh_token", refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("login")
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const xff = req.headers["x-forwarded-for"];
    const firstXff = Array.isArray(xff)
      ? xff[0]
      : typeof xff === "string"
        ? xff.split(",")[0]?.trim()
        : undefined;
    const realIp =
      typeof req.headers["x-real-ip"] === "string"
        ? req.headers["x-real-ip"].trim()
        : undefined;
    const clientIp = (firstXff || realIp || req.ip || "").replace(
      /^::ffff:/,
      "",
    );

    const result = await this.authService.login(
      dto.email,
      dto.password,
      dto.branchId,
      dto.departmentId,
      clientIp,
      dto.lat,
      dto.lng,
    );
    setWebAuthCookies(res, result.accessToken, result.refreshToken);
    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("mobile/login")
  async mobileLogin(@Body() dto: MobileLoginDto) {
    return this.authService.mobileLogin(dto.employeeCode, dto.password);
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post("refresh")
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token =
      (req.cookies?.hra_refresh_token as string | undefined) ??
      dto.refreshToken;
    if (!token) {
      throw new UnauthorizedException("جلسة التجديد مفقودة.");
    }
    const result = await this.authService.refresh(token, "web_admin");
    setWebAuthCookies(res, result.accessToken, result.refreshToken);
    return {
      accessToken: result.accessToken,
      user: result.user,
    };
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post("mobile/refresh")
  async mobileRefresh(@Body() dto: RefreshTokenDto) {
    if (!dto.refreshToken) {
      throw new UnauthorizedException("refreshToken مطلوب.");
    }
    return this.authService.refresh(dto.refreshToken, "mobile_attendance");
  }

  @UseGuards(JwtAuthGuard)
  @Post("logout")
  async logout(
    @Req()
    req: Request & { user: { userId: string; afterHoursSession?: boolean } },
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logoutWeb(
      req.user.userId,
      Boolean(req.user.afterHoursSession),
    );
    res.clearCookie("hra_access_token", { path: "/" });
    res.clearCookie("hra_refresh_token", { path: "/" });
    return { ok: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  async me(@Req() req: { user: Record<string, unknown> }) {
    return { user: req.user };
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin")
  @Get("my-profile")
  async myProfile(@Req() req: { user: { userId: string } }) {
    return this.authService.getMyProfile(req.user.userId);
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin")
  @Post("change-password")
  async changePassword(
    @Req() req: { user: { userId: string } },
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(
      req.user.userId,
      dto.currentPassword,
      dto.newPassword,
    );
  }
}
