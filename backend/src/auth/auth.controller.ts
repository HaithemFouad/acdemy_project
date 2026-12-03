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
import {
  ExchangeQrChallengeDto,
  IssueQrChallengeDto,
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
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto.email, dto.password);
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
    @Req() req: Request & { user: { userId: string } },
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logoutWeb(req.user.userId);
    res.clearCookie("hra_access_token", { path: "/" });
    res.clearCookie("hra_refresh_token", { path: "/" });
    return { ok: true };
  }

  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post("qr-challenge/issue")
  async issueQrChallenge(
    @Body() dto: IssueQrChallengeDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const challenge = await this.authService.issueQrChallenge(
      dto.branchId,
      dto.departmentId,
    );
    res.cookie(challenge.cookieName, challenge.browserVerifier, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 90 * 1000,
    });
    return {
      tokenId: challenge.tokenId,
      expiresAt: challenge.expiresAt,
    };
  }

  @Throttle({ default: { limit: 45, ttl: 60_000 } })
  @Post("qr-challenge/exchange")
  async exchangeQrChallenge(
    @Body() dto: ExchangeQrChallengeDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieName = this.authService.qrCookieName(dto.tokenId);
    const verifier = req.cookies?.[cookieName] as string | undefined;
    const result = await this.authService.exchangeQrChallenge(
      dto.tokenId,
      verifier,
    );

    if (result.status === "authorized") {
      setWebAuthCookies(res, result.accessToken, result.refreshToken);
      return {
        status: "authorized",
        user: result.user,
      };
    }

    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  async me(@Req() req: { user: Record<string, unknown> }) {
    return { user: req.user };
  }
}
