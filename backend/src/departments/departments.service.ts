import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { UpsertDepartmentDto } from "./departments.dto";

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectModel(Branch.name)
    private readonly branchModel: Model<BranchDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async list() {
    const [depts, users] = await Promise.all([
      this.deptModel.find().sort({ createdAt: -1 }).lean(),
      this.userModel.find({}, { departmentId: 1 }).lean(),
    ]);

    const counts: Record<string, number> = {};
    for (const u of users) {
      counts[u.departmentId] = (counts[u.departmentId] ?? 0) + 1;
    }

    return depts.map((d) => ({
      id: d.departmentId,
      nameAr: d.nameAr,
      nameEn: d.nameEn || "",
      branchId: d.branchId,
      managerId: d.managerName ? `mgr_${d.departmentId}` : null,
      managerName: d.managerName || "غير محدد",
      shiftStartHHmm: d.shiftStartHHmm,
      shiftEndHHmm: d.shiftEndHHmm,
      earlyCheckInMinutes: d.earlyCheckInMinutes,
      graceMinutes: d.graceMinutes,
      qrCheckInCutoffMinutes: d.qrCheckInCutoffMinutes,
      employeesCount: counts[d.departmentId] ?? 0,
    }));
  }

  async create(dto: UpsertDepartmentDto) {
    if (dto.shiftEndHHmm <= dto.shiftStartHHmm) {
      throw new BadRequestException(
        "موعد الانصراف يجب أن يكون بعد موعد بدء العمل.",
      );
    }

    const branchExists = await this.branchModel
      .exists({ branchId: dto.branchId });
    if (!branchExists) {
      throw new NotFoundException("الفرع المحدد غير موجود.");
    }

    const departmentId = `dept_${Date.now().toString(36)}`;
    const nameEn = dto.nameEn?.trim() ?? "";
    if (nameEn && !/^[A-Za-z]/.test(nameEn)) {
      throw new BadRequestException(
        "الاسم الإنجليزي للقسم يجب أن يبدأ بحرف إنجليزي.",
      );
    }
    const created = await this.deptModel.create({
      departmentId,
      nameAr: dto.nameAr.trim(),
      nameEn,
      branchId: dto.branchId,
      managerName: dto.managerName?.trim() ?? "",
      shiftStartHHmm: dto.shiftStartHHmm,
      shiftEndHHmm: dto.shiftEndHHmm,
      earlyCheckInMinutes: dto.earlyCheckInMinutes,
      graceMinutes: dto.graceMinutes,
      qrCheckInCutoffMinutes: dto.qrCheckInCutoffMinutes,
    });

    return {
      id: created.departmentId,
      nameAr: created.nameAr,
      nameEn: created.nameEn || "",
      branchId: created.branchId,
      managerId: created.managerName ? `mgr_${created.departmentId}` : null,
      managerName: created.managerName || "غير محدد",
      shiftStartHHmm: created.shiftStartHHmm,
      shiftEndHHmm: created.shiftEndHHmm,
      earlyCheckInMinutes: created.earlyCheckInMinutes,
      graceMinutes: created.graceMinutes,
      qrCheckInCutoffMinutes: created.qrCheckInCutoffMinutes,
      employeesCount: 0,
    };
  }

  async update(departmentId: string, dto: UpsertDepartmentDto) {
    if (dto.shiftEndHHmm <= dto.shiftStartHHmm) {
      throw new BadRequestException(
        "موعد الانصراف يجب أن يكون بعد موعد بدء العمل.",
      );
    }

    const branchExists = await this.branchModel
      .exists({ branchId: dto.branchId });
    if (!branchExists) {
      throw new NotFoundException("الفرع المحدد غير موجود.");
    }

    const nameEn = dto.nameEn?.trim() ?? "";
    if (nameEn && !/^[A-Za-z]/.test(nameEn)) {
      throw new BadRequestException(
        "الاسم الإنجليزي للقسم يجب أن يبدأ بحرف إنجليزي.",
      );
    }

    const updated = await this.deptModel
      .findOneAndUpdate(
        { departmentId },
        {
          $set: {
            nameAr: dto.nameAr.trim(),
            ...(dto.nameEn !== undefined ? { nameEn } : {}),
            branchId: dto.branchId,
            managerName: dto.managerName?.trim() ?? "",
            shiftStartHHmm: dto.shiftStartHHmm,
            shiftEndHHmm: dto.shiftEndHHmm,
            earlyCheckInMinutes: dto.earlyCheckInMinutes,
            graceMinutes: dto.graceMinutes,
            qrCheckInCutoffMinutes: dto.qrCheckInCutoffMinutes,
          },
        },
        { new: true },
      )
      .lean();

    if (!updated) {
      throw new NotFoundException("القسم غير موجود.");
    }

    return {
      id: updated.departmentId,
      nameAr: updated.nameAr,
      nameEn: updated.nameEn || "",
      branchId: updated.branchId,
      managerId: updated.managerName ? `mgr_${updated.departmentId}` : null,
      managerName: updated.managerName || "غير محدد",
      shiftStartHHmm: updated.shiftStartHHmm,
      shiftEndHHmm: updated.shiftEndHHmm,
      earlyCheckInMinutes: updated.earlyCheckInMinutes,
      graceMinutes: updated.graceMinutes,
      qrCheckInCutoffMinutes: updated.qrCheckInCutoffMinutes,
    };
  }

  async remove(departmentId: string) {
    const res = await this.deptModel.deleteOne({ departmentId });
    if (res.deletedCount === 0) {
      throw new NotFoundException("القسم غير موجود.");
    }
    return { ok: true, id: departmentId };
  }
}
