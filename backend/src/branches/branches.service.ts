import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { randomBytes } from "crypto";
import { Model } from "mongoose";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { UpsertBranchDto } from "./branches.dto";

@Injectable()
export class BranchesService {
  constructor(
    @InjectModel(Branch.name) private readonly branchModel: Model<BranchDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async list() {
    const [branches, depts, users] = await Promise.all([
      this.branchModel.find().sort({ createdAt: 1 }).lean(),
      this.deptModel.find({}, { branchId: 1 }).lean(),
      this.userModel.find({}, { branchId: 1 }).lean(),
    ]);

    const deptCounts = new Map<string, number>();
    for (const d of depts) {
      deptCounts.set(d.branchId, (deptCounts.get(d.branchId) ?? 0) + 1);
    }
    const empCounts = new Map<string, number>();
    for (const u of users) {
      empCounts.set(u.branchId, (empCounts.get(u.branchId) ?? 0) + 1);
    }

    return branches.map((b) => ({
      id: b.branchId,
      branchId: b.branchId,
      nameAr: b.nameAr,
      type: b.type,
      lat: b.lat,
      lng: b.lng,
      radiusMeters: b.radiusMeters,
      timezone: b.timezone ?? "Africa/Cairo",
      allowedIps: b.allowedIps ?? [],
      departmentsCount: deptCounts.get(b.branchId) ?? 0,
      employeesCount: empCounts.get(b.branchId) ?? 0,
    }));
  }

  async create(dto: UpsertBranchDto) {
    const branchId = `br_${randomBytes(4).toString("hex")}`;
    const created = await this.branchModel.create({
      branchId,
      nameAr: dto.nameAr.trim(),
      type: dto.type,
      lat: dto.lat,
      lng: dto.lng,
      radiusMeters: dto.type === "virtual" ? 0 : dto.radiusMeters,
      timezone: dto.timezone?.trim() || "Africa/Cairo",
      allowedIps: (dto.allowedIps ?? []).map((ip) => ip.trim()).filter(Boolean),
    });

    return {
      id: created.branchId,
      branchId: created.branchId,
      nameAr: created.nameAr,
      type: created.type,
      lat: created.lat,
      lng: created.lng,
      radiusMeters: created.radiusMeters,
      timezone: created.timezone,
      allowedIps: created.allowedIps ?? [],
      departmentsCount: 0,
      employeesCount: 0,
    };
  }

  async update(branchId: string, dto: UpsertBranchDto) {
    const updated = await this.branchModel
      .findOneAndUpdate(
        { branchId },
        {
          $set: {
            nameAr: dto.nameAr.trim(),
            type: dto.type,
            lat: dto.lat,
            lng: dto.lng,
            radiusMeters: dto.type === "virtual" ? 0 : dto.radiusMeters,
            timezone: dto.timezone?.trim() || "Africa/Cairo",
            ...(dto.allowedIps !== undefined
              ? {
                  allowedIps: dto.allowedIps
                    .map((ip) => ip.trim())
                    .filter(Boolean),
                }
              : {}),
          },
        },
        { new: true },
      )
      .lean();

    if (!updated) {
      throw new NotFoundException("الفرع غير موجود.");
    }

    return {
      id: updated.branchId,
      branchId: updated.branchId,
      nameAr: updated.nameAr,
      type: updated.type,
      lat: updated.lat,
      lng: updated.lng,
      radiusMeters: updated.radiusMeters,
      timezone: updated.timezone,
      allowedIps: updated.allowedIps ?? [],
    };
  }

  async remove(branchId: string) {
    const [deptCount, empCount] = await Promise.all([
      this.deptModel.countDocuments({ branchId }),
      this.userModel.countDocuments({ branchId }),
    ]);

    if (deptCount > 0 || empCount > 0) {
      throw new ConflictException(
        `لا يمكن حذف الفرع لارتباطه بـ ${deptCount} قسم و${empCount} موظف.`,
      );
    }

    const res = await this.branchModel.deleteOne({ branchId });
    if (res.deletedCount === 0) {
      throw new NotFoundException("الفرع غير موجود.");
    }
    return { deleted: true, branchId };
  }
}
