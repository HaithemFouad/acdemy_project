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
  CreateBranchAssignmentDto,
  DecideBranchAssignmentDto,
} from "./branch-assignments.dto";
import {
  BranchAssignmentsService,
  type ActorInfo,
} from "./branch-assignments.service";

@UseGuards(JwtAuthGuard, AudienceGuard)
@AllowedAudiences("web_admin")
@Controller("branch-assignments")
export class BranchAssignmentsController {
  constructor(
    private readonly branchAssignmentsService: BranchAssignmentsService,
  ) {}

  @UseGuards(RolesGuard)
  @Roles("ceo", "admin", "hr", "department_head", "team_lead")
  @Get()
  async list(@Query("employeeId") employeeId?: string) {
    return this.branchAssignmentsService.list(employeeId);
  }

  @Get("my")
  async listMy(@Req() req: { user: ActorInfo }) {
    return this.branchAssignmentsService.list(req.user.userId);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "admin", "department_head", "team_lead")
  @Post()
  async create(
    @Req() req: { user: ActorInfo },
    @Body() dto: CreateBranchAssignmentDto,
  ) {
    return this.branchAssignmentsService.create(dto, req.user);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo")
  @Patch(":id/decide")
  async decide(
    @Param("id") id: string,
    @Req() req: { user: ActorInfo },
    @Body() dto: DecideBranchAssignmentDto,
  ) {
    return this.branchAssignmentsService.decide(id, dto, req.user);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "admin", "department_head", "team_lead")
  @Patch(":id/cancel")
  async cancel(@Param("id") id: string, @Req() req: { user: ActorInfo }) {
    return this.branchAssignmentsService.cancel(id, req.user);
  }
}
