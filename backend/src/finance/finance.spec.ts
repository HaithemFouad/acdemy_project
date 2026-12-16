import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RolesGuard } from "../auth/roles.guard";
import { FinanceController } from "./finance.controller";
import { FinanceService } from "./finance.service";

describe("Finance RBAC & Service Logic", () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  function createContext(
    handlerName: keyof FinanceController,
    user: { roleId: string; permissions: string[] },
  ) {
    const handler = FinanceController.prototype[handlerName];
    return {
      getHandler: () => handler,
      getClass: () => FinanceController,
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as never;
  }

  it("allows ceo and accountant on finance endpoints", () => {
    expect(
      guard.canActivate(
        createContext("getDashboardOverview", { roleId: "ceo", permissions: ["*"] }),
      ),
    ).toBe(true);
    expect(
      guard.canActivate(
        createContext("listPayments", {
          roleId: "accountant",
          permissions: ["finance.payments.view"],
        }),
      ),
    ).toBe(true);
  });

  it("blocks hr, cs, and assist without finance permissions", () => {
    expect(() =>
      guard.canActivate(
        createContext("listRefunds", {
          roleId: "hr",
          permissions: ["people.dashboard.view"],
        }),
      ),
    ).toThrow(ForbiddenException);

    expect(() =>
      guard.canActivate(
        createContext("listWallets", {
          roleId: "assist",
          permissions: ["workspace.daily_report.view"],
        }),
      ),
    ).toThrow(ForbiddenException);
  });

  it("rejects employee loan approval when treasury balance is insufficient", async () => {
    const advanceModel = {
      findById: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          _id: "507f1f77bcf86cd799439011",
          status: "accounting",
          amount: 50000,
          employeeId: "emp1",
          employeeName: "Test Employee",
          requestCode: "ADV-2026-0001",
        }),
      }),
    };
    const treasuryModel = {
      findOne: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          configKey: "default",
          treasuryAvailableEgp: 10000,
        }),
      }),
      findOneAndUpdate: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      }),
    };

    const service = new FinanceService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      treasuryModel as never,
      {} as never,
      advanceModel as never,
      {} as never,
      { record: jest.fn() } as never,
    );

    await expect(
      service.decideEmployeeLoan(
        "507f1f77bcf86cd799439011",
        { decision: "approve" },
        { userId: "acc1", fullName: "Accountant", roleId: "accountant" },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it("rejects wallet debit when balance is insufficient", async () => {
    const walletModel = {
      findOneAndUpdate: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      }),
      findById: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: "507f1f77bcf86cd799439012",
          status: "active",
          balance: 100,
        }),
      }),
    };

    const service = new FinanceService(
      {} as never,
      {} as never,
      {} as never,
      walletModel as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { record: jest.fn() } as never,
    );

    await expect(
      service.adjustWalletBalance(
        "507f1f77bcf86cd799439012",
        { type: "debit", amount: 500, description: "Test debit" },
        { userId: "acc1", fullName: "Accountant", roleId: "accountant" },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it("receives HR-forwarded employee loans and deducts treasury on approval", async () => {
    const loanDoc = {
      _id: "507f1f77bcf86cd799439013",
      requestCode: "ADV-2026-0099",
      employeeId: "emp99",
      employeeName: "سارة محمود",
      employeeCode: "H-SMH-1913",
      departmentId: "hr",
      departmentName: "الموارد البشرية",
      jobTitle: "أخصائي موارد بشرية",
      amount: 5000,
      installmentMonths: 5,
      monthlyInstallment: 1000,
      reason: "ظرف طارئ",
      status: "accounting",
      decidedBy: null,
      decidedAt: null,
      decisionNote: "",
      save: jest.fn().mockResolvedValue(true),
      toObject: function () {
        return this;
      },
    };

    const advanceModel = {
      find: jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([loanDoc]),
        }),
      }),
      findById: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue(loanDoc),
      }),
    };

    const treasuryModel = {
      findOne: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          configKey: "default",
          treasuryAvailableEgp: 100000,
          currency: "EGP",
        }),
      }),
      findOneAndUpdate: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({
          configKey: "default",
          treasuryAvailableEgp: 95000,
          currency: "EGP",
        }),
      }),
    };

    const auditService = { record: jest.fn().mockResolvedValue(undefined) };

    const service = new FinanceService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      treasuryModel as never,
      {} as never,
      advanceModel as never,
      {} as never,
      auditService as never,
    );

    const listed = await service.listEmployeeLoans();
    expect(listed.items).toHaveLength(1);
    expect(listed.items[0].orderCode).toBe("ADV-2026-0099");
    expect(listed.items[0].status).toBe("pending");

    const decided = await service.decideEmployeeLoan(
      "507f1f77bcf86cd799439013",
      { decision: "approve" },
      { userId: "acc1", fullName: "المحاسب المالي", roleId: "accountant" },
    );

    expect(decided.treasuryAvailableEgp).toBe(95000);
    expect(loanDoc.status).toBe("approved");
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        module: "finance",
        actionType: "employee_loan_approve",
      }),
    );
  });
});
