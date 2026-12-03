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
import { UpsertDepartmentDto } from "./departments.dto";
import { DepartmentsService } from "./departments.service";

@Controller("departments")
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Get()
  async list() {
    return { items: await this.departmentsService.list() };
  }

  @UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
  @AllowedAudiences("web_admin")
  @Roles("ceo", "hr")
  @Post()
  async create(@Body() dto: UpsertDepartmentDto) {
    return { department: await this.departmentsService.create(dto) };
  }

  @UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
  @AllowedAudiences("web_admin")
  @Roles("ceo", "hr")
  @Patch(":id")
  async update(@Param("id") id: string, @Body() dto: UpsertDepartmentDto) {
    return { department: await this.departmentsService.update(id, dto) };
  }

  @UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
  @AllowedAudiences("web_admin")
  @Roles("ceo", "hr")
  @Delete(":id")
  async remove(@Param("id") id: string) {
    return this.departmentsService.remove(id);
  }
}
