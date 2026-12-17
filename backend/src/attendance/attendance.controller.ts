import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AllowedAudiences, AudienceGuard } from "../auth/audience.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ScanAttendanceDto } from "./attendance.dto";
import {
  AttendanceService,
  type AuthenticatedUser,
} from "./attendance.service";

@Controller("attendance")
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin")
  @Get("status")
  async status(@Req() req: { user: AuthenticatedUser }) {
    return this.attendanceService.getTodayStatus(req.user);
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin")
  @Post("check-in")
  async checkIn(
    @Req() req: { user: AuthenticatedUser },
    @Body() dto: ScanAttendanceDto,
  ) {
    return this.attendanceService.checkIn(req.user, dto);
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin")
  @Post("check-out")
  async checkOut(
    @Req() req: { user: AuthenticatedUser },
    @Body() dto: ScanAttendanceDto,
  ) {
    return this.attendanceService.checkOut(req.user, dto);
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin")
  @Get("history")
  async history(@Req() req: { user: AuthenticatedUser }) {
    return this.attendanceService.getHistory(req.user);
  }

  @UseGuards(JwtAuthGuard, AudienceGuard)
  @AllowedAudiences("web_admin")
  @Get("my-summary")
  async mySummary(
    @Req() req: { user: AuthenticatedUser },
    @Query("month") month?: string,
  ) {
    return this.attendanceService.getMySummary(req.user, month);
  }
}
