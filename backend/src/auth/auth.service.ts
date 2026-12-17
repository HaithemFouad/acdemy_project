import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { InjectModel } from "@nestjs/mongoose";
import * as bcrypt from "bcryptjs";
import { Model } from "mongoose";
import { AfterHoursService } from "../after-hours/after-hours.service";
import { BranchAssignmentsService } from "../branch-assignments/branch-assignments.service";
import { LatePermissionsService } from "../late-permissions/late-permissions.service";
import {
  AttendanceLog,
  AttendanceLogDocument,
} from "../schemas/attendance-log.schema";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { TokenAudience } from "./audience.guard";
import type { JwtPayload } from "./jwt.strategy";

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Branch.name)
    private readonly branchModel: Model<BranchDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
    @InjectModel(AttendanceLog.name)
    private readonly logModel: Model<AttendanceLogDocument>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Optional()
    private readonly branchAssignmentsService?: BranchAssignmentsService,
    @Optional()
    private readonly afterHoursService?: AfterHoursService,
    @Optional()
    private readonly latePermissionsService?: LatePermissionsService,
  ) {}

  async login(
    emailOrCode: string,
    password: string,
    branchId?: string,
    departmentId?: string,
    clientIp?: string,
    lat?: number,
    lng?: number,
  ) {
    const raw = emailOrCode.trim();
    const query = raw.includes("@")
      ? { email: raw.toLowerCase() }
      : { code: raw.toUpperCase() };

    const user = await this.userModel.findOne(query).exec();

    if (!user || !user.isActive) {
      throw new UnauthorizedException("بيانات الدخول غير صحيحة.");
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException("بيانات الدخول غير صحيحة.");
    }

    let afterHoursSession = false;

    if (user.roleId !== "ceo") {
      const effectiveBranchInfo = this.branchAssignmentsService
        ? await this.branchAssignmentsService.getEffectiveBranchId(
            String(user._id),
          )
        : null;
      const effectiveBranchId = effectiveBranchInfo?.branchId ?? user.branchId;

      if (branchId && branchId.trim() && effectiveBranchId !== branchId.trim()) {
        throw new ForbiddenException(
          "أنت غير مسجل في هذا الفرع. يرجى اختيار الفرع الصحيح الخاص بك.",
        );
      }
      if (
        departmentId &&
        departmentId.trim() &&
        user.departmentId !== departmentId.trim()
      ) {
        throw new ForbiddenException(
          "أنت غير مسجل في هذا القسم. يرجى اختيار القسم الصحيح الخاص بك.",
        );
      }

      const [branch, dept] = await Promise.all([
        this.branchModel.findOne({ branchId: effectiveBranchId }).lean(),
        this.deptModel.findOne({ departmentId: user.departmentId }).lean(),
      ]);

      const tz = branch?.timezone ?? "Africa/Cairo";
      const { dateKey, minutesNow } = this.getBranchTimeInfo(tz);
      const shiftStartHHmm = dept?.shiftStartHHmm ?? "11:00";
      const shiftStart = this.parseHHmm(shiftStartHHmm);
      const shiftEndHHmm = dept?.shiftEndHHmm ?? "20:00";
      const shiftEnd = this.parseHHmm(shiftEndHHmm);
      const earlyMinutes = dept?.earlyCheckInMinutes ?? 30;
      const earliestAllowed = shiftStart - earlyMinutes;
      const graceMinutes = dept?.graceMinutes ?? 10;
      const graceDeadline = shiftStart + graceMinutes;
      const approvedLateMinutes = this.latePermissionsService
        ? await this.latePermissionsService.getApprovedMinutesForDate(
            String(user._id),
            dateKey,
          )
        : 0;

      const existingLog =
        user.attendanceRequired !== false
          ? await this.logModel
              .findOne({ employeeId: String(user._id), dateKey })
              .lean()
          : null;

      const outsideRegularWindow =
        user.attendanceRequired !== false &&
        !existingLog &&
        (minutesNow < earliestAllowed || minutesNow > shiftEnd);

      if (outsideRegularWindow) {
        const afterHoursPerm = this.afterHoursService
          ? await this.afterHoursService.findActivePermission(
              String(user._id),
              new Date(),
            )
          : null;

        if (afterHoursPerm) {
          afterHoursSession = true;
          if (this.afterHoursService) {
            await this.afterHoursService.recordLoginAudit({
              employeeId: String(user._id),
              employeeName: user.fullName,
              email: user.email,
              mode: "after_hours_permission",
              permissionId: String(afterHoursPerm._id),
              ipAddress: clientIp ?? "",
              branchId: effectiveBranchId,
              attendanceTouched: false,
              note: "دخول مصرح به بعد ساعات العمل الرسمية — لم يتم تسجيل أو تعديل الحضور.",
            });
          }
        } else if (minutesNow < earliestAllowed) {
          throw new ForbiddenException(
            `لا يمكنك تسجيل الدخول قبل موعد الحضور المحدد (${shiftStartHHmm} بتوقيت ${tz === "Africa/Cairo" ? "القاهرة" : tz} — يبدأ التسجيل من الساعة ${this.formatMinutesHHmm(earliestAllowed)}).`,
          );
        } else {
          throw new ForbiddenException(
            `انتهت ساعات العمل الرسمية اليوم (نهاية الدوام ${shiftEndHHmm}). يرجى التواصل مع الموارد البشرية.`,
          );
        }
      }

      if (!afterHoursSession) {
        let distanceMeters = 0;

        if (user.workMode === "office" && branch && branch.type === "physical") {
          const allowedIps = (branch.allowedIps ?? [])
            .map((ip) => ip.trim())
            .filter(Boolean);

          if (allowedIps.length > 0) {
            const normalizedIp = (clientIp ?? "").trim();
            const ipAllowed =
              Boolean(normalizedIp) &&
              allowedIps.some((pattern) =>
                pattern.endsWith("*")
                  ? normalizedIp.startsWith(pattern.slice(0, -1))
                  : normalizedIp === pattern,
              );

            if (!ipAllowed) {
              throw new ForbiddenException(
                "لا يمكنك تسجيل الدخول من خارج شبكة الفرع (عنوان الشبكة الحالي غير مصرح به لهذا الفرع).",
              );
            }
          }

          if (lat === undefined || lng === undefined) {
            throw new ForbiddenException(
              "يرجى تفعيل صلاحية الموقع الجغرافي في المتصفح لتسجيل الدخول من مقر الفرع.",
            );
          }

          distanceMeters = this.haversineMeters(
            lat,
            lng,
            branch.lat,
            branch.lng,
          );
          if (distanceMeters > branch.radiusMeters) {
            throw new ForbiddenException(
              `أنت خارج نطاق الموقع الجغرافي للفرع (${distanceMeters}م من أصل ${branch.radiusMeters}م المسموح بها).`,
            );
          }
        }

        if (user.attendanceRequired !== false && !existingLog) {
          const rawLateMinutes = Math.max(0, minutesNow - graceDeadline);
          const lateMinutes = Math.max(0, rawLateMinutes - approvedLateMinutes);
          await this.logModel.create({
            employeeId: String(user._id),
            employeeCode: user.code,
            employeeName: user.fullName,
            branchId: effectiveBranchId,
            departmentId: user.departmentId,
            dateKey,
            checkInAt: new Date(),
            lateMinutes,
            rawLateMinutes,
            excusedLateMinutes: approvedLateMinutes,
            checkInDistanceMeters: distanceMeters,
            outcome: lateMinutes > 0 ? "accepted_late" : "accepted_on_time",
          });
        }

        if (this.afterHoursService) {
          await this.afterHoursService.recordLoginAudit({
            employeeId: String(user._id),
            employeeName: user.fullName,
            email: user.email,
            mode: "regular_shift",
            ipAddress: clientIp ?? "",
            branchId: effectiveBranchId,
            attendanceTouched:
              user.attendanceRequired !== false && !existingLog,
          });
        }
      }
    }

    const tokens = await this.issueTokenPair(
      user,
      "web_admin",
      afterHoursSession,
    );
    return {
      ...tokens,
      user: {
        ...this.sanitizeUser(user),
        afterHoursSession,
      },
    };
  }

  private haversineMeters(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const R = 6371000;
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  async mobileLogin(employeeCodeOrEmail: string, password: string) {
    const raw = employeeCodeOrEmail.trim();
    const query = raw.includes("@")
      ? { email: raw.toLowerCase() }
      : { code: raw.toUpperCase() };

    const user = await this.userModel.findOne(query).exec();
    if (!user || !user.isActive) {
      throw new UnauthorizedException("بيانات الدخول غير صحيحة.");
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException("بيانات الدخول غير صحيحة.");
    }

    if (user.roleId === "ceo" || user.attendanceRequired === false) {
      throw new ForbiddenException(
        "هذا الحساب غير مؤهل لاستخدام تطبيق الحضور والانصراف.",
      );
    }

    const tokens = await this.issueTokenPair(user, "mobile_attendance");
    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  async refresh(refreshToken: string, expectedAudience: TokenAudience) {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>("JWT_REFRESH_SECRET"),
      });
    } catch {
      throw new UnauthorizedException("انتهت صلاحية جلسة التجديد (Refresh Token).");
    }

    const tokenAud: TokenAudience = payload.aud ?? "web_admin";
    if (tokenAud !== expectedAudience) {
      throw new ForbiddenException("نطاق التوكن غير مطابق للجلسة المطلوبة.");
    }

    const user = await this.userModel.findById(payload.sub).exec();
    if (!user || !user.isActive) {
      throw new UnauthorizedException("الجلسة غير صالحة.");
    }

    const storedHash =
      expectedAudience === "mobile_attendance"
        ? user.mobileRefreshTokenHash
        : user.webRefreshTokenHash ?? user.refreshTokenHash;

    if (!storedHash) {
      throw new UnauthorizedException("الجلسة غير صالحة.");
    }

    const matches = await bcrypt.compare(refreshToken, storedHash);
    if (!matches) {
      throw new UnauthorizedException("تم إلغاء جلسة التجديد.");
    }

    const afterHoursSession = Boolean(payload.afterHoursSession);
    const tokens = await this.issueTokenPair(
      user,
      expectedAudience,
      afterHoursSession,
    );
    return {
      ...tokens,
      user: {
        ...this.sanitizeUser(user),
        afterHoursSession,
      },
    };
  }

  async logoutWeb(userId: string, afterHoursSession = false) {
    const user = await this.userModel.findById(userId).exec();
    if (
      user &&
      !afterHoursSession &&
      user.roleId !== "ceo" &&
      user.attendanceRequired !== false
    ) {
      const effectiveBranchInfo = this.branchAssignmentsService
        ? await this.branchAssignmentsService.getEffectiveBranchId(
            String(user._id),
          )
        : null;
      const effectiveBranchId = effectiveBranchInfo?.branchId ?? user.branchId;

      const [branch, dept] = await Promise.all([
        this.branchModel.findOne({ branchId: effectiveBranchId }).lean(),
        this.deptModel.findOne({ departmentId: user.departmentId }).lean(),
      ]);
      const tz = branch?.timezone ?? "Africa/Cairo";
      const { dateKey, minutesNow } = this.getBranchTimeInfo(tz);
      const shiftEndHHmm = dept?.shiftEndHHmm ?? "20:00";
      const shiftEnd = this.parseHHmm(shiftEndHHmm);

      if (minutesNow < shiftEnd) {
        throw new ForbiddenException(
          `لا يمكنك تسجيل الخروج قبل انتهاء موعد الشفت الساعة ${shiftEndHHmm}.`,
        );
      }

      const todayLog = await this.logModel
        .findOne({ employeeId: String(user._id), dateKey })
        .exec();
      if (todayLog && !todayLog.checkOutAt) {
        todayLog.checkOutAt = new Date();
        await todayLog.save();
      }
    }

    await this.userModel.updateOne(
      { _id: userId },
      { $set: { webRefreshTokenHash: null, refreshTokenHash: null } },
    );
    return { ok: true };
  }

  private parseHHmm(hhmm: string): number {
    const [h, m] = hhmm.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  private formatMinutesHHmm(totalMinutes: number): string {
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const h = Math.floor(normalized / 60);
    const m = normalized % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  private getBranchTimeInfo(timezone: string): {
    dateKey: string;
    minutesNow: number;
  } {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const get = (type: string) =>
      parts.find((p) => p.type === type)?.value ?? "00";
    const dateKey = `${get("year")}-${get("month")}-${get("day")}`;
    const hour = Number(get("hour")) % 24;
    const minute = Number(get("minute"));
    return { dateKey, minutesNow: hour * 60 + minute };
  }

  private async issueTokenPair(
    user: UserDocument,
    aud: TokenAudience,
    afterHoursSession = false,
  ) {
    const payload: JwtPayload = {
      sub: String(user._id),
      email: user.email,
      roleId: user.roleId,
      aud,
      afterHoursSession,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>("JWT_ACCESS_SECRET"),
      expiresIn: "15m",
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>("JWT_REFRESH_SECRET"),
      expiresIn: "7d",
    });

    const hash = await bcrypt.hash(refreshToken, 10);
    if (aud === "mobile_attendance") {
      user.mobileRefreshTokenHash = hash;
    } else {
      user.webRefreshTokenHash = hash;
      user.refreshTokenHash = null; // Clean up legacy field on web rotation
    }
    await user.save();

    return { accessToken, refreshToken };
  }

  async getMyProfile(userId: string) {
    const user = await this.userModel.findById(userId).lean();
    if (!user || !user.isActive) {
      throw new NotFoundException("الحساب غير موجود أو غير نشط.");
    }

    const effectiveBranch = this.branchAssignmentsService
      ? await this.branchAssignmentsService.getEffectiveBranchId(
          String(user._id),
        )
      : null;
    const effectiveBranchId = effectiveBranch?.branchId ?? user.branchId;

    const [primaryBranchDoc, effectiveBranchDoc, dept] = await Promise.all([
      this.branchModel.findOne({ branchId: user.branchId }).lean(),
      effectiveBranchId !== user.branchId
        ? this.branchModel.findOne({ branchId: effectiveBranchId }).lean()
        : Promise.resolve(null),
      this.deptModel.findOne({ departmentId: user.departmentId }).lean(),
    ]);

    return {
      id: String(user._id),
      code: user.code,
      fullName: user.fullName,
      firstNameEn: user.firstNameEn ?? "",
      secondNameEn: user.secondNameEn ?? "",
      thirdNameEn: user.thirdNameEn ?? "",
      email: user.email,
      phone: user.phone ?? "",
      jobTitle: user.jobTitle ?? "",
      roleId: user.roleId,
      workMode: user.workMode,
      branchId: effectiveBranchId,
      branchName:
        (effectiveBranchDoc ?? primaryBranchDoc)?.nameAr ?? effectiveBranchId,
      primaryBranchId: user.branchId,
      primaryBranchName: primaryBranchDoc?.nameAr ?? user.branchId,
      isTemporaryBranch: Boolean(effectiveBranch?.branchId),
      temporaryAssignmentEndsAt:
        effectiveBranch?.assignment?.endDate ?? null,
      departmentId: user.departmentId,
      departmentName: dept?.nameAr ?? user.departmentId,
      shiftStartHHmm: dept?.shiftStartHHmm ?? "11:00",
      shiftEndHHmm: dept?.shiftEndHHmm ?? "20:00",
      graceMinutes: dept?.graceMinutes ?? 10,
      bankAccount:
        user.bankAccountHolderName ||
        user.bankName ||
        user.bankAccountNumber ||
        user.bankIban ||
        user.bankSwiftCode
          ? {
              accountHolderName: user.bankAccountHolderName ?? "",
              bankName: user.bankName ?? "",
              accountNumber: user.bankAccountNumber ?? "",
              iban: user.bankIban ?? "",
              swiftCode: user.bankSwiftCode ?? "",
            }
          : null,
      mustChangePassword: Boolean(user.mustChangePassword),
      createdAt: (user as { createdAt?: Date }).createdAt ?? null,
    };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.userModel.findById(userId).exec();
    if (!user || !user.isActive) {
      throw new NotFoundException("الحساب غير موجود أو غير نشط.");
    }

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      throw new BadRequestException("كلمة المرور الحالية غير صحيحة.");
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException(
        "كلمة المرور الجديدة يجب أن تختلف عن كلمة المرور الحالية.",
      );
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.mustChangePassword = false;
    await user.save();

    return {
      ok: true,
      messageAr: "تم تغيير كلمة المرور بنجاح.",
    };
  }

  private sanitizeUser(user: UserDocument) {
    return {
      id: String(user._id),
      email: user.email,
      fullName: user.fullName,
      code: user.code,
      roleId: user.roleId,
      branchId: user.branchId,
      departmentId: user.departmentId,
      workMode: user.workMode,
      dashboardRoute: user.dashboardRoute,
      permissions: user.permissions,
      attendanceRequired: user.attendanceRequired !== false,
      mustChangePassword: Boolean(user.mustChangePassword),
    };
  }
}
