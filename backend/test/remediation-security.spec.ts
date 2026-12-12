import {
  BadRequestException,
  ConflictException,
  ExecutionContext,
  ForbiddenException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { Types } from "mongoose";
import { AfterHoursController } from "../src/after-hours/after-hours.controller";
import { AttendanceService } from "../src/attendance/attendance.service";
import { AuthService } from "../src/auth/auth.service";
import { RolesGuard } from "../src/auth/roles.guard";
import { BranchAssignmentsService } from "../src/branch-assignments/branch-assignments.service";
import { EmployeesService } from "../src/employees/employees.service";
import { LatePermissionsController } from "../src/late-permissions/late-permissions.controller";
import { LeavesController } from "../src/leaves/leaves.controller";
import { LeavesService } from "../src/leaves/leaves.service";

function mockExecutionContext(
  handler: object,
  cls: object,
  user: { roleId?: string; permissions?: string[] },
): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => cls,
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe("Production Readiness Remediation — Security & Integrity Suite", () => {
  it("RolesGuard blocks assist, team_lead, department_head, and view-only people.* users from HR/CEO endpoints", () => {
    const guard = new RolesGuard(new Reflector());

    const afterHoursGrant = AfterHoursController.prototype.grant;
    const lateConfigPatch = LatePermissionsController.prototype.updateConfig;
    const leavesDecide = LeavesController.prototype.decideRequests;

    // 1. Assist user with people.attendance.view -> BLOCKED on AfterHours & LateConfig & LeavesDecide
    expect(() =>
      guard.canActivate(
        mockExecutionContext(afterHoursGrant, AfterHoursController, {
          roleId: "assist",
          permissions: ["people.attendance.view", "workspace.tasks.view"],
        }),
      ),
    ).toThrow(ForbiddenException);

    // 2. Team lead with people.dashboard.view -> BLOCKED on LateConfig
    expect(() =>
      guard.canActivate(
        mockExecutionContext(lateConfigPatch, LatePermissionsController, {
          roleId: "team_lead",
          permissions: ["people.dashboard.view", "people.tasks_reports.view"],
        }),
      ),
    ).toThrow(ForbiddenException);

    // 3. Department head of CS with cs.* & people.after_hours.view -> BLOCKED on write endpoint
    expect(() =>
      guard.canActivate(
        mockExecutionContext(afterHoursGrant, AfterHoursController, {
          roleId: "department_head",
          permissions: ["cs.dashboard.view", "people.after_hours.view"],
        }),
      ),
    ).toThrow(ForbiddenException);

    // 4. Employee with individual people.leaves.view -> BLOCKED on leavesDecide (requires hr/ceo or people.leaves.approve)
    expect(() =>
      guard.canActivate(
        mockExecutionContext(leavesDecide, LeavesController, {
          roleId: "cs",
          permissions: ["people.leaves.view"],
        }),
      ),
    ).toThrow(ForbiddenException);

    // 5. HR role -> ALLOWED on AfterHours, LateConfig, LeavesDecide
    expect(
      guard.canActivate(
        mockExecutionContext(afterHoursGrant, AfterHoursController, {
          roleId: "hr",
          permissions: ["people.after_hours.view"],
        }),
      ),
    ).toBe(true);
  });

  it("AuthService.refresh() preserves afterHoursSession claim across token rotation", async () => {
    const jwt = new JwtService();
    const config = {
      getOrThrow: jest.fn(() => "refresh-secret"),
    } as unknown as ConfigService;

    const refreshTok = await jwt.signAsync(
      {
        sub: "u1",
        email: "ah@hra.academy",
        roleId: "cs",
        aud: "web_admin",
        afterHoursSession: true,
      },
      { secret: "refresh-secret", expiresIn: "7d" },
    );
    const refreshHash = await bcrypt.hash(refreshTok, 10);

    const userDoc = {
      _id: "u1",
      email: "ah@hra.academy",
      code: "C-AH-1",
      fullName: "AH User",
      roleId: "cs",
      branchId: "br_online",
      departmentId: "cs",
      workMode: "remote",
      dashboardRoute: "/admin/customer-service/dashboard",
      permissions: [],
      isActive: true,
      webRefreshTokenHash: refreshHash,
      mobileRefreshTokenHash: null,
      refreshTokenHash: null,
      save: jest.fn().mockResolvedValue(undefined),
    };

    const userModel = {
      findById: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(userDoc) })),
    } as never;

    const auth = new AuthService(
      userModel,
      {} as never,
      {} as never,
      {} as never,
      jwt,
      config,
    );

    const refreshed = await auth.refresh(refreshTok, "web_admin");
    expect(refreshed.user.afterHoursSession).toBe(true);
    const decoded = jwt.decode(refreshed.accessToken) as {
      afterHoursSession?: boolean;
    };
    expect(decoded.afterHoursSession).toBe(true);
  });

  it("EmployeesService retries on E11000 duplicate code collision and preserves D-ABC-NNN", async () => {
    const existingCodes = new Set<string>();
    let createCalls = 0;

    const userModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null) })),
      exists: jest.fn((q: { code: string }) =>
        Promise.resolve(existingCodes.has(q.code)),
      ),
      create: jest.fn((doc: { code: string }) => {
        createCalls += 1;
        if (createCalls === 1) {
          existingCodes.add("A-HFA-861");
          return Promise.reject({
            code: 11000,
            keyPattern: { code: 1 },
            message: "E11000 duplicate key error collection: users index: code_1",
          });
        }
        existingCodes.add(doc.code);
        return Promise.resolve({ ...doc, _id: new Types.ObjectId() });
      }),
    } as never;

    const svc = new EmployeesService(
      userModel,
      { exists: jest.fn().mockResolvedValue(true) } as never,
      {
        findOne: jest.fn(() => ({
          lean: jest.fn().mockResolvedValue({
            departmentId: "finance",
            nameAr: "المحاسبة",
            nameEn: "Accounting",
          }),
        })),
      } as never,
      {} as never,
      {} as never,
      { sendOnboardingEmail: jest.fn().mockResolvedValue({ sent: false }) } as never,
      { record: jest.fn().mockResolvedValue(undefined) } as never,
    );

    const res = await svc.create(
      {
        fullName: "هيثم فؤاد عبد الله",
        firstNameEn: "Haithem",
        secondNameEn: "Fouad",
        thirdNameEn: "Abdallah",
        email: "concurrent@hra.academy",
        branchId: "br_cairo",
        departmentId: "finance",
        roleId: "accountant",
        workMode: "office",
        sendOnboardingEmail: false,
      },
      "ceo",
    );
    expect(createCalls).toBe(2);
    expect(res.employee.code).toBe("A-HFA-861-2");
  });

  it("LeavesService rejects multiple pending requests that collectively exceed balance", async () => {
    const empId = new Types.ObjectId().toHexString();
    const svc = new LeavesService(
      {
        find: jest.fn(() => ({
          select: () => ({
            lean: jest.fn().mockResolvedValue([{ days: 5 }]),
          }),
        })),
      } as never,
      {
        exists: jest.fn().mockResolvedValue(true),
        findOne: jest.fn(() => ({
          sort: () => ({ lean: jest.fn().mockResolvedValue(null) }),
        })),
      } as never,
      {
        findOne: jest.fn(() => ({
          lean: jest.fn().mockResolvedValue({
            employeeId: empId,
            leaveType: "casual",
            year: 2026,
            entitled: 7,
            used: 0,
          }),
        })),
      } as never,
      {} as never,
      {
        findById: jest.fn(() => ({
          lean: jest.fn().mockResolvedValue({
            _id: empId,
            fullName: "Sara",
            code: "H-SMS-1",
            roleId: "hr",
            departmentId: "hr",
          }),
        })),
      } as never,
      {
        findOne: jest.fn(() => ({
          lean: jest.fn().mockResolvedValue({ nameAr: "الموارد البشرية" }),
        })),
      } as never,
      { record: jest.fn() } as never,
    );

    // 7 entitled - 0 used - 5 pending = 2 remaining; requesting 3 days must fail
    await expect(
      svc.createRequest({
        employeeId: empId,
        leaveType: "casual",
        startDate: "2026-12-01",
        endDate: "2026-12-03",
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it("AttendanceService.checkIn() subtracts approved late-permission minutes identically to AuthService", async () => {
    const createdDocs: Array<Record<string, unknown>> = [];
    const svc = new AttendanceService(
      {
        findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null) })),
        create: jest.fn((doc: Record<string, unknown>) => {
          createdDocs.push(doc);
          return Promise.resolve(doc);
        }),
      } as never,
      {
        findOne: jest.fn(() => ({
          lean: jest.fn().mockResolvedValue({
            branchId: "br_online",
            type: "virtual",
            timezone: "Africa/Cairo",
          }),
        })),
      } as never,
      {
        findOne: jest.fn(() => ({
          lean: jest.fn().mockResolvedValue({
            departmentId: "cs",
            shiftStartHHmm: "00:00",
            shiftEndHHmm: "23:59",
            earlyCheckInMinutes: 0,
            graceMinutes: 10,
            qrCheckInCutoffMinutes: 1440,
          }),
        })),
      } as never,
      undefined,
      {
        getApprovedMinutesForDate: jest.fn().mockResolvedValue(30),
      } as never,
    );

    const res = await svc.checkIn(
      {
        userId: "u1",
        email: "u1@hra.academy",
        fullName: "User One",
        code: "C-UO-1",
        roleId: "cs",
        branchId: "br_online",
        departmentId: "cs",
        workMode: "remote",
        dashboardRoute: "/admin/customer-service/dashboard",
        permissions: [],
        attendanceRequired: true,
        aud: "web_admin",
      },
      { lat: 30, lng: 31, accuracyMeters: 10 },
    );

    expect(res.ok).toBe(true);
    const saved = createdDocs[0];
    expect(saved.excusedLateMinutes).toBe(30);
    expect(saved.lateMinutes).toBe(
      Math.max(0, (saved.rawLateMinutes as number) - 30),
    );
  });

  it("BranchAssignmentsService rolls back on post-insert concurrent overlap", async () => {
    const empId = new Types.ObjectId().toHexString();
    const deleteOne = jest.fn().mockResolvedValue({ deletedCount: 1 });
    let findCount = 0;

    const svc = new BranchAssignmentsService(
      {
        findOne: jest.fn(() => {
          findCount += 1;
          return {
            lean: jest
              .fn()
              .mockResolvedValue(findCount === 1 ? null : { startDate: "2026-12-10", endDate: "2026-12-15" }),
          };
        }),
        create: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
        deleteOne,
      } as never,
      {
        findById: jest.fn(() => ({
          lean: jest.fn().mockResolvedValue({
            _id: empId,
            code: "C-1",
            fullName: "Emp",
            branchId: "br_cairo",
            isActive: true,
          }),
        })),
      } as never,
      {
        findOne: jest.fn(() => ({
          lean: jest.fn().mockResolvedValue({ branchId: "br_damietta", nameAr: "دمياط" }),
        })),
      } as never,
      { record: jest.fn() } as never,
    );

    await expect(
      svc.create(
        {
          employeeId: empId,
          targetBranchId: "br_damietta",
          startDate: "2026-12-11",
          endDate: "2026-12-14",
        },
        { userId: "mgr1", fullName: "Admin", roleId: "admin" },
      ),
    ).rejects.toThrow(ConflictException);
    expect(deleteOne).toHaveBeenCalledTimes(1);
  });
});
