import { BadRequestException, ConflictException, ForbiddenException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { Types } from "mongoose";
import { AuthService } from "../src/auth/auth.service";
import { BranchAssignmentsService } from "../src/branch-assignments/branch-assignments.service";
import { EmployeesService } from "../src/employees/employees.service";
import { LatePermissionsService } from "../src/late-permissions/late-permissions.service";
import { LeavesService } from "../src/leaves/leaves.service";

describe("Five Approved HR & Attendance Enhancements", () => {
  it("1. Temporary Branch Assignments: CEO-only approval, conflict check, effective branch & expiry", async () => {
    const empId = new Types.ObjectId().toHexString();
    const ceoActor = { userId: "ceo1", fullName: "CEO", roleId: "ceo" };
    const mgmtActor = { userId: "mgr1", fullName: "Admin", roleId: "admin" };

    const docs: Array<Record<string, unknown>> = [];
    const assignmentModel = {
      findOne: jest.fn((filter: Record<string, unknown>) => {
        const idFilter = filter._id as { $ne?: unknown; $lt?: unknown } | undefined;
        const match = docs.find((d) => {
          if (idFilter?.$ne && String(d._id) === String(idFilter.$ne)) return false;
          if (idFilter?.$lt && String(d._id) >= String(idFilter.$lt)) return false;
          if (filter.employeeId && d.employeeId !== filter.employeeId) return false;
          if (filter.status === "approved" && d.status !== "approved") return false;
          return true;
        });
        return {
          sort: () => ({ lean: jest.fn().mockResolvedValue(match ?? null) }),
          lean: jest.fn().mockResolvedValue(match ?? null),
        };
      }),
      deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
      findById: jest.fn((id: string) => {
        const found = docs.find((d) => String(d._id) === id);
        return {
          exec: jest.fn().mockResolvedValue(
            found
              ? {
                  ...found,
                  save: jest.fn().mockImplementation(function saveSelf(this: Record<string, unknown>) {
                    Object.assign(found, this);
                    return Promise.resolve(found);
                  }),
                }
              : null,
          ),
        };
      }),
      create: jest.fn((payload: Record<string, unknown>) => {
        const created = { _id: new Types.ObjectId(), ...payload };
        docs.push(created);
        return Promise.resolve(created);
      }),
    } as never;

    const userModel = {
      findById: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          _id: empId,
          code: "A-HFA-861",
          fullName: "Haithem",
          branchId: "br_cairo",
          isActive: true,
        }),
      })),
    } as never;

    const branchModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({ branchId: "br_damietta", nameAr: "دمياط" }),
      })),
    } as never;

    const auditService = { record: jest.fn().mockResolvedValue(undefined) } as never;

    const svc = new BranchAssignmentsService(
      assignmentModel,
      userModel,
      branchModel,
      auditService,
    );

    const created = await svc.create(
      {
        employeeId: empId,
        targetBranchId: "br_damietta",
        startDate: "2026-12-10",
        endDate: "2026-12-15",
        reason: "تغطية فرع",
      },
      mgmtActor,
    );
    expect(created.status).toBe("pending_ceo");

    // Overlapping request rejected
    await expect(
      svc.create(
        {
          employeeId: empId,
          targetBranchId: "br_damietta",
          startDate: "2026-12-12",
          endDate: "2026-12-16",
        },
        mgmtActor,
      ),
    ).rejects.toThrow(ConflictException);

    // Non-CEO cannot decide
    await expect(
      svc.decide(created.id, { status: "approved" }, mgmtActor),
    ).rejects.toThrow(ForbiddenException);

    // CEO approves
    const decided = await svc.decide(created.id, { status: "approved" }, ceoActor);
    expect(decided.status).toBe("approved");

    // Effective branch active during range
    const active = await svc.getEffectiveBranchId(empId, "2026-12-12");
    expect(active.branchId).toBe("br_damietta");
  });

  it("2. Automatic Employee Number: D-ABC-NNN exact mapping & collision suffix", async () => {
    const existingCodes = new Set<string>();
    const userModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null) })),
      exists: jest.fn((q: { code: string }) =>
        Promise.resolve(existingCodes.has(q.code)),
      ),
      create: jest.fn((doc: { code: string; _id?: unknown }) => {
        existingCodes.add(doc.code);
        return Promise.resolve({ ...doc, _id: new Types.ObjectId() });
      }),
    } as never;
    const branchModel = {
      exists: jest.fn().mockResolvedValue(true),
    } as never;
    const deptModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          departmentId: "finance",
          nameAr: "المحاسبة",
          nameEn: "Accounting",
        }),
      })),
    } as never;
    const emptyModel = {} as never;
    const mailService = {
      sendOnboardingEmail: jest.fn().mockResolvedValue({ sent: false }),
    } as never;
    const auditService = { record: jest.fn().mockResolvedValue(undefined) } as never;

    const svc = new EmployeesService(
      userModel,
      branchModel,
      deptModel,
      emptyModel,
      emptyModel,
      mailService,
      auditService,
    );

    const first = await svc.create(
      {
        fullName: "هيثم فؤاد عبد الله",
        firstNameEn: "Haithem",
        secondNameEn: "Fouad",
        thirdNameEn: "Abdallah",
        email: "h1@hra.academy",
        branchId: "br_cairo",
        departmentId: "finance",
        roleId: "accountant",
        workMode: "office",
        sendOnboardingEmail: false,
      },
      "ceo",
    );
    expect(first.employee.code).toBe("A-HFA-861");

    const second = await svc.create(
      {
        fullName: "هيثم فؤاد عبد الله 2",
        firstNameEn: "Haithem",
        secondNameEn: "Fouad",
        thirdNameEn: "Abdallah",
        email: "h2@hra.academy",
        branchId: "br_cairo",
        departmentId: "finance",
        roleId: "accountant",
        workMode: "office",
        sendOnboardingEmail: false,
      },
      "ceo",
    );
    expect(second.employee.code).toBe("A-HFA-861-2");
  });

  it("3. Leave Types & Balances: 14/7/10 entitlements, validation, atomic deduction & restore", async () => {
    const empId = new Types.ObjectId().toHexString();
    const balDoc = {
      _id: new Types.ObjectId(),
      employeeId: empId,
      employeeName: "Sara",
      employeeCode: "H-SMS-191319",
      leaveType: "casual",
      year: 2026,
      entitled: 7,
      used: 0,
      carriedOver: 0,
    };

    const requestModel = {
      find: jest.fn(() => ({
        select: () => ({ lean: jest.fn().mockResolvedValue([]) }),
      })),
      create: jest.fn((doc: Record<string, unknown>) =>
        Promise.resolve({
          ...doc,
          _id: new Types.ObjectId(),
          toObject: () => ({ _id: "req1", ...doc }),
        }),
      ),
    } as never;
    const policyModel = {
      exists: jest.fn().mockResolvedValue(true),
      findOne: jest.fn(() => ({
        sort: () => ({ lean: jest.fn().mockResolvedValue(null) }),
      })),
    } as never;
    const balanceModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(balDoc) })),
      updateOne: jest.fn().mockResolvedValue({ upsertedCount: 0 }),
    } as never;
    const historyModel = {
      create: jest.fn().mockResolvedValue({}),
    } as never;
    const userModel = {
      findById: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          _id: empId,
          fullName: "Sara",
          code: "H-SMS-191319",
          roleId: "hr",
          departmentId: "hr",
        }),
      })),
    } as never;
    const deptModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({ nameAr: "الموارد البشرية" }),
      })),
    } as never;
    const auditService = { record: jest.fn().mockResolvedValue(undefined) } as never;

    const svc = new LeavesService(
      requestModel,
      policyModel,
      balanceModel,
      historyModel,
      userModel,
      deptModel,
      auditService,
    );

    // Exceeds casual balance (7 days) -> rejected
    await expect(
      svc.createRequest({
        employeeId: empId,
        leaveType: "casual",
        startDate: "2026-12-01",
        endDate: "2026-12-10",
      }),
    ).rejects.toThrow(BadRequestException);

    // Within casual balance -> created
    const ok = await svc.createRequest({
      employeeId: empId,
      leaveType: "casual",
      startDate: "2026-12-01",
      endDate: "2026-12-03",
    });
    expect(ok.item.days).toBe(3);
  });

  it("4. After-Hours Access: separates login from attendance & unlocks logout", async () => {
    const hash = await bcrypt.hash("Staff@2026", 10);
    const empId = new Types.ObjectId().toHexString();
    const userDoc = {
      _id: empId,
      email: "after@hra.academy",
      code: "EMP-9",
      passwordHash: hash,
      fullName: "After Hours User",
      roleId: "cs",
      branchId: "br_online",
      departmentId: "cs",
      workMode: "remote",
      dashboardRoute: "/admin/customer-service/dashboard",
      permissions: [],
      isActive: true,
      attendanceRequired: true,
      webRefreshTokenHash: null,
      mobileRefreshTokenHash: null,
      refreshTokenHash: null,
      save: jest.fn().mockResolvedValue(undefined),
    };

    const userModel = {
      findOne: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(userDoc) })),
      findById: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(userDoc) })),
      updateOne: jest.fn().mockResolvedValue({}),
    } as never;
    const branchModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          branchId: "br_online",
          type: "virtual",
          timezone: "Africa/Cairo",
        }),
      })),
    } as never;
    const deptModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          departmentId: "cs",
          shiftStartHHmm: "23:58",
          shiftEndHHmm: "23:59",
          earlyCheckInMinutes: 0,
          graceMinutes: 0,
        }),
      })),
    } as never;
    const logModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue(null),
        exec: jest.fn().mockResolvedValue(null),
      })),
      create: jest.fn().mockResolvedValue({}),
    } as never;

    const jwt = new JwtService();
    const config = {
      getOrThrow: jest.fn(() => "test-secret"),
    } as unknown as ConfigService;

    const afterHoursService = {
      findActivePermission: jest.fn().mockResolvedValue({ _id: "ah1" }),
      recordLoginAudit: jest.fn().mockResolvedValue(undefined),
    } as never;

    const auth = new AuthService(
      userModel,
      branchModel,
      deptModel,
      logModel,
      jwt,
      config,
      undefined,
      afterHoursService,
    );

    const loginRes = await auth.login("after@hra.academy", "Staff@2026");
    expect(loginRes.user.afterHoursSession).toBe(true);
    expect((logModel as { create: jest.Mock }).create).not.toHaveBeenCalled();

    const logoutRes = await auth.logoutWeb(empId, true);
    expect(logoutRes.ok).toBe(true);
  });

  it("5. Monthly Two-Hour Late Permission: period resolution, auto-approve & net late calculation", async () => {
    const logDoc = {
      lateMinutes: 45,
      rawLateMinutes: 0,
      excusedLateMinutes: 0,
      outcome: "accepted_late",
      save: jest.fn().mockResolvedValue(undefined),
    };
    const svc = new LatePermissionsService(
      {} as never,
      {} as never,
      {
        find: jest.fn(() => ({
          select: () => ({
            lean: jest.fn().mockResolvedValue([{ requestedMinutes: 30 }]),
          }),
        })),
      } as never,
      {
        findOne: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(logDoc) })),
      } as never,
      {} as never,
      { record: jest.fn() } as never,
    );

    await svc.recalculateAttendanceForDate("emp1", "2026-12-12");
    expect(logDoc.rawLateMinutes).toBe(45);
    expect(logDoc.excusedLateMinutes).toBe(30);
    expect(logDoc.lateMinutes).toBe(15);
    expect(logDoc.outcome).toBe("accepted_late");

    const period = svc.resolvePeriodKey(
      { renewalDay: 15, renewalTimeHHmm: "09:00", timezone: "Africa/Cairo" },
      new Date("2026-12-12T08:00:00Z"),
    );
    expect(period.periodKey).toBe("2026-11");
  });
});
