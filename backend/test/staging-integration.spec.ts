import { ValidationPipe } from "@nestjs/common";
import { getConnectionToken } from "@nestjs/mongoose";
import { Test } from "@nestjs/testing";
import * as bcrypt from "bcryptjs";
import * as cookieParser from "cookie-parser";
import type { Connection } from "mongoose";
import { AppModule } from "../src/app.module";

const STAGING_DB_URI = "mongodb://127.0.0.1:27017/hra_staging_verify_2026";

describe("Phase 3 — Isolated Staging MongoDB & HTTP Integration Suite", () => {
  let baseUrl = "";
  let connection: Connection;
  let closeApp: () => Promise<void>;

  let ceoToken = "";
  let hrToken = "";
  let assistToken = "";
  let csViewOnlyToken = "";
  let csEmpId = "";
  let legacyUserId = "";
  let createdAssignmentId = "";

  async function api(
    path: string,
    options: { method?: string; token?: string; body?: unknown } = {},
  ) {
    const res = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? "GET",
      headers: {
        ...(options.body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: res.status, json };
  }

  beforeAll(async () => {
    process.env.MONGODB_URI = STAGING_DB_URI;
    process.env.JWT_ACCESS_SECRET =
      process.env.JWT_ACCESS_SECRET || "staging-access-secret-2026";
    process.env.JWT_REFRESH_SECRET =
      process.env.JWT_REFRESH_SECRET || "staging-refresh-secret-2026";
    process.env.NODE_ENV = "test";

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: false,
      }),
    );
    await app.init();
    await app.listen(0, "127.0.0.1");
    const addr = app.getHttpServer().address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;
    connection = app.get<Connection>(getConnectionToken());
    closeApp = () => app.close();

    // Ensure clean staging DB before starting
    await connection.dropDatabase();
    // Re-run seed/migrations on clean staging DB by inserting required test fixtures
    const hash = await bcrypt.hash("Staff@2026", 10);
    const ceoHash = await bcrypt.hash("CeoAcademy@2026", 10);

    await connection.collection("branches").insertMany([
      {
        branchId: "br_cairo",
        nameAr: "فرع القاهرة",
        timezone: "Africa/Cairo",
        type: "physical",
        lat: 30.06896,
        lng: 31.35229,
        radiusMeters: 150,
      },
      {
        branchId: "br_damietta",
        nameAr: "فرع دمياط",
        timezone: "Africa/Cairo",
        type: "physical",
        lat: 31.4368,
        lng: 31.667,
        radiusMeters: 150,
      },
      {
        branchId: "br_online",
        nameAr: "عن بُعد",
        timezone: "Africa/Cairo",
        type: "virtual",
        lat: 30.06896,
        lng: 31.35229,
        radiusMeters: 0,
      },
    ]);

    await connection.collection("departments").insertMany([
      {
        departmentId: "hr",
        nameAr: "الموارد البشرية",
        nameEn: "Human Resources",
        branchId: "br_online",
        shiftStartHHmm: "00:00",
        shiftEndHHmm: "23:59",
        earlyCheckInMinutes: 0,
        graceMinutes: 1440,
        qrCheckInCutoffMinutes: 1440,
      },
      {
        departmentId: "finance",
        nameAr: "المالية والحسابات",
        nameEn: "Accounting",
        branchId: "br_online",
        shiftStartHHmm: "00:00",
        shiftEndHHmm: "23:59",
        earlyCheckInMinutes: 0,
        graceMinutes: 1440,
        qrCheckInCutoffMinutes: 1440,
      },
      {
        departmentId: "cs",
        nameAr: "خدمة العملاء",
        nameEn: "Customer Service",
        branchId: "br_online",
        shiftStartHHmm: "23:58",
        shiftEndHHmm: "23:59",
        earlyCheckInMinutes: 0,
        graceMinutes: 0,
        qrCheckInCutoffMinutes: 15,
      },
      {
        departmentId: "tech",
        nameAr: "التقنية",
        nameEn: "Technical",
        branchId: "br_online",
        shiftStartHHmm: "00:00",
        shiftEndHHmm: "23:59",
        earlyCheckInMinutes: 0,
        graceMinutes: 1440,
        qrCheckInCutoffMinutes: 1440,
      },
    ]);

    const insertedUsers = await connection.collection("users").insertMany([
      {
        email: "ceo@staging.test",
        passwordHash: ceoHash,
        fullName: "CEO Staging",
        code: "CEO-0001",
        roleId: "ceo",
        branchId: "br_cairo",
        departmentId: "hr",
        workMode: "remote",
        dashboardRoute: "/admin/overview",
        permissions: ["*"],
        isActive: true,
        attendanceRequired: false,
      },
      {
        email: "hr@staging.test",
        passwordHash: hash,
        fullName: "HR Staging",
        code: "H-HS-1",
        roleId: "hr",
        branchId: "br_online",
        departmentId: "hr",
        workMode: "remote",
        dashboardRoute: "/admin/people/dashboard",
        permissions: ["people.dashboard.view"],
        isActive: true,
        attendanceRequired: false,
      },
      {
        email: "assist@staging.test",
        passwordHash: hash,
        fullName: "Assist Staging",
        code: "EMP-9999",
        roleId: "assist",
        branchId: "br_online",
        departmentId: "tech",
        workMode: "remote",
        dashboardRoute: "/admin/workspace/daily-report",
        permissions: ["people.attendance.view", "workspace.tasks.view"],
        isActive: true,
        attendanceRequired: false,
      },
      {
        email: "cs@staging.test",
        passwordHash: hash,
        fullName: "CS Staging",
        code: "C-CS-1",
        roleId: "cs",
        branchId: "br_online",
        departmentId: "cs",
        workMode: "remote",
        dashboardRoute: "/admin/customer-service/dashboard",
        permissions: ["people.leaves.view", "people.after_hours.view"],
        isActive: true,
        attendanceRequired: true,
      },
    ]);

    legacyUserId = String(insertedUsers.insertedIds[2]);
    csEmpId = String(insertedUsers.insertedIds[3]);

    // Legacy historical leave record
    await connection.collection("leave_requests").insertOne({
      employeeId: legacyUserId,
      employeeName: "Assist Staging",
      employeeCode: "EMP-9999",
      departmentName: "التقنية",
      personKind: "employee",
      leaveType: "annual",
      startDate: "2025-05-01",
      endDate: "2025-05-03",
      days: 3,
      status: "approved",
      reason: "Legacy record",
    });

    // Sync mongoose indexes across all models
    await Promise.all(
      Object.values(connection.models).map((m) => m.syncIndexes()),
    );

    const ceoLogin = await api("/auth/login", {
      method: "POST",
      body: { email: "ceo@staging.test", password: "CeoAcademy@2026" },
    });
    ceoToken = String(ceoLogin.json.accessToken ?? "");

    const hrLogin = await api("/auth/login", {
      method: "POST",
      body: { email: "hr@staging.test", password: "Staff@2026" },
    });
    hrToken = String(hrLogin.json.accessToken ?? "");

    const assistLogin = await api("/auth/login", {
      method: "POST",
      body: { email: "assist@staging.test", password: "Staff@2026" },
    });
    assistToken = String(assistLogin.json.accessToken ?? "");
    csViewOnlyToken = assistToken;
  }, 30000);

  afterAll(async () => {
    if (connection) {
      await connection.dropDatabase();
    }
    if (closeApp) {
      await closeApp();
    }
  });

  it("verifies MongoDB collections and unique/compound indexes", async () => {
    const userIndexes = await connection.collection("users").indexes();
    expect(userIndexes.some((i) => i.key?.code === 1 && i.unique)).toBe(true);

    const lbIndexes = await connection.collection("leave_balances").indexes();
    expect(
      lbIndexes.some(
        (i) =>
          i.key?.employeeId === 1 &&
          i.key?.leaveType === 1 &&
          i.key?.year === 1 &&
          i.unique,
      ),
    ).toBe(true);

    const lateIndexes = await connection
      .collection("monthly_late_allowances")
      .indexes();
    expect(
      lateIndexes.some(
        (i) => i.key?.employeeId === 1 && i.key?.periodKey === 1 && i.unique,
      ),
    ).toBe(true);

    const attIndexes = await connection.collection("attendance_logs").indexes();
    expect(
      attIndexes.some(
        (i) => i.key?.employeeId === 1 && i.key?.dateKey === 1 && i.unique,
      ),
    ).toBe(true);
  });

  it("tests simultaneous employee creation with identical initials & real E11000 collision handling", async () => {
    const results = await Promise.all([
      api("/employees", {
        method: "POST",
        token: ceoToken,
        body: {
          fullName: "هيثم فؤاد عبد الله",
          firstNameEn: "Haithem",
          secondNameEn: "Fouad",
          thirdNameEn: "Abdallah",
          email: "sim1@staging.test",
          branchId: "br_cairo",
          departmentId: "finance",
          roleId: "accountant",
          workMode: "office",
          sendOnboardingEmail: false,
        },
      }),
      api("/employees", {
        method: "POST",
        token: ceoToken,
        body: {
          fullName: "هيثم فؤاد عبد الله",
          firstNameEn: "Haithem",
          secondNameEn: "Fouad",
          thirdNameEn: "Abdallah",
          email: "sim2@staging.test",
          branchId: "br_cairo",
          departmentId: "finance",
          roleId: "accountant",
          workMode: "office",
          sendOnboardingEmail: false,
        },
      }),
      api("/employees", {
        method: "POST",
        token: ceoToken,
        body: {
          fullName: "هيثم فؤاد عبد الله",
          firstNameEn: "Haithem",
          secondNameEn: "Fouad",
          thirdNameEn: "Abdallah",
          email: "sim3@staging.test",
          branchId: "br_cairo",
          departmentId: "finance",
          roleId: "accountant",
          workMode: "office",
          sendOnboardingEmail: false,
        },
      }),
    ]);

    expect(results.every((r) => r.status === 201)).toBe(true);
    const codes = results
      .map((r) => (r.json.employee as { code: string }).code)
      .sort();
    expect(codes).toEqual(["A-HFA-861", "A-HFA-861-2", "A-HFA-861-3"]);

    // Verify direct MongoDB E11000 enforcement
    await expect(
      connection.collection("users").insertOne({
        email: "dup@staging.test",
        passwordHash: "x",
        fullName: "Dup",
        code: "A-HFA-861",
      }),
    ).rejects.toThrow(/E11000/);
  });

  it("tests simultaneous leave requests against the same casual balance (7 days)", async () => {
    // 5 + 5 = 10 > 7: one should succeed (201) or both sequentially check pending; at least one must be rejected or approved <= 7
    const [r1, r2] = await Promise.all([
      api("/leaves/my", {
        method: "POST",
        token: assistToken,
        body: {
          leaveType: "casual",
          startDate: "2026-12-01",
          endDate: "2026-12-05",
          reason: "Test 1",
        },
      }),
      api("/leaves/my", {
        method: "POST",
        token: assistToken,
        body: {
          leaveType: "casual",
          startDate: "2026-12-06",
          endDate: "2026-12-10",
          reason: "Test 2",
        },
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    // Either [201, 400] (caught at pending check) or if both raced into pending, decideRequests must reject the 2nd!
    const createdIds = [r1, r2]
      .filter((r) => r.status === 201)
      .map((r) => (r.json.item as { id: string }).id);
    expect(createdIds.length).toBeGreaterThanOrEqual(1);
    if (createdIds.length === 2) {
      const dec1 = await api("/leaves/decide", {
        method: "PATCH",
        token: hrToken,
        body: { ids: [createdIds[0]], status: "approved" },
      });
      expect(dec1.status).toBe(200);
      const dec2 = await api("/leaves/decide", {
        method: "PATCH",
        token: hrToken,
        body: { ids: [createdIds[1]], status: "approved" },
      });
      expect(dec2.status).toBe(400);
    } else {
      expect(statuses).toEqual([201, 400]);
    }
  });

  it("tests simultaneous temporary branch assignments & CEO-only approval", async () => {
    const [a1, a2] = await Promise.all([
      api("/branch-assignments", {
        method: "POST",
        token: ceoToken,
        body: {
          employeeId: legacyUserId,
          targetBranchId: "br_damietta",
          startDate: "2026-12-20",
          endDate: "2026-12-25",
          reason: "Coverage 1",
        },
      }),
      api("/branch-assignments", {
        method: "POST",
        token: ceoToken,
        body: {
          employeeId: legacyUserId,
          targetBranchId: "br_damietta",
          startDate: "2026-12-22",
          endDate: "2026-12-26",
          reason: "Coverage 2",
        },
      }),
    ]);

    expect([a1.status, a2.status].sort()).toEqual([201, 409]);
    createdAssignmentId = String(
      (a1.status === 201 ? a1.json.id : a2.json.id) ?? "",
    );

    // Non-CEO (HR) cannot approve -> 403
    const hrDecide = await api(`/branch-assignments/${createdAssignmentId}/decide`, {
      method: "PATCH",
      token: hrToken,
      body: { status: "approved" },
    });
    expect(hrDecide.status).toBe(403);

    // CEO approves -> 200
    const ceoDecide = await api(`/branch-assignments/${createdAssignmentId}/decide`, {
      method: "PATCH",
      token: ceoToken,
      body: { status: "approved" },
    });
    expect(ceoDecide.status).toBe(200);
  });

  it("enforces HTTP RBAC restrictions against assist and view-only roles", async () => {
    const rAfter = await api("/after-hours", {
      method: "POST",
      token: assistToken,
      body: {
        employeeId: csEmpId,
        validFrom: new Date(Date.now() - 60000).toISOString(),
        validTo: new Date(Date.now() + 3600000).toISOString(),
      },
    });
    expect(rAfter.status).toBe(403);

    const rLateCfg = await api("/late-permissions/config", {
      method: "PATCH",
      token: csViewOnlyToken,
      body: { renewalDay: 5, renewalTimeHHmm: "08:00" },
    });
    expect(rLateCfg.status).toBe(403);
  });

  it("tests after-hours login, JWT refresh, logout without attendance creation, and audit log", async () => {
    // 1. Without permission -> 403
    const denied = await api("/auth/login", {
      method: "POST",
      body: { email: "cs@staging.test", password: "Staff@2026" },
    });
    expect(denied.status).toBe(403);

    // 2. HR grants after-hours permission
    const granted = await api("/after-hours", {
      method: "POST",
      token: hrToken,
      body: {
        employeeId: csEmpId,
        validFrom: new Date(Date.now() - 60_000).toISOString(),
        validTo: new Date(Date.now() + 3600_000).toISOString(),
        reason: "Staging verify",
      },
    });
    expect(granted.status).toBe(201);

    // 3. Login succeeds with afterHoursSession=true and NO attendance_logs created
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "cs@staging.test",
        password: "Staff@2026",
      }),
    });
    expect(loginRes.status).toBe(201);
    const loginJson = (await loginRes.json()) as {
      accessToken: string;
      user: { afterHoursSession?: boolean };
    };
    expect(loginJson.user.afterHoursSession).toBe(true);

    const cookies = loginRes.headers.get("set-cookie") ?? "";
    const refreshMatch = cookies.match(/hra_refresh_token=([^;]+)/);
    const refreshTok = refreshMatch ? refreshMatch[1] : "";
    expect(refreshTok).toBeTruthy();

    // 4. Refresh preserves afterHoursSession=true
    const refreshed = await api("/auth/refresh", {
      method: "POST",
      body: { refreshToken: refreshTok },
    });
    expect(refreshed.status).toBe(201);
    expect((refreshed.json.user as { afterHoursSession?: boolean }).afterHoursSession).toBe(
      true,
    );

    // 5. Logout succeeds without touching attendance_logs
    const newAccess = String(refreshed.json.accessToken);
    const logoutRes = await api("/auth/logout", {
      method: "POST",
      token: newAccess,
    });
    expect(logoutRes.status).toBe(201);

    const attCount = await connection
      .collection("attendance_logs")
      .countDocuments({ employeeId: csEmpId });
    expect(attCount).toBe(0);

    const auditRow = await connection
      .collection("login_audit_logs")
      .findOne({ employeeId: csEmpId, mode: "after_hours_permission" });
    expect(auditRow?.attendanceTouched).toBe(false);
  });

  it("tests direct attendance check-in with approved late permission & legacy preservation", async () => {
    // Update CS shift to 00:00..23:59 with 1440 cutoff for direct check-in verification
    await connection.collection("departments").updateOne(
      { departmentId: "cs" },
      {
        $set: {
          shiftStartHHmm: "00:00",
          shiftEndHHmm: "23:59",
          qrCheckInCutoffMinutes: 1440,
        },
      },
    );

    // Login normally as CS user
    const login = await api("/auth/login", {
      method: "POST",
      body: { email: "cs@staging.test", password: "Staff@2026" },
    });
    const csToken = String(login.json.accessToken);

    // Delete auto-login attendance log so we can test direct POST /attendance/check-in cleanly
    await connection
      .collection("attendance_logs")
      .deleteMany({ employeeId: csEmpId });

    const todayKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
    }).format(new Date());

    // Submit 30-min late permission -> auto-approved
    const lateRes = await api("/late-permissions/my", {
      method: "POST",
      token: csToken,
      body: { dateKey: todayKey, requestedMinutes: 30, reason: "Traffic" },
    });
    expect(lateRes.status).toBe(201);
    expect(lateRes.json.remainingMinutes).toBe(90);

    // Direct check-in
    const checkIn = await api("/attendance/check-in", {
      method: "POST",
      token: csToken,
      body: { lat: 30, lng: 31, accuracyMeters: 10 },
    });
    expect(checkIn.status).toBe(201);

    const savedLog = await connection
      .collection("attendance_logs")
      .findOne({ employeeId: csEmpId, dateKey: todayKey });
    expect(savedLog?.excusedLateMinutes).toBe(30);
    expect(savedLog?.lateMinutes).toBe(
      Math.max(0, (savedLog?.rawLateMinutes as number) - 30),
    );

    // Verify legacy employee code and legacy annual leave record remain unchanged
    const legacyUser = await connection
      .collection("users")
      .findOne({ email: "assist@staging.test" });
    expect(legacyUser?.code).toBe("EMP-9999");

    const legacyLeave = await connection
      .collection("leave_requests")
      .findOne({ employeeCode: "EMP-9999", leaveType: "annual" });
    expect(legacyLeave?.days).toBe(3);
  });
});
