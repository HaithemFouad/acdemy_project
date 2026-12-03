import { EmployeeForm } from "./employee-form";

export default function NewEmployeePage() {
  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
      <div className="rounded-2xl bg-hr-surface-container-lowest p-6 shadow-sm">
        <span className="rounded-full bg-hr-primary-fixed px-2.5 py-1 text-label-sm text-hr-on-primary-fixed-variant">
          بوابة شؤون الموظفين
        </span>
        <h1 className="mt-2 text-headline-lg text-hr-on-surface">
          إضافة موظف جديد
        </h1>
        <p className="mt-1 text-body-md text-hr-on-surface-variant">
          عبّئ بيانات الموظف، ثم حدد هيكله التنظيمي ومواعيد عمله وبنود المرتب
          وصلاحيات دخوله للنظام.
        </p>
      </div>
      <EmployeeForm />
    </div>
  );
}
