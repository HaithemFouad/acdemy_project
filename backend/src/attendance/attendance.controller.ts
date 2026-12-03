import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { AllowedAudiences, AudienceGuard } from "../auth/audience.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { IssueQrDto, ScanAttendanceDto, ValidateQrDto } from "./attendance.dto";
import {
  AttendanceService,
  type AuthenticatedUser,
} from "./attendance.service";

@Controller("attendance")
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
  @AllowedAudiences("web_admin")
  @Roles("ceo", "hr")
  @Post("qr/issue")
  async issueQr(@Body() dto: IssueQrDto) {
    return this.attendanceService.issueQrToken(
      dto.branchId,
      dto.departmentId,
      dto.actionType,
    );
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin")
  @Post("qr/self-checkout")
  async issueSelfCheckoutQr(@Req() req: { user: AuthenticatedUser }) {
    return this.attendanceService.issueQrToken(
      req.user.branchId,
      req.user.departmentId,
      "CHECK_OUT",
    );
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin", "mobile_attendance")
  @Get("status")
  async status(@Req() req: { user: AuthenticatedUser }) {
    return this.attendanceService.getTodayStatus(req.user);
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("mobile_attendance")
  @Post("qr/validate")
  async validateQr(
    @Req() req: { user: AuthenticatedUser },
    @Body() dto: ValidateQrDto,
  ) {
    return this.attendanceService.validateQr(
      req.user,
      dto.tokenId,
      dto.expectedAction,
    );
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("mobile_attendance")
  @Post("check-in")
  async checkIn(
    @Req() req: { user: AuthenticatedUser },
    @Body() dto: ScanAttendanceDto,
  ) {
    return this.attendanceService.checkIn(req.user, dto);
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("mobile_attendance", "web_admin")
  @Post("check-out")
  async checkOut(
    @Req() req: { user: AuthenticatedUser },
    @Body() dto: ScanAttendanceDto,
  ) {
    return this.attendanceService.checkOut(req.user, dto);
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin", "mobile_attendance")
  @Get("history")
  async history(@Req() req: { user: AuthenticatedUser }) {
    return this.attendanceService.getHistory(req.user);
  }
}
