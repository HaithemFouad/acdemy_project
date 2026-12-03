import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { AllowedAudiences, AudienceGuard } from "../auth/audience.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { UpsertBranchDto } from "./branches.dto";
import { BranchesService } from "./branches.service";

@Controller("branches")
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Get()
  async list() {
    return { items: await this.branchesService.list() };
  }

  @UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
  @AllowedAudiences("web_admin")
  @Roles("ceo", "hr")
  @Post()
  async create(@Body() dto: UpsertBranchDto) {
    return { branch: await this.branchesService.create(dto) };
  }

  @UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
  @AllowedAudiences("web_admin")
  @Roles("ceo", "hr")
  @Patch(":id")
  async update(@Param("id") id: string, @Body() dto: UpsertBranchDto) {
    return { branch: await this.branchesService.update(id, dto) };
  }

  @UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
  @AllowedAudiences("web_admin")
  @Roles("ceo", "hr")
  @Delete(":id")
  async remove(@Param("id") id: string) {
    return this.branchesService.remove(id);
  }
}
