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
  CreateLeavePolicyDto,
  CreateLeaveRequestDto,
  DecideLeaveRequestsDto,
  UpdateLeaveBalanceDto,
} from "./leaves.dto";
import { LeavesService } from "./leaves.service";

@UseGuards(JwtAuthGuard, AudienceGuard)
@AllowedAudiences("web_admin")
@Controller("leaves")
export class LeavesController {
  constructor(private readonly leavesService: LeavesService) {}

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Get()
  async listRequests() {
    return { items: await this.leavesService.listRequests() };
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Post()
  async createRequest(@Body() dto: CreateLeaveRequestDto) {
    return this.leavesService.createRequest(dto);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Patch("decide")
  async decideRequests(
    @Req() req: { user: { fullName: string } },
    @Body() dto: DecideLeaveRequestsDto,
  ) {
    return this.leavesService.decideRequests(dto, req.user.fullName);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Patch(":id/cancel")
  async cancelRequest(@Param("id") id: string) {
    return this.leavesService.cancelRequest(id);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Get("policies")
  async getPolicies(@Query("year") year?: string) {
    const parsedYear = year ? Number(year) : undefined;
    return this.leavesService.getPoliciesAndBalances(
      parsedYear && Number.isFinite(parsedYear) ? parsedYear : undefined,
    );
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Post("policies")
  async createPolicy(
    @Req() req: { user: { fullName: string } },
    @Body() dto: CreateLeavePolicyDto,
  ) {
    return this.leavesService.createPolicy(dto, req.user.fullName);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Patch("balances/:id")
  async updateBalance(
    @Param("id") id: string,
    @Body() dto: UpdateLeaveBalanceDto,
  ) {
    return this.leavesService.updateBalance(id, dto.entitled);
  }

  @Get("my")
  async getMyLeaves(@Req() req: { user: { userId: string } }) {
    return this.leavesService.getMyLeaves(req.user.userId);
  }

  @Post("my")
  async createMyLeave(
    @Req() req: { user: { userId: string } },
    @Body()
    body: {
      leaveType: "annual" | "sick" | "emergency" | "unpaid";
      startDate: string;
      endDate: string;
      reason?: string;
    },
  ) {
    return this.leavesService.createRequest({
      employeeId: req.user.userId,
      leaveType: body.leaveType,
      startDate: body.startDate,
      endDate: body.endDate,
      reason: body.reason,
    });
  }
}
