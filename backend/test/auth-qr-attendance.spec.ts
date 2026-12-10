import { ForbiddenException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { AudienceGuard } from "../src/auth/audience.guard";
import { AuthService } from "../src/auth/auth.service";

describe("Security & Concurrency Integration/Unit Suite", () => {
  const config = new ConfigService({
    JWT_ACCESS_SECRET: "test_access_secret_123456",
    JWT_REFRESH_SECRET: "test_refresh_secret_123456",
  });
  const jwt = new JwtService({});

  it("AudienceGuard blocks mobile_attendance token from web_admin routes", () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(["web_admin"]),
    } as never;
    const guard = new AudienceGuard(reflector);
    const ctx = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ user: { aud: "mobile_attendance", roleId: "hr" } }),
      }),
    } as never;

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it("Mobile login rejects CEO and attendanceRequired=false board members, allows admin/hr employees", async () => {
    const hash = await bcrypt.hash("Staff@2026", 10);
    const makeUser = (overrides: Record<string, unknown>) => ({
      _id: "u1",
      email: "user@hra.academy",
      code: "EMP-1001",
      passwordHash: hash,
      fullName: "Test User",
      roleId: "hr",
      branchId: "br_cairo",
      departmentId: "hr",
      workMode: "office",
      dashboardRoute: "/admin/people/dashboard",
      permissions: [],
      isActive: true,
      attendanceRequired: true,
      webRefreshTokenHash: null,
      mobileRefreshTokenHash: null,
      save: jest.fn().mockResolvedValue(undefined),
      ...overrides,
    });

    let currentDoc = makeUser({ roleId: "ceo", attendanceRequired: false });
    const userModel = {
      findOne: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(currentDoc) })),
    } as never;
    const branchModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null) })),
    } as never;
    const deptModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          shiftStartHHmm: "00:00",
          shiftEndHHmm: "23:59",
          graceMinutes: 1440,
        }),
      })),
    } as never;
    const logModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null), exec: jest.fn().mockResolvedValue(null) })),
      create: jest.fn().mockResolvedValue({}),
    } as never;
    const auth = new AuthService(userModel, branchModel, deptModel, logModel, jwt, config);

    await expect(auth.mobileLogin("CEO-0001", "Staff@2026")).rejects.toThrow(
      ForbiddenException,
    );

    // Board member with roleId="admin" and attendanceRequired=false -> rejected
    currentDoc = makeUser({ roleId: "admin", attendanceRequired: false });
    await expect(auth.mobileLogin("EMP-1001", "Staff@2026")).rejects.toThrow(
      ForbiddenException,
    );

    // Regular admin employee with attendanceRequired=true -> allowed
    currentDoc = makeUser({ roleId: "admin", attendanceRequired: true });
    const res = await auth.mobileLogin("EMP-1001", "Staff@2026");
    expect(res.accessToken).toBeTruthy();
    expect(currentDoc.mobileRefreshTokenHash).toBeTruthy();
    expect(currentDoc.webRefreshTokenHash).toBeNull();
  });

  it("Web & Mobile refresh tokens are strictly independent", async () => {
    const hash = await bcrypt.hash("Staff@2026", 10);
    const doc = {
      _id: "u_indep",
      email: "sara@hra.academy",
      code: "EMP-1001",
      passwordHash: hash,
      fullName: "Sara",
      roleId: "hr",
      branchId: "br_cairo",
      departmentId: "hr",
      workMode: "office",
      dashboardRoute: "/admin/people/dashboard",
      permissions: [],
      isActive: true,
      attendanceRequired: true,
      refreshTokenHash: null,
      webRefreshTokenHash: null as string | null,
      mobileRefreshTokenHash: null as string | null,
      save: jest.fn().mockResolvedValue(undefined),
    };

    const userModel = {
      findOne: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(doc) })),
      findById: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(doc) })),
    } as never;
    const branchModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null) })),
    } as never;
    const deptModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          shiftStartHHmm: "00:00",
          shiftEndHHmm: "23:59",
          graceMinutes: 1440,
        }),
      })),
    } as never;
    const logModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null), exec: jest.fn().mockResolvedValue(null) })),
      create: jest.fn().mockResolvedValue({}),
    } as never;
    const auth = new AuthService(userModel, branchModel, deptModel, logModel, jwt, config);

    const webRes = await auth.login("sara@hra.academy", "Staff@2026");
    const firstWebHash = doc.webRefreshTokenHash;
    expect(firstWebHash).toBeTruthy();

    const mobileRes = await auth.mobileLogin("EMP-1001", "Staff@2026");
    expect(doc.mobileRefreshTokenHash).toBeTruthy();
    // Mobile login must NOT overwrite webRefreshTokenHash
    expect(doc.webRefreshTokenHash).toBe(firstWebHash);

    // Refreshing web session still works and does not touch mobileRefreshTokenHash
    const mobileHashBefore = doc.mobileRefreshTokenHash;
    const webRefreshed = await auth.refresh(webRes.refreshToken, "web_admin");
    expect(webRefreshed.accessToken).toBeTruthy();
    expect(doc.mobileRefreshTokenHash).toBe(mobileHashBefore);

    // Using mobile refresh token on web_admin endpoint fails
    await expect(
      auth.refresh(mobileRes.refreshToken, "web_admin"),
    ).rejects.toThrow(ForbiddenException);
  });

  it("Employee login verifies branchId and departmentId membership", async () => {
    const hash = await bcrypt.hash("Staff@2026", 10);
    const doc = {
      _id: "u1",
      email: "sara@hra.academy",
      code: "EMP-1001",
      passwordHash: hash,
      fullName: "Sara",
      roleId: "hr",
      branchId: "br_cairo",
      departmentId: "hr",
      workMode: "office",
      dashboardRoute: "/admin/people/dashboard",
      permissions: [],
      isActive: true,
      attendanceRequired: true,
      refreshTokenHash: null,
      webRefreshTokenHash: null,
      mobileRefreshTokenHash: null,
      save: jest.fn().mockResolvedValue(undefined),
    };

    const userModel = {
      findOne: jest.fn(() => ({ exec: jest.fn().mockResolvedValue(doc) })),
    } as never;
    const branchModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          branchId: "br_cairo",
          type: "physical",
          timezone: "Africa/Cairo",
          lat: 30.06896,
          lng: 31.35229,
          radiusMeters: 150,
          allowedIps: ["197.55.120.42"],
        }),
      })),
    } as never;
    const deptModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          departmentId: "hr",
          shiftStartHHmm: "00:00",
          shiftEndHHmm: "23:59",
          graceMinutes: 1440,
        }),
      })),
    } as never;
    const logModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null), exec: jest.fn().mockResolvedValue(null) })),
      create: jest.fn().mockResolvedValue({}),
    } as never;
    const auth = new AuthService(userModel, branchModel, deptModel, logModel, jwt, config);

    await expect(
      auth.login("sara@hra.academy", "Staff@2026", "br_alex", "hr", "197.55.120.42", 30.06896, 31.35229),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      auth.login("sara@hra.academy", "Staff@2026", "br_cairo", "finance", "197.55.120.42", 30.06896, 31.35229),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      auth.login("sara@hra.academy", "Staff@2026", "br_cairo", "hr", "10.0.0.99", 30.06896, 31.35229),
    ).rejects.toThrow(ForbiddenException);

    // Outside GPS radius -> rejected even with valid office IP
    await expect(
      auth.login("sara@hra.academy", "Staff@2026", "br_cairo", "hr", "197.55.120.42", 30.5, 31.5),
    ).rejects.toThrow(ForbiddenException);

    const ok = await auth.login("EMP-1001", "Staff@2026", "br_cairo", "hr", "197.55.120.42", 30.06896, 31.35229);
    expect(ok.accessToken).toBeTruthy();

    // Early check-in before shiftStart - earlyCheckInMinutes -> rejected
    const earlyDeptModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          departmentId: "hr",
          shiftStartHHmm: "23:59",
          shiftEndHHmm: "23:59",
          earlyCheckInMinutes: 0,
          graceMinutes: 10,
        }),
      })),
    } as never;
    const earlyAuth = new AuthService(userModel, branchModel, earlyDeptModel, logModel, jwt, config);
    await expect(
      earlyAuth.login("EMP-1001", "Staff@2026", "br_cairo", "hr", "197.55.120.42", 30.06896, 31.35229),
    ).rejects.toThrow(ForbiddenException);
  });
});
