import { EmployeeForm, EmpStep, KycDocument, Opt, OWN_STEPS } from '../../hr/model/employeeForm';

/** The employee's own KYC and bank details. Contract: docs/EMPLOYEE_ONBOARDING_API.md */
export interface Onboarding {
  completed: boolean;
  /** ISO date-time. '' = no time limit */
  deadline: string;
  /** Text of the server, e.g. "Otherwise your ID will be suspended." */
  message: string;
  /** The steps the server asks for */
  steps: readonly EmpStep[];
  kycTypes: Opt[];
  /** Document types that must be uploaded. Empty = at least one document of any type */
  requiredDocuments: string[];
  kyc: EmployeeForm['kyc'];
  statutory: EmployeeForm['statutory'];
}

export type Errors = Record<string, string>;

/** null or unknown = both steps */
export const stepsOf = (keys: unknown): readonly EmpStep[] => {
  const asked = OWN_STEPS.filter(s => Array.isArray(keys) && keys.includes(s.key));
  return asked.length ? asked : OWN_STEPS;
};

/** What is wrong with the number of a document, or null */
export const numberError = (type: string, number: string): string | null => {
  const n = number.trim();
  if (!n) {
    return 'Enter the document number';
  }
  if (type === 'aadhaar' && !/^\d{12}$/.test(n)) {
    return 'Aadhaar is 12 digits';
  }
  if (type === 'pan' && !/^[A-Z]{5}\d{4}[A-Z]$/i.test(n)) {
    return 'PAN looks like ABCDE1234F';
  }
  return null;
};

/** Before a file is chosen */
export const uploadErrors = (kyc: EmployeeForm['kyc']): Errors => {
  const e: Errors = {};
  if (!kyc.documentType) {
    e.documentType = 'Select a document type';
    return e;
  }
  const number = numberError(kyc.documentType, kyc.documentNumber);
  if (number) {
    e.documentNumber = number;
  }
  return e;
};

const has = (docs: KycDocument[], type: string) => docs.some(d => d.type === type);

/** Required documents that are not uploaded yet */
export const missingDocuments = (o: Pick<Onboarding, 'requiredDocuments' | 'kyc'>) => o.requiredDocuments.filter(t => !has(o.kyc.documents, t));

export const kycErrors = (o: Pick<Onboarding, 'requiredDocuments' | 'kyc' | 'kycTypes'>): Errors => {
  const { documentType, documents } = o.kyc;
  if (documentType && !has(documents, documentType)) {
    return { file: 'Choose the file of this document' };
  }
  const missing = missingDocuments(o);
  if (missing.length) {
    return { file: `Still needed: ${missing.map(t => o.kycTypes.find(k => k.value === t)?.label ?? t).join(', ')}` };
  }
  return documents.length ? {} : { file: 'Upload at least one document' };
};

/** The chosen document, else the first uploaded one */
export const kycBody = (kyc: EmployeeForm['kyc']) => {
  const d = kyc.documents.find(x => x.type === kyc.documentType) ?? kyc.documents[0];
  return { documentType: d.type, documentNumber: d.number };
};

export const bankErrors = (t: EmployeeForm['statutory']): Errors => {
  const e: Errors = {};
  if (!t.bankName.trim()) {
    e.bankName = 'Enter the bank name';
  }
  if (!/^\d{9,20}$/.test(t.accountNo)) {
    e.accountNo = 'Enter 9 to 20 digits';
  }
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(t.ifsc)) {
    e.ifsc = 'IFSC looks like HDFC0001234';
  }
  if (t.uan && t.uan.length !== 12) {
    e.uan = 'UAN is 12 digits';
  }
  return e;
};

export const bankBody = (t: EmployeeForm['statutory']) => ({
  uan: t.uan || null,
  bankName: t.bankName.trim(),
  accountNo: t.accountNo,
  ifsc: t.ifsc.toUpperCase(),
});
