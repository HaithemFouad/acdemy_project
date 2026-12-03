import { Controller, Get, UseGuards } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { AllowedAudiences, AudienceGuard } from "../auth/audience.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import {
  AttendanceLog,
  AttendanceLogDocument,
} from "../schemas/attendance-log.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { User, UserDocument } from "../schemas/user.schema";

@UseGuards(JwtAuthGuard, AudienceGuard, RolesGuard)
@AllowedAudiences("web_admin")
@Roles("ceo", "hr")
@Controller("hr")
export class HrController {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
    @InjectModel(AttendanceLog.name)
    private readonly logModel: Model<AttendanceLogDocument>,
  ) {}

  @Get("dashboard")
  async getDashboardSummary() {
    const todayKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    const [users, departmentsCount, todayLogs] = await Promise.all([
      this.userModel.find({ isActive: true }).lean(),
      this.deptModel.countDocuments(),
      this.logModel.find({ dateKey: todayKey }).lean(),
    ]);

    const officeUsers = users.filter((u) => u.workMode === "office");
    const remoteUsers = users.filter((u) => u.workMode === "remote");

    const presentLogs = todayLogs.filter((l) => l.lateMinutes === 0);
    const lateLogs = todayLogs.filter((l) => l.lateMinutes > 0);
    const officeAttended = todayLogs.filter((l) =>
      officeUsers.some((u) => String(u._id) === l.employeeId),
    ).length;
    const remoteAttended = todayLogs.filter((l) =>
      remoteUsers.some((u) => String(u._id) === l.employeeId),
    ).length;

    const avgLateMinutes =
      lateLogs.length > 0
        ? Math.round(
            lateLogs.reduce((s, l) => s + l.lateMinutes, 0) / lateLogs.length,
          )
        : 0;
    const maxLateMinutes =
      lateLogs.length > 0
        ? Math.max(...lateLogs.map((l) => l.lateMinutes))
        : 0;

    return {
      dateKey: todayKey,
      totalEmployees: users.length,
      totalDepartments: departmentsCount,
      attendance: {
        present: presentLogs.length,
        late: lateLogs.length,
        onLeave: 0,
        absent: Math.max(0, users.length - todayLogs.length),
        absentExcused: 0,
        absentUnexcused: Math.max(0, users.length - todayLogs.length),
        avgLateMinutes,
        maxLateMinutes,
        office: { total: officeUsers.length, attended: officeAttended },
        remote: { total: remoteUsers.length, attended: remoteAttended },
      },
    };
  }
}
