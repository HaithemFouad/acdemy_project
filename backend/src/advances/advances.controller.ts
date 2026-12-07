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
import {
  CreateAdvanceRequestDto,
  UpdateAdvanceStatusDto,
} from "./advances.dto";
import { AdvancesService } from "./advances.service";

@UseGuards(JwtAuthGuard, AudienceGuard)
@AllowedAudiences("web_admin")
@Controller("advances")
export class AdvancesController {
  constructor(private readonly advancesService: AdvancesService) {}

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Get()
  async list() {
    return this.advancesService.list();
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Post()
  async create(@Body() dto: CreateAdvanceRequestDto) {
    return this.advancesService.create(dto);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Patch(":id/status")
  async updateStatus(
    @Param("id") id: string,
    @Req() req: { user: { fullName: string } },
    @Body() dto: UpdateAdvanceStatusDto,
  ) {
    return this.advancesService.updateStatus(id, dto, req.user.fullName);
  }

  @Get("my")
  async listMy(@Req() req: { user: { userId: string } }) {
    return this.advancesService.listMy(req.user.userId);
  }

  @Post("my")
  async createMy(
    @Req() req: { user: { userId: string } },
    @Body()
    body: { amount: number; installmentMonths: number; reason: string },
  ) {
    return this.advancesService.create({
      employeeId: req.user.userId,
      amount: body.amount,
      installmentMonths: body.installmentMonths,
      reason: body.reason,
    });
  }
}
