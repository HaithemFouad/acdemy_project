import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { MongooseModule } from "@nestjs/mongoose";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AdvancesModule } from "./advances/advances.module";
import { AfterHoursModule } from "./after-hours/after-hours.module";
import { AttendanceModule } from "./attendance/attendance.module";
import { AuditModule } from "./audit/audit.module";
import { AppController } from "./app.controller";
import { AuthModule } from "./auth/auth.module";
import { BranchAssignmentsModule } from "./branch-assignments/branch-assignments.module";
import { BranchesModule } from "./branches/branches.module";
import { DepartmentsModule } from "./departments/departments.module";
import { EmployeesModule } from "./employees/employees.module";
import { FinanceModule } from "./finance/finance.module";
import { HrModule } from "./hr/hr.module";
import { LatePermissionsModule } from "./late-permissions/late-permissions.module";
import { LeavesModule } from "./leaves/leaves.module";
import { PayrollModule } from "./payroll/payroll.module";
import { PerformanceModule } from "./performance/performance.module";
import { TasksReportsModule } from "./tasks-reports/tasks-reports.module";
import { TeacherAffairsModule } from "./teacher-affairs/teacher-affairs.module";
import { Branch, BranchSchema } from "./schemas/branch.schema";
import { Department, DepartmentSchema } from "./schemas/department.schema";
import { User, UserSchema } from "./schemas/user.schema";
import { SeedService } from "./seed/seed.service";
import { TransfersModule } from "./transfers/transfers.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>(
          "MONGODB_URI",
          "mongodb://127.0.0.1:27017/hra_admin_v2",
        ),
        serverSelectionTimeoutMS: 5000,
        retryWrites: true,
      }),
    }),
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Branch.name, schema: BranchSchema },
      { name: Department.name, schema: DepartmentSchema },
    ]),
    AuditModule,
    AuthModule,
    AfterHoursModule,
    AdvancesModule,
    AttendanceModule,
    BranchAssignmentsModule,
    BranchesModule,
    DepartmentsModule,
    EmployeesModule,
    FinanceModule,
    LatePermissionsModule,
    LeavesModule,
    PayrollModule,
    PerformanceModule,
    TasksReportsModule,
    TeacherAffairsModule,
    TransfersModule,
    HrModule,
  ],
  controllers: [AppController],
  providers: [
    SeedService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
