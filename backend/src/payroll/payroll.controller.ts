import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AllowedAudiences, AudienceGuard } from "../auth/audience.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { CreateHrActionDto } from "./payroll.dto";
import { PayrollService } from "./payroll.service";

@UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
@AllowedAudiences("web_admin")
@Roles("ceo", "hr")
@Controller("payroll")
export class PayrollController {
  constructor(private readonly payrollService: PayrollService) {}

  @Get()
  async getOverview() {
    return this.payrollService.getOverview();
  }

  @Patch("periods/:id/approve")
  async approvePeriod(
    @Param("id") id: string,
    @Req() req: { user: { fullName: string } },
  ) {
    return this.payrollService.approvePeriod(id, req.user.fullName);
  }

  @Get("adjustments")
  async getAdjustments() {
    return this.payrollService.getAdjustments();
  }

  @Post("adjustments")
  async createAction(
    @Req() req: { user: { fullName: string } },
    @Body() dto: CreateHrActionDto,
  ) {
    return this.payrollService.createAction(dto, req.user.fullName);
  }
}
