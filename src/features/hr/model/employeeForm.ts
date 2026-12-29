/** Add / Edit Employee wizard: types, step list and small helpers. Data always comes from the API (docs/HR_EMPLOYEE_FORM_API.md). */

export type EmpStepKey = 'personal' | 'job' | 'kyc' | 'statutory' | 'salary';

export interface EmpStep {
  key: EmpStepKey;
  label: string;
  icon: string;
}

/** The steps HR fills in */
export const EMP_STEPS: readonly EmpStep[] = [
  { key: 'personal', label: 'Personal', icon: 'user' },
  { key: 'job', label: 'Job', icon: 'building' },
  { key: 'salary', label: 'Salary', icon: 'chart' },
];

/** The steps the employee fills in after the first login (features/onboarding) */
export const OWN_STEPS: readonly EmpStep[] = [
  { key: 'kyc', label: 'KYC', icon: 'idCard' },
  { key: 'statutory', label: 'Bank', icon: 'receipt' },
];

export interface Opt {
  value: string;
  label: string;
}

export interface EmployeeLookups {
  genders: Opt[];
  bloodGroups: Opt[];
  employeeTypes: Opt[];
  designations: Opt[];
  departments: Opt[];
  belongsTo: Opt[];
  branches: Opt[];
  franchises: Opt[];
  employmentTypes: Opt[];
  workModes: Opt[];
  referralSources: Opt[];
  kycTypes: Opt[];
  reportingTo: Opt[];
}

export const EMPTY_EMP_LOOKUPS: EmployeeLookups = {
  genders: [], bloodGroups: [], employeeTypes: [], designations: [], departments: [], belongsTo: [],
  branches: [], franchises: [], employmentTypes: [], workModes: [], referralSources: [], kycTypes: [], reportingTo: [],
};

export interface KycDocument {
  id: string;
  type: string;
  typeLabel: string;
  number: string;
  name: string;
  size: string;
  url: string;
}

/** Every text box is kept as a string; dates are shown as DD-MM-YYYY and sent as YYYY-MM-DD */
export interface EmployeeForm {
  id: string;
  status: string;
  completed: boolean;
  currentStep: EmpStepKey;
  code: string;
  personal: {
    photoUrl: string; name: string; type: string; gender: string; dob: string; mobile: string; email: string;
    bloodGroup: string; secondaryMobile: string; emergencyContact: string; address: string;
    password: string; confirmPassword: string;
  };
  job: {
    designationId: string; departmentId: string; belongsTo: string; locationIds: string[]; joiningDate: string;
    employmentType: string; workMode: string; reportingTo: string;
    referralSource: string; referredBy: string; referrerMobile: string;
  };
  kyc: { documentType: string; documentNumber: string; documents: KycDocument[] };
  statutory: { pan: string; aadhaar: string; uan: string; bankName: string; accountNo: string; ifsc: string };
  salary: { gross: string; basic: string; hra: string; conveyance: string; specialAllowance: string; professionalTax: string };
}

export interface SalarySummary {
  gross: number;
  pf: number;
  esi: number;
  netTakeHome: number;
  annualCtc: number;
  warnings: string[];
}

export const EMPTY_SUMMARY: SalarySummary = { gross: 0, pf: 0, esi: 0, netTakeHome: 0, annualCtc: 0, warnings: [] };

export const EMPTY_EMP_FORM: EmployeeForm = {
  id: '', status: 'draft', completed: false, currentStep: 'personal', code: '',
  personal: { photoUrl: '', name: '', type: '', gender: '', dob: '', mobile: '', email: '', bloodGroup: '', secondaryMobile: '', emergencyContact: '', address: '', password: '', confirmPassword: '' },
  job: { designationId: '', departmentId: '', belongsTo: '', locationIds: [], joiningDate: '', employmentType: '', workMode: '', reportingTo: '', referralSource: '', referredBy: '', referrerMobile: '' },
  kyc: { documentType: '', documentNumber: '', documents: [] },
  statutory: { pan: '', aadhaar: '', uan: '', bankName: '', accountNo: '', ifsc: '' },
  salary: { gross: '', basic: '', hra: '', conveyance: '', specialAllowance: '', professionalTax: '' },
};

/* ---------- dates: server ISO <-> typed DD-MM-YYYY ---------- */
export const isoToDmy = (s?: string | null) => (s && /^\d{4}-\d{2}-\d{2}/.test(s) ? `${s.slice(8, 10)}-${s.slice(5, 7)}-${s.slice(0, 4)}` : '');

export const maskDmy = (t: string) => {
  const d = t.replace(/\D/g, '').slice(0, 8);
  if (d.length > 4) {
    return `${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}`;
  }
  return d.length > 2 ? `${d.slice(0, 2)}-${d.slice(2)}` : d;
};

/** "25-12-2026" -> "2026-12-25", or '' when it is not a real date */
export const dmyToIso = (t: string) => {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(t);
  if (!m) {
    return '';
  }
  const [, dd, mm, yyyy] = m;
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  return d.getFullYear() === Number(yyyy) && d.getMonth() === Number(mm) - 1 && d.getDate() === Number(dd) ? `${yyyy}-${mm}-${dd}` : '';
};

export const digits = (t: string, max: number) => t.replace(/\D/g, '').slice(0, max);
export const money = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
