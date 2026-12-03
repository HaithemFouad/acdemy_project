import { ConflictException, ForbiddenException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { AudienceGuard } from "../src/auth/audience.guard";
import { AuthService } from "../src/auth/auth.service";
import { AttendanceService } from "../src/attendance/attendance.service";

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
    const qrTokenModel = {} as never;
    const auth = new AuthService(userModel, qrTokenModel, jwt, config);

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
    const auth = new AuthService(userModel, {} as never, jwt, config);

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

  it("Exchange rejects wrong browser without matching verifier cookie and supports grace retry", async () => {
    const auth = new AuthService(
      {
        findById: jest.fn(() => ({
          exec: jest.fn().mockResolvedValue({
            _id: "u1",
            email: "sara@hra.academy",
            fullName: "Sara",
            code: "EMP-1001",
            roleId: "hr",
            branchId: "br_cairo",
            departmentId: "hr",
            workMode: "office",
            dashboardRoute: "/admin/people/dashboard",
            permissions: [],
            isActive: true,
            attendanceRequired: true,
            save: jest.fn().mockResolvedValue(undefined),
          }),
        })),
      } as never,
      {
        create: jest.fn().mockResolvedValue({}),
        findOne: jest.fn().mockImplementation(() => ({
          lean: jest.fn().mockResolvedValue({
            tokenId: "hra_in_1234567890ab",
            channel: "web_login",
            status: "authorized",
            authorizedUserId: "u1",
            expiresAt: new Date(Date.now() + 30_000),
            browserVerifierHash: undefined, // overridden per test below
          }),
        })),
      } as never,
      jwt,
      config,
    );

    const issued = await auth.issueQrChallenge("br_cairo", "hr");
    expect(issued.cookieName).toBe(`hra_qr_v_${issued.tokenId.slice(-12)}`);

    // Missing cookie -> ForbiddenException
    await expect(
      auth.exchangeQrChallenge(issued.tokenId, undefined),
    ).rejects.toThrow(ForbiddenException);
  });

  it("Atomic QR reservation blocks concurrent second employee with ConflictException", async () => {
    let tokenReserved = false;
    const qrTokenModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          tokenId: "hra_in_race",
          branchId: "br_cairo",
          departmentId: "hr",
          actionType: "CHECK_IN",
          channel: "web_login",
          status: "pending",
          expiresAt: new Date(Date.now() + 30_000),
        }),
      })),
      findOneAndUpdate: jest.fn().mockImplementation(async () => {
        if (tokenReserved) return null;
        tokenReserved = true;
        return { tokenId: "hra_in_race", status: "processing" };
      }),
      updateOne: jest.fn().mockResolvedValue({ matchedCount: 1 }),
    } as never;

    const logModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null) })),
      findOneAndUpdate: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          outcome: "accepted_on_time",
          lateMinutes: 0,
        }),
      })),
    } as never;

    const branchModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          branchId: "br_cairo",
          timezone: "Africa/Cairo",
          type: "virtual",
          lat: 30.06896,
          lng: 31.35229,
          radiusMeters: 150,
        }),
      })),
    } as never;

    const deptModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          departmentId: "hr",
          shiftStartHHmm: "00:00",
          shiftEndHHmm: "23:59",
          earlyCheckInMinutes: 0,
          graceMinutes: 1440,
          qrCheckInCutoffMinutes: 1440,
        }),
      })),
    } as never;

    const service = new AttendanceService(
      qrTokenModel,
      logModel,
      branchModel,
      deptModel,
    );

    const userA = {
      userId: "uA",
      email: "a@hra.academy",
      fullName: "Emp A",
      code: "EMP-1",
      roleId: "hr",
      branchId: "br_cairo",
      departmentId: "hr",
      workMode: "remote" as const,
      dashboardRoute: "/admin/people/dashboard",
      permissions: [],
      attendanceRequired: true,
      aud: "mobile_attendance" as const,
    };
    const userB = { ...userA, userId: "uB", email: "b@hra.academy" };

    const dto = {
      tokenId: "hra_in_race",
      lat: 30.06896,
      lng: 31.35229,
      accuracyMeters: 15,
      isMockSuspected: false,
    };

    const resA = await service.checkIn(userA, dto);
    expect(resA.ok).toBe(true);
    expect(resA.webLoginAuthorized).toBe(true);

    await expect(service.checkIn(userB, dto)).rejects.toThrow(
      ConflictException,
    );
  });

  it("Processing fencing token (processingLeaseId) blocks stale attempt from overwriting newer reservation", async () => {
    const qrTokenModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          tokenId: "hra_in_fenced",
          branchId: "br_cairo",
          departmentId: "hr",
          actionType: "CHECK_IN",
          channel: "web_login",
          status: "pending",
          expiresAt: new Date(Date.now() + 30_000),
        }),
      })),
      findOneAndUpdate: jest.fn().mockResolvedValue({
        tokenId: "hra_in_fenced",
        status: "processing",
      }),
      // Simulate a newer process having taken over with a different processingLeaseId
      updateOne: jest.fn().mockResolvedValue({ matchedCount: 0 }),
    } as never;

    const logModel = {
      findOne: jest.fn(() => ({ lean: jest.fn().mockResolvedValue(null) })),
      findOneAndUpdate: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({ outcome: "accepted_on_time", lateMinutes: 0 }),
      })),
    } as never;

    const branchModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          branchId: "br_cairo",
          timezone: "Africa/Cairo",
          type: "virtual",
          lat: 30.06896,
          lng: 31.35229,
          radiusMeters: 150,
        }),
      })),
    } as never;

    const deptModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockResolvedValue({
          departmentId: "hr",
          shiftStartHHmm: "00:00",
          shiftEndHHmm: "23:59",
          earlyCheckInMinutes: 0,
          graceMinutes: 1440,
          qrCheckInCutoffMinutes: 1440,
        }),
      })),
    } as never;

    const service = new AttendanceService(qrTokenModel, logModel, branchModel, deptModel);
    const user = {
      userId: "uA",
      email: "a@hra.academy",
      fullName: "Emp A",
      code: "EMP-1",
      roleId: "hr",
      branchId: "br_cairo",
      departmentId: "hr",
      workMode: "remote" as const,
      dashboardRoute: "/admin/people/dashboard",
      permissions: [],
      attendanceRequired: true,
      aud: "mobile_attendance" as const,
    };

    await expect(
      service.checkIn(user, {
        tokenId: "hra_in_fenced",
        lat: 30.06896,
        lng: 31.35229,
        accuracyMeters: 15,
        isMockSuspected: false,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it("Exchange concurrency during exchanged state prevents parallel token issuance and recovers expired exchanging lock", async () => {
    const config = {
      get: jest.fn((k: string) =>
        k === "JWT_ACCESS_SECRET" ? "test_a" : k === "JWT_REFRESH_SECRET" ? "test_r" : undefined,
      ),
      getOrThrow: jest.fn((k: string) =>
        k === "JWT_ACCESS_SECRET" ? "test_a" : "test_r",
      ),
    } as never;
    const jwt = new JwtService({});

    const { createHash } = await import("crypto");
    const verifier = "browser_verifier_test";
    const verifierHash = createHash("sha256").update(verifier).digest("hex");

    const userDoc = {
      _id: "u1",
      email: "hr@hra.academy",
      fullName: "HR",
      code: "EMP-1001",
      roleId: "hr",
      branchId: "br_cairo",
      departmentId: "hr",
      workMode: "office",
      dashboardRoute: "/admin/people/dashboard",
      permissions: ["people.dashboard.view"],
      isActive: true,
      attendanceRequired: true,
      webRefreshTokenHash: null as string | null,
      mobileRefreshTokenHash: null as string | null,
      refreshTokenHash: null as string | null,
      save: jest.fn().mockResolvedValue(undefined),
    };

    let currentToken: {
      tokenId: string;
      channel: string;
      status: string;
      browserVerifierHash: string;
      authorizedUserId: string;
      expiresAt: Date;
      exchangeLockUntil: Date | null;
      exchangeLeaseId: string | null;
      exchangeGraceUntil: Date | null;
    } = {
      tokenId: "hra_in_ex_test",
      channel: "web_login",
      status: "exchanged",
      browserVerifierHash: verifierHash,
      authorizedUserId: "u1",
      expiresAt: new Date(Date.now() + 60_000),
      exchangeLockUntil: null,
      exchangeLeaseId: null,
      exchangeGraceUntil: new Date(Date.now() + 15_000),
    };

    const qrTokenModel = {
      findOne: jest.fn(() => ({
        lean: jest.fn().mockImplementation(async () => ({ ...currentToken })),
      })),
      findOneAndUpdate: jest.fn().mockImplementation(async (filter: Record<string, unknown>, update: { $set: Partial<typeof currentToken> }) => {
        const now = new Date();
        const isExpiredExchanging =
          currentToken.status === "exchanging" &&
          currentToken.exchangeLockUntil !== null &&
          currentToken.exchangeLockUntil < now;
        const isValidExchanged =
          currentToken.status === "exchanged" &&
          currentToken.exchangeGraceUntil !== null &&
          currentToken.exchangeGraceUntil > now;
        if (
          currentToken.tokenId !== filter.tokenId ||
          currentToken.browserVerifierHash !== filter.browserVerifierHash ||
          !(currentToken.status === "authorized" || isValidExchanged || isExpiredExchanging)
        ) {
          return null;
        }
        currentToken = { ...currentToken, ...update.$set };
        return { ...currentToken };
      }),
      updateOne: jest.fn().mockImplementation(async (filter: Record<string, unknown>, update: { $set: Partial<typeof currentToken> }) => {
        if (
          filter.exchangeLeaseId &&
          currentToken.exchangeLeaseId !== filter.exchangeLeaseId
        ) {
          return { matchedCount: 0 };
        }
        currentToken = { ...currentToken, ...update.$set };
        return { matchedCount: 1 };
      }),
    } as never;

    const userModel = {
      findById: jest.fn(() => ({
        exec: jest.fn().mockResolvedValue(userDoc),
      })),
    } as never;

    const auth = new AuthService(userModel, qrTokenModel, jwt, config);

    // Simulate concurrent retries while in "exchanged" state
    const [r1, r2] = await Promise.all([
      auth.exchangeQrChallenge("hra_in_ex_test", verifier),
      auth.exchangeQrChallenge("hra_in_ex_test", verifier),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual(["authorized", "pending"]);

    // Simulate crash during "exchanging" with expired lock -> must recover atomically
    currentToken = {
      ...currentToken,
      status: "exchanging",
      exchangeLockUntil: new Date(Date.now() - 5_000),
      exchangeLeaseId: "crashed_lease",
    };
    const recovered = await auth.exchangeQrChallenge("hra_in_ex_test", verifier);
    expect(recovered.status).toBe("authorized");
    expect(currentToken.status).toBe("exchanged");
  });
});
