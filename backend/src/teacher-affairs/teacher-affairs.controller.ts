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
  CreateSubAssignmentDto,
  CreateTeacherContractDto,
  CreateTeacherEventDto,
} from "./teacher-affairs.dto";
import { TeacherAffairsService } from "./teacher-affairs.service";

@UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
@AllowedAudiences("web_admin")
@Roles("ceo", "hr")
@Controller("teacher-affairs")
export class TeacherAffairsController {
  constructor(private readonly teacherAffairsService: TeacherAffairsService) {}

  @Get()
  async getOverview() {
    return this.teacherAffairsService.getOverview();
  }

  @Post("contracts")
  async createContract(
    @Req() req: { user: { fullName: string } },
    @Body() dto: CreateTeacherContractDto,
  ) {
    return this.teacherAffairsService.createContract(dto, req.user.fullName);
  }

  @Post("events")
  async createEvent(@Body() dto: CreateTeacherEventDto) {
    return this.teacherAffairsService.createEvent(dto);
  }

  @Patch("events/:id/approve")
  async approveEvent(
    @Param("id") id: string,
    @Req() req: { user: { fullName: string } },
  ) {
    return this.teacherAffairsService.approveEvent(id, req.user.fullName);
  }

  @Post("substitutes")
  async createSub(
    @Req() req: { user: { fullName: string } },
    @Body() dto: CreateSubAssignmentDto,
  ) {
    return this.teacherAffairsService.createSub(dto, req.user.fullName);
  }

  @Patch("substitutes/:id/approve")
  async approveSub(
    @Param("id") id: string,
    @Req() req: { user: { fullName: string } },
  ) {
    return this.teacherAffairsService.approveSub(id, req.user.fullName);
  }
}
