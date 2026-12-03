import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { Branch, BranchDocument } from "../schemas/branch.schema";
import { Department, DepartmentDocument } from "../schemas/department.schema";
import {
  EmployeeTransfer,
  EmployeeTransferDocument,
} from "../schemas/employee-transfer.schema";
import { User, UserDocument } from "../schemas/user.schema";
import type { CreateTransferDto } from "./transfers.dto";

@Injectable()
export class TransfersService {
  constructor(
    @InjectModel(EmployeeTransfer.name)
    private readonly transferModel: Model<EmployeeTransferDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Branch.name) private readonly branchModel: Model<BranchDocument>,
    @InjectModel(Department.name)
    private readonly deptModel: Model<DepartmentDocument>,
  ) {}

  async list() {
    return this.transferModel.find().sort({ createdAt: -1 }).limit(100).lean();
  }

  async execute(dto: CreateTransferDto) {
    const user = await this.userModel.findById(dto.employeeId);
    if (!user) {
      throw new NotFoundException("الموظف غير موجود.");
    }

    const [fromDept, toDept, toBranch] = await Promise.all([
      this.deptModel.findOne({ departmentId: user.departmentId }).lean(),
      this.deptModel.findOne({ departmentId: dto.toDepartmentId }).lean(),
      this.branchModel.exists({ branchId: dto.toBranchId }),
    ]);

    if (!toDept) {
      throw new NotFoundException("القسم الجديد غير موجود.");
    }
    if (!toBranch) {
      throw new NotFoundException("الفرع الجديد غير موجود.");
    }

    const fromDepartmentId = user.departmentId;
    const fromDepartmentName = fromDept?.nameAr ?? fromDepartmentId;

    user.departmentId = dto.toDepartmentId;
    user.branchId = dto.toBranchId;
    await user.save();

    const record = await this.transferModel.create({
      employeeId: String(user._id),
      employeeName: user.fullName,
      employeeCode: user.code,
      fromDepartmentId,
      fromDepartmentName,
      toDepartmentId: toDept.departmentId,
      toDepartmentName: toDept.nameAr,
      toLeadName: toDept.managerName || "غير محدد",
      toBranchId: dto.toBranchId,
      reason: dto.reason?.trim() || "نقل تنظيمي",
    });

    return { transfer: record };
  }
}
