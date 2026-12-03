import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { AllowedAudiences, AudienceGuard } from "../auth/audience.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { CreateEmployeeDto } from "./employees.dto";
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

  @Post()
  async create(
    @Req() req: { user: { roleId: string } },
    @Body() dto: CreateEmployeeDto,
  ) {
    return this.employeesService.create(dto, req.user.roleId);
  }
}
