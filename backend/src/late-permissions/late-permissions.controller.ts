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
import { RequirePermissions, Roles, RolesGuard } from "../auth/roles.guard";
import {
  CreateLatePermissionDto,
  UpdateLateConfigDto,
} from "./late-permissions.dto";
import { LatePermissionsService } from "./late-permissions.service";

interface ActorReq {
  user: { userId: string; fullName: string; roleId: string };
}

@UseGuards(JwtAuthGuard, AudienceGuard)
@AllowedAudiences("web_admin")
@Controller("late-permissions")
export class LatePermissionsController {
  constructor(
    private readonly latePermissionsService: LatePermissionsService,
  ) {}

  @Get("my")
  async getMy(@Req() req: ActorReq) {
    return this.latePermissionsService.getMyWorkspace(req.user.userId);
  }

  @Post("my")
  async submitMy(@Req() req: ActorReq, @Body() dto: CreateLatePermissionDto) {
    return this.latePermissionsService.submitMyRequest(req.user.userId, dto);
  }

  @Patch("my/:id/cancel")
  async cancelMy(@Param("id") id: string, @Req() req: ActorReq) {
    return this.latePermissionsService.cancelRequest(id, req.user, false);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Get()
  async listAll() {
    return this.latePermissionsService.listAll();
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @RequirePermissions("people.late_permissions.manage")
  @Patch("config")
  async updateConfig(
    @Req() req: ActorReq,
    @Body() dto: UpdateLateConfigDto,
  ) {
    return this.latePermissionsService.updateConfig(dto, req.user);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @RequirePermissions("people.late_permissions.manage")
  @Patch(":id/cancel")
  async cancelByHr(@Param("id") id: string, @Req() req: ActorReq) {
    return this.latePermissionsService.cancelRequest(id, req.user, true);
  }
}
