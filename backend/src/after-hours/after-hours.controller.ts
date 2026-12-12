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
import { CreateAfterHoursDto, UpdateAfterHoursDto } from "./after-hours.dto";
import { AfterHoursService } from "./after-hours.service";

interface ActorReq {
  user: { userId: string; fullName: string; roleId: string };
}

@UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
@AllowedAudiences("web_admin")
@Roles("ceo", "hr")
@RequirePermissions("people.after_hours.manage")
@Controller("after-hours")
export class AfterHoursController {
  constructor(private readonly afterHoursService: AfterHoursService) {}

  @Get()
  async list() {
    return this.afterHoursService.list();
  }

  @Post()
  async grant(@Req() req: ActorReq, @Body() dto: CreateAfterHoursDto) {
    return this.afterHoursService.grant(dto, req.user);
  }

  @Patch(":id")
  async modify(
    @Param("id") id: string,
    @Req() req: ActorReq,
    @Body() dto: UpdateAfterHoursDto,
  ) {
    return this.afterHoursService.modify(id, dto, req.user);
  }

  @Patch(":id/revoke")
  async revoke(@Param("id") id: string, @Req() req: ActorReq) {
    return this.afterHoursService.revoke(id, req.user);
  }
}
