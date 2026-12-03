import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { AllowedAudiences, AudienceGuard } from "../auth/audience.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { CreateTransferDto } from "./transfers.dto";
import { TransfersService } from "./transfers.service";

@UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
@AllowedAudiences("web_admin")
@Roles("ceo", "hr")
@Controller("transfers")
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Get()
  async list() {
    return { items: await this.transfersService.list() };
  }

  @Post()
  async execute(@Body() dto: CreateTransferDto) {
    return this.transfersService.execute(dto);
  }
}
