import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AllowedAudiences, AudienceGuard } from "../auth/audience.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import {
  BatchApproveEvaluationsDto,
  CreateViolationDto,
  DecideEvaluationDto,
  UpdateViolationActionDto,
} from "./performance.dto";
import { PerformanceService } from "./performance.service";

@UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
@AllowedAudiences("web_admin")
@Roles("ceo", "hr")
@Controller("performance")
export class PerformanceController {
  constructor(private readonly performanceService: PerformanceService) {}

  @Get("evaluations")
  async getEvaluations(@Query("cycleKey") cycleKey?: string) {
    return this.performanceService.getEvaluations(cycleKey);
  }

  @Patch("evaluations/:id/decide")
  async decideEvaluation(
    @Param("id") id: string,
    @Req() req: { user: { fullName: string } },
    @Body() dto: DecideEvaluationDto,
  ) {
    return this.performanceService.decideEvaluation(
      id,
      dto,
      req.user.fullName,
    );
  }

  @Post("evaluations/batch-approve")
  async batchApprove(
    @Req() req: { user: { fullName: string } },
    @Body() dto: BatchApproveEvaluationsDto,
  ) {
    return this.performanceService.batchApprove(
      dto.cycleKey,
      req.user.fullName,
    );
  }

  @Get("violations")
  async getViolations(@Query("monthKey") monthKey?: string) {
    return this.performanceService.getViolations(monthKey);
  }

  @Post("violations")
  async createViolation(@Body() dto: CreateViolationDto) {
    return this.performanceService.createViolation(dto);
  }

  @Patch("violations/:id")
  async updateViolationAction(
    @Param("id") id: string,
    @Body() dto: UpdateViolationActionDto,
  ) {
    return this.performanceService.updateViolationAction(id, dto);
  }
}
