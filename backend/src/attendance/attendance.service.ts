import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { randomBytes } from "crypto";
import { Model } from "mongoose";
import type { TokenAudience } from "../auth/audience.guard";
import {
  AttendanceLog,
  AttendanceLogDocument,
} from "../schemas/attendance-log.schema";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { QrToken, QrTokenDocument } from "../schemas/qr-token.schema";
import type { ScanAttendanceDto } from "./attendance.dto";

export interface AuthenticatedUser {
  userId: string;
  email: string;
  fullName: string;
  code: string;
  roleId: string;
  branchId: string;
  departmentId: string;
  workMode: "office" | "remote";
  dashboardRoute: string;
  permissions: string[];
  attendanceRequired: boolean;
  aud: TokenAudience;
}

const PROCESSING_TIMEOUT_MS = 10_000;
const QR_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(QrToken.name)
    private readonly qrTokenModel: Model<QrTokenDocument>,
    @InjectModel(AttendanceLog.name)
    private readonly logModel: Model<AttendanceLogDocument>,
    @InjectModel(Branch.name)
    private readonly branchModel: Model<BranchDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
  ) {}

  async issueQrToken(
    branchId: string,
    departmentId: string,
    actionType: "CHECK_IN" | "CHECK_OUT",
  ) {
    const tokenId = `hra_${actionType === "CHECK_IN" ? "in" : "out"}_${randomBytes(12).toString("hex")}`;
    const issuedAt = new Date();
    const expiresAt = new Date(issuedAt.getTime() + QR_TOKEN_TTL_MS);

    await this.qrTokenModel.create({
      tokenId,
      branchId,
      departmentId,
      actionType,
      channel: "kiosk",
      status: "pending",
      expiresAt,
      consumedByEmployeeIds: [],
    });

    return {
      tokenId,
      branchId,
      departmentId,
      actionType,
      issuedAt: issuedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };
  }

  async getTodayStatus(user: AuthenticatedUser) {
    const branch = await this.branchModel
      .findOne({ branchId: user.branchId })
      .lean();
    const dept = await this.deptModel
      .findOne({ departmentId: user.departmentId })
      .lean();

    const tz = branch?.timezone ?? "Africa/Cairo";
    const { dateKey, minutesNow } = this.getBranchTimeInfo(tz);
    const shiftStart = this.parseHHmm(dept?.shiftStartHHmm ?? "11:00");
    const shiftEnd = this.parseHHmm(dept?.shiftEndHHmm ?? "20:00");

    const record = await this.logModel
      .findOne({ employeeId: user.userId, dateKey })
      .lean();

    const status = !record
      ? "not_checked_in"
      : record.checkOutAt
        ? "checked_out"
        : "checked_in";

    return {
      dateKey,
      timezone: tz,
      serverMinutesNow: minutesNow,
      status,
      checkOutUnlocked: minutesNow >= shiftEnd,
      schedule: {
        shiftStartHHmm: dept?.shiftStartHHmm ?? "11:00",
        shiftEndHHmm: dept?.shiftEndHHmm ?? "20:00",
        earlyCheckInMinutes: dept?.earlyCheckInMinutes ?? 30,
        graceMinutes: dept?.graceMinutes ?? 10,
        qrCheckInCutoffMinutes: dept?.qrCheckInCutoffMinutes ?? 15,
        earlyWindowOpensAtMinutes:
          shiftStart - (dept?.earlyCheckInMinutes ?? 30),
      },
      record: record ?? null,
    };
  }

  async validateQr(
    user: AuthenticatedUser,
    tokenId: string,
    expectedAction?: "CHECK_IN" | "CHECK_OUT",
  ) {
    if (user.roleId === "ceo" || user.attendanceRequired === false) {
      return {
        valid: false,
        outcome: "rejected_ineligible",
        messageAr: "هذا الحساب غير خاضع لنظام الحضور عبر التطبيق.",
      };
    }

    const token = await this.qrTokenModel.findOne({ tokenId }).lean();
    if (!token) {
      return {
        valid: false,
        outcome: "rejected_token_expired",
        messageAr: "رمز QR غير صالح أو انتهت صلاحيته.",
      };
    }

    if (new Date() > new Date(token.expiresAt)) {
      return {
        valid: false,
        outcome: "rejected_token_expired",
        messageAr: "انتهت صلاحية رمز QR — يرجى إصدار رمز جديد.",
      };
    }

    if (expectedAction && token.actionType !== expectedAction) {
      return {
        valid: false,
        outcome: "rejected_outside_time_window",
        messageAr: "نوع رمز QR لا يطابق العملية المطلوبة.",
      };
    }

    if (
      token.channel === "web_login" &&
      token.status !== "pending" &&
      token.authorizedUserId !== user.userId
    ) {
      return {
        valid: false,
        outcome: "rejected_token_reused",
        messageAr: "هذا الرمز قيد الاستخدام أو مستهلك بالفعل.",
      };
    }

    if (
      token.channel === "kiosk" &&
      (token.status !== "pending" || token.consumedByEmployeeIds.length > 0)
    ) {
      return {
        valid: false,
        outcome: "rejected_token_reused",
        messageAr: "تم استخدام هذا الرمز مسبقاً — لا يمكن استخدامه مرة أخرى.",
      };
    }

    if (
      token.departmentId !== user.departmentId ||
      token.branchId !== user.branchId
    ) {
      return {
        valid: false,
        outcome: "rejected_department_mismatch",
        messageAr:
          "تم الرفض: هذا الرمز مخصص لقسم أو فرع آخر غير المسجل لك في الموارد البشرية.",
      };
    }

    const branch = await this.branchModel
      .findOne({ branchId: user.branchId })
      .lean();
    const dept = await this.deptModel
      .findOne({ departmentId: user.departmentId })
      .lean();
    const { minutesNow } = this.getBranchTimeInfo(branch?.timezone ?? "Africa/Cairo");
    const windowCheck = this.checkTimeWindow(token.actionType, minutesNow, dept);

    return {
      valid: windowCheck.open,
      outcome: windowCheck.open ? "valid" : "rejected_outside_time_window",
      actionType: token.actionType,
      messageAr: windowCheck.reasonAr,
    };
  }

  async checkIn(user: AuthenticatedUser, dto: ScanAttendanceDto) {
    return this.processAttendanceAction(user, dto, "CHECK_IN");
  }

  async checkOut(user: AuthenticatedUser, dto: ScanAttendanceDto) {
    return this.processAttendanceAction(user, dto, "CHECK_OUT");
  }

  async getHistory(user: AuthenticatedUser) {
    const canViewAll =
      user.aud === "web_admin" && (user.roleId === "ceo" || user.roleId === "hr");
    const filter = canViewAll ? {} : { employeeId: user.userId };
    const items = await this.logModel
      .find(filter)
      .sort({ dateKey: -1, createdAt: -1 })
      .limit(100)
      .lean();
    return { scope: canViewAll ? "all" : "self", items };
  }

  private async processAttendanceAction(
    user: AuthenticatedUser,
    dto: ScanAttendanceDto,
    expectedAction: "CHECK_IN" | "CHECK_OUT",
  ) {
    // 0. Eligibility check (exclude CEO & attendance-exempt board members)
    if (user.roleId === "ceo" || user.attendanceRequired === false) {
      throw new ForbiddenException(
        "هذا الحساب غير خاضع لنظام تسجيل الحضور عبر التطبيق.",
      );
    }

    if (dto.isMockSuspected) {
      throw new ForbiddenException(
        "تم رفض العملية: تم رصد اشتباه في تزييف الموقع الجغرافي (Mock GPS).",
      );
    }

    const token = await this.qrTokenModel.findOne({ tokenId: dto.tokenId }).lean();
    if (!token) {
      throw new NotFoundException("رمز QR غير صالح أو منتهي الصلاحية.");
    }

    const now = new Date();
    if (now > new Date(token.expiresAt)) {
      throw new BadRequestException(
        "انتهت صلاحية رمز QR — يرجى إصدار رمز جديد.",
      );
    }
    if (token.actionType !== expectedAction) {
      throw new BadRequestException("نوع رمز QR لا يطابق العملية المطلوبة.");
    }
    if (
      token.departmentId !== user.departmentId ||
      token.branchId !== user.branchId
    ) {
      throw new ForbiddenException(
        "تم الرفض: هذا الرمز مخصص لقسم أو فرع آخر غير المسجل لك في الموارد البشرية.",
      );
    }

    const branch = await this.branchModel
      .findOne({ branchId: user.branchId })
      .lean();
    const dept = await this.deptModel
      .findOne({ departmentId: user.departmentId })
      .lean();

    const tz = branch?.timezone ?? "Africa/Cairo";
    const { dateKey, minutesNow } = this.getBranchTimeInfo(tz);
    const windowCheck = this.checkTimeWindow(expectedAction, minutesNow, dept);
    if (!windowCheck.open) {
      throw new ForbiddenException(windowCheck.reasonAr);
    }

    // Geofence & accuracy check for office staff
    let distanceMeters = 0;
    let pendingReview = false;
    if (user.workMode === "office" && branch && branch.type === "physical") {
      distanceMeters = this.haversineMeters(
        dto.lat,
        dto.lng,
        branch.lat,
        branch.lng,
      );
      if (dto.accuracyMeters > 100) {
        pendingReview = true;
      } else if (distanceMeters > branch.radiusMeters) {
        throw new ForbiddenException(
          `خارج النطاق الجغرافي للفرع (${distanceMeters}م > المسموح ${branch.radiusMeters}م).`,
        );
      }
    }

    // Validate CHECK_OUT eligibility before consuming the single-use QR token
    let checkoutLog: AttendanceLogDocument | null = null;
    if (expectedAction === "CHECK_OUT") {
      checkoutLog = await this.logModel.findOne({
        employeeId: user.userId,
        dateKey,
      });
      if (!checkoutLog || !checkoutLog.checkInAt) {
        throw new BadRequestException(
          "لا يمكن تسجيل الانصراف دون وجود عملية حضور صحيحة اليوم.",
        );
      }
      if (checkoutLog.checkOutAt) {
        throw new BadRequestException("تم تسجيل انصرافك اليوم مسبقاً.");
      }
    }

    // 1. Atomic QR Reservation BEFORE writing AttendanceLog
    let processingLeaseId: string | null = null;
    if (token.channel === "web_login") {
      // Idempotent replay if already authorized for the exact same employee
      if (
        token.status === "authorized" &&
        token.authorizedUserId === user.userId
      ) {
        const existingLog = await this.logModel
          .findOne({ employeeId: user.userId, dateKey })
          .lean();
        return {
          ok: true,
          outcome: existingLog?.outcome ?? "accepted_on_time",
          alreadyCheckedIn: true,
          webLoginAuthorized: true,
          lateMinutes: existingLog?.lateMinutes ?? 0,
          distanceMeters,
          redirectRoute: user.dashboardRoute,
          messageAr: "تم تأكيد الحضور وتفويض جلسة الموقع بنجاح.",
          record: existingLog,
        };
      }

      processingLeaseId = randomBytes(12).toString("hex");
      const staleCutoff = new Date(now.getTime() - PROCESSING_TIMEOUT_MS);
      const reserved = await this.qrTokenModel.findOneAndUpdate(
        {
          tokenId: dto.tokenId,
          channel: "web_login",
          expiresAt: { $gt: now },
          $or: [
            { status: "pending" },
            {
              status: "processing",
              authorizedUserId: user.userId,
              processingStartedAt: { $lt: staleCutoff },
            },
          ],
        },
        {
          $set: {
            status: "processing",
            authorizedUserId: user.userId,
            processingStartedAt: now,
            processingLeaseId,
          },
        },
        { new: true },
      );

      if (!reserved) {
        throw new ConflictException(
          "هذا الرمز قيد الاستخدام أو مستهلك بالفعل.",
        );
      }
    } else {
      const consumed = await this.qrTokenModel.findOneAndUpdate(
        {
          tokenId: dto.tokenId,
          channel: "kiosk",
          status: "pending",
          consumedByEmployeeIds: { $size: 0 },
        },
        {
          $set: { status: "consumed" },
          $addToSet: { consumedByEmployeeIds: user.userId },
        },
        { new: true },
      );
      if (!consumed) {
        throw new ConflictException(
          "تم استخدام هذا الرمز مسبقاً — لا يمكن استخدامه مرة أخرى.",
        );
      }
    }

    if (expectedAction === "CHECK_IN") {
      try {
        const shiftStart = this.parseHHmm(dept?.shiftStartHHmm ?? "11:00");
        const graceEnd = shiftStart + (dept?.graceMinutes ?? 10);
        const lateMinutes =
          minutesNow > graceEnd ? Math.max(0, minutesNow - shiftStart) : 0;
        const outcome = pendingReview
          ? "pending_hr_review"
          : lateMinutes > 0
            ? "accepted_late"
            : "accepted_on_time";

        // Idempotent Attendance Upsert: preserves original checkInAt if already checked in today
        const existingBefore = await this.logModel
          .findOne({ employeeId: user.userId, dateKey })
          .lean();

        const record = await this.logModel
          .findOneAndUpdate(
            { employeeId: user.userId, dateKey },
            {
              $setOnInsert: {
                employeeId: user.userId,
                employeeName: user.fullName,
                dateKey,
                branchId: user.branchId,
                departmentId: user.departmentId,
                checkInAt: now,
                lateMinutes,
                outcome,
                checkInDistanceMeters: distanceMeters,
                gpsAccuracyMeters: dto.accuracyMeters,
                isMockSuspected: false,
              },
            },
            { upsert: true, new: true },
          )
          .lean();

        const alreadyCheckedIn = Boolean(existingBefore?.checkInAt);

        if (token.channel === "web_login" && processingLeaseId) {
          const authUpdate = await this.qrTokenModel.updateOne(
            {
              tokenId: dto.tokenId,
              status: "processing",
              authorizedUserId: user.userId,
              processingLeaseId,
            },
            {
              $set: {
                status: "authorized",
                processingStartedAt: null,
                processingLeaseId: null,
              },
            },
          );
          if (authUpdate.matchedCount === 0) {
            throw new ConflictException(
              "انتهت مهلة الحجز أو تم استئناف العملية من طلب أحدث.",
            );
          }
        }

        return {
          ok: true,
          outcome: record?.outcome ?? outcome,
          alreadyCheckedIn,
          webLoginAuthorized: token.channel === "web_login",
          lateMinutes: record?.lateMinutes ?? lateMinutes,
          distanceMeters,
          redirectRoute: user.dashboardRoute,
          messageAr: alreadyCheckedIn
            ? "تم تأكيد حضورك السابق وتجديد جلسة دخولك على الموقع."
            : pendingReview
              ? "تم تسجيل الحضور للمراجعة الإدارية من HR بسبب ضعف دقة GPS."
              : lateMinutes > 0
                ? `تم تسجيل الحضور مع تأخير ${lateMinutes} دقيقة وتأكيد دخولك على الموقع.`
                : "تم تسجيل الحضور وتأكيد دخولك على الموقع.",
          record,
        };
      } catch (err) {
        // Compensation rollback: release stuck reservation on transient DB failure
        if (token.channel === "web_login" && processingLeaseId) {
          await this.qrTokenModel.updateOne(
            {
              tokenId: dto.tokenId,
              status: "processing",
              authorizedUserId: user.userId,
              processingLeaseId,
            },
            {
              $set: {
                status: "pending",
                authorizedUserId: null,
                processingStartedAt: null,
                processingLeaseId: null,
              },
            },
          );
        }
        throw err;
      }
    }

    // CHECK_OUT
    if (!checkoutLog) {
      throw new BadRequestException(
        "لا يمكن تسجيل الانصراف دون وجود عملية حضور صحيحة اليوم.",
      );
    }

    checkoutLog.checkOutAt = now;
    checkoutLog.checkOutDistanceMeters = distanceMeters;
    await checkoutLog.save();

    return {
      ok: true,
      outcome: pendingReview ? "pending_hr_review" : "accepted_on_time",
      distanceMeters,
      messageAr: "تم تسجيل الانصراف بنجاح وفق توقيت الخادم.",
      record: checkoutLog,
    };
  }

  private checkTimeWindow(
    actionType: "CHECK_IN" | "CHECK_OUT",
    minutesNow: number,
    dept: Department | null,
  ): { open: boolean; reasonAr: string } {
    const shiftStart = this.parseHHmm(dept?.shiftStartHHmm ?? "11:00");
    const earlyStart = shiftStart - (dept?.earlyCheckInMinutes ?? 30);
    const cutoff = shiftStart + (dept?.qrCheckInCutoffMinutes ?? 15);
    const shiftEnd = this.parseHHmm(dept?.shiftEndHHmm ?? "20:00");

    if (actionType === "CHECK_IN") {
      if (minutesNow < earlyStart) {
        return {
          open: false,
          reasonAr: `يُفتح الحضور قبل الدوام بـ ${dept?.earlyCheckInMinutes ?? 30} دقيقة.`,
        };
      }
      if (minutesNow > cutoff) {
        return {
          open: false,
          reasonAr:
            "أُغلق وقت الحضور التلقائي — يرجى إرسال طلب استثناء للموارد البشرية.",
        };
      }
      return { open: true, reasonAr: "نافذة تسجيل الحضور متاحة الآن." };
    }

    if (minutesNow < shiftEnd) {
      return {
        open: false,
        reasonAr: `لا يُسمح بتسجيل الانصراف قبل الساعة ${dept?.shiftEndHHmm ?? "20:00"}.`,
      };
    }
    return { open: true, reasonAr: "نافذة تسجيل الانصراف متاحة الآن." };
  }

  private parseHHmm(hhmm: string): number {
    const [h, m] = hhmm.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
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
}
