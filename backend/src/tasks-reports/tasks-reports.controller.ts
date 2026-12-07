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
  CreateStaffTasksDto,
  ReviewDailyReportDto,
  SubmitDailyReportDto,
  UpdateTaskStatusDto,
} from "./tasks-reports.dto";
import { TasksReportsService } from "./tasks-reports.service";

@UseGuards(JwtAuthGuard, AudienceGuard)
@AllowedAudiences("web_admin")
@Controller("tasks-reports")
export class TasksReportsController {
  constructor(private readonly tasksReportsService: TasksReportsService) {}

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Get()
  async getOverview() {
    return this.tasksReportsService.getOverview();
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Post("tasks")
  async createTasks(
    @Req() req: { user: { fullName: string } },
    @Body() dto: CreateStaffTasksDto,
  ) {
    return this.tasksReportsService.createTasks(dto, req.user.fullName);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Patch("tasks/:id/status")
  async updateTaskStatus(
    @Param("id") id: string,
    @Body() dto: UpdateTaskStatusDto,
  ) {
    return this.tasksReportsService.updateTaskStatus(id, dto);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Post("reports")
  async submitDailyReport(@Body() dto: SubmitDailyReportDto) {
    return this.tasksReportsService.submitDailyReport(dto);
  }

  @UseGuards(RolesGuard)
  @Roles("ceo", "hr")
  @Patch("reports/:id/review")
  async reviewDailyReport(
    @Param("id") id: string,
    @Body() dto: ReviewDailyReportDto,
  ) {
    return this.tasksReportsService.reviewDailyReport(id, dto);
  }

  @Get("my")
  async getMyWorkspace(@Req() req: { user: { userId: string } }) {
    return this.tasksReportsService.getMyWorkspace(req.user.userId);
  }

  @Post("my/report")
  async submitMyReport(
    @Req() req: { user: { userId: string } },
    @Body()
    body: { reportDate?: string; progressPercent?: number; summary: string },
  ) {
    return this.tasksReportsService.submitDailyReport({
      employeeId: req.user.userId,
      reportDate: body.reportDate,
      progressPercent: body.progressPercent,
      summary: body.summary,
    });
  }

  @Patch("my/tasks/:id/status")
  async updateMyTaskStatus(
    @Req() req: { user: { userId: string } },
    @Param("id") id: string,
    @Body() body: { status: "in_progress" | "completed" },
  ) {
    return this.tasksReportsService.updateMyTaskStatus(
      req.user.userId,
      id,
      body.status,
    );
  }
}
