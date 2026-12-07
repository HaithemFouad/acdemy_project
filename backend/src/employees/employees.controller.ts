import {
  Body,
  Controller,
  Delete,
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
import { CreateEmployeeDto, UpdateEmployeeDto } from "./employees.dto";
import { EmployeesService } from "./employees.service";

@UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
@AllowedAudiences("web_admin")
@Roles("ceo", "hr")
@Controller("employees")
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  async list() {
    return { items: await this.employeesService.list() };
  }

  @Get(":id")
  async getOne(@Param("id") id: string) {
    return this.employeesService.getProfile(id);
  }

  @Post()
  async create(
    @Req() req: { user: { roleId: string } },
    @Body() dto: CreateEmployeeDto,
  ) {
    return this.employeesService.create(dto, req.user.roleId);
  }

  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Req() req: { user: { roleId: string } },
    @Body() dto: UpdateEmployeeDto,
  ) {
    return this.employeesService.update(id, dto, req.user.roleId);
  }

  @Delete(":id")
  async remove(
    @Param("id") id: string,
    @Req() req: { user: { userId: string } },
  ) {
    return this.employeesService.remove(id, req.user.userId);
  }
}
