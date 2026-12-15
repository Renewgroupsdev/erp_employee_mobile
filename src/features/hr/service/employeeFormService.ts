import { Api, apiGet, apiPost, apiPut, apiDelete, camelizeKeys, ENDPOINTS, rolePath } from '../../../core/api';
import {
  EmployeeForm,
  EmployeeLookups,
  EMPTY_EMP_FORM,
  EmpStepKey,
  isoToDmy,
  KycDocument,
  Opt,
  SalarySummary,
} from '../model/employeeForm';

/**
 * ADD / EDIT EMPLOYEE data layer: always the real API (docs/HR_EMPLOYEE_FORM_API.md).
 * Each step is saved on "Save & next": the first one (personal) creates the employee, the rest update it.
 * Every save answers with the whole employee form, so the screen just replaces its state.
 */
type Raw = Record<string, any>;

const s = (v: unknown) => (v == null ? '' : String(v));
const opts = (list: unknown): Opt[] => (Array.isArray(list) ? list : []).map((o: Raw) => ({ value: s(o.value), label: s(o.label ?? o.value) }));

const lookups = (l: Raw = {}): EmployeeLookups => ({
  genders: opts(l.genders),
  bloodGroups: opts(l.bloodGroups),
  employeeTypes: opts(l.employeeTypes),
  designations: opts(l.designations),
  departments: opts(l.departments),
  belongsTo: opts(l.belongsTo),
  branches: opts(l.branches),
  franchises: opts(l.franchises),
  employmentTypes: opts(l.employmentTypes),
  workModes: opts(l.workModes),
  referralSources: opts(l.referralSources),
  kycTypes: opts(l.kycTypes),
  reportingTo: opts(l.reportingTo),
});

const doc = (d: Raw): KycDocument => ({
  id: s(d.id),
  type: s(d.type),
  typeLabel: s(d.typeLabel ?? d.type),
  number: s(d.number),
  name: s(d.name),
  size: s(d.size),
  url: s(d.url),
});

const num = (v: unknown) => (v == null || v === '' ? '' : String(v));

export const employeeForm = (r: Raw = {}): EmployeeForm => {
  const p = r.personal ?? {};
  const j = r.job ?? {};
  const k = r.kyc ?? {};
  const t = r.statutory ?? {};
  const m = r.salary ?? {};
  const e = EMPTY_EMP_FORM;
  return {
    id: s(r.id),
    status: s(r.status || e.status),
    completed: r.completed === true,
    currentStep: (r.currentStep || 'personal') as EmpStepKey,
    code: s(r.code),
    personal: {
      photoUrl: s(p.photoUrl), name: s(p.name), type: s(p.type), gender: s(p.gender), dob: isoToDmy(p.dob), mobile: s(p.mobile),
      email: s(p.email), bloodGroup: s(p.bloodGroup), secondaryMobile: s(p.secondaryMobile), emergencyContact: s(p.emergencyContact),
      address: s(p.address), password: '', confirmPassword: '',
    },
    job: {
      designationId: s(j.designationId), departmentId: s(j.departmentId), belongsTo: s(j.belongsTo),
      locationIds: (j.locationIds ?? []).map(String), joiningDate: isoToDmy(j.joiningDate), employmentType: s(j.employmentType),
      workMode: s(j.workMode), reportingTo: s(j.reportingTo), referralSource: s(j.referralSource),
      referredBy: s(j.referredBy), referrerMobile: s(j.referrerMobile),
    },
    kyc: { documentType: s(k.documentType), documentNumber: s(k.documentNumber), documents: (k.documents ?? []).map(doc) },
    statutory: { pan: s(t.pan), aadhaar: s(t.aadhaar), uan: s(t.uan), bankName: s(t.bankName), accountNo: s(t.accountNo), ifsc: s(t.ifsc) },
    salary: {
      gross: num(m.gross), basic: num(m.basic), hra: num(m.hra), conveyance: num(m.conveyance),
      specialAllowance: num(m.specialAllowance), professionalTax: num(m.professionalTax),
    },
  };
};

const summary = (r: Raw = {}): SalarySummary => ({
  gross: Number(r.gross) || 0,
  pf: Number(r.pf) || 0,
  esi: Number(r.esi) || 0,
  netTakeHome: Number(r.netTakeHome) || 0,
  annualCtc: Number(r.annualCtc) || 0,
  warnings: (r.warnings ?? []).map(String),
});

export const EmployeeFormService = {
  /** GET hr/employees/form[?id=] : dropdown lists + saved values (empty for a new employee) */
  async load(id?: string, signal?: AbortSignal): Promise<{ lookups: EmployeeLookups; form: EmployeeForm; summary: SalarySummary }> {
    const res = await apiGet<Raw>(ENDPOINTS.HR_EMPLOYEE_FORM, { signal, params: id ? { id } : undefined });
    return { lookups: lookups(res.lookups), form: employeeForm(res.employee), summary: summary(res.salarySummary) };
  },

  /** POST hr/employees (step 1, creates the employee) or PUT hr/employees/{id}/steps/{step} */
  async saveStep(id: string, step: EmpStepKey, body: unknown): Promise<{ form: EmployeeForm; summary: SalarySummary }> {
    const res =
      !id && step === 'personal'
        ? await apiPost<Raw>(ENDPOINTS.HR_EMPLOYEES, body)
        : await apiPut<Raw>(ENDPOINTS.hrEmployeeStep(id, step), body);
    return { form: employeeForm(res.employee), summary: summary(res.salarySummary) };
  },

  /** POST hr/employees/salary-preview : the server splits / totals the salary (PF, ESI, net, CTC) */
  async salaryPreview(body: unknown, signal?: AbortSignal): Promise<{ components: EmployeeForm['salary']; summary: SalarySummary }> {
    const res = await apiPost<Raw>(ENDPOINTS.HR_SALARY_PREVIEW, body, { signal });
    return { components: employeeForm({ salary: res.components }).salary, summary: summary(res.summary) };
  },

  /** POST hr/employees/{id}/photo (multipart) */
  async uploadPhoto(id: string, f: { uri: string; name: string; type: string }): Promise<string> {
    const form = new FormData();
    form.append('file', f as unknown as Blob);
    const res = await Api.upload<{ data: Raw }>(rolePath(ENDPOINTS.hrEmployeePhoto(id)), form);
    const d = camelizeKeys<Raw>(res.data);
    return s(d.photoUrl ?? d.item?.photoUrl);
  },

  /** POST hr/employees/{id}/documents (multipart) */
  async uploadDocument(id: string, type: string, number: string, f: { uri: string; name: string; type: string }): Promise<KycDocument> {
    const form = new FormData();
    form.append('type', type);
    form.append('number', number);
    form.append('file', f as unknown as Blob);
    const res = await Api.upload<{ data: Raw }>(rolePath(ENDPOINTS.hrEmployeeDocuments(id)), form);
    const d = camelizeKeys<Raw>(res.data);
    return doc(d.item ?? d);
  },

  async removeDocument(id: string, docId: string): Promise<void> {
    await apiDelete(ENDPOINTS.hrEmployeeDocument(id, docId));
  },
};
