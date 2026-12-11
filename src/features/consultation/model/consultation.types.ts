export type StepKey = 'profile' | 'clinical' | 'treatment' | 'payment' | 'terms';
export type StepState = 'done' | 'current' | 'todo';

export interface StepInfo {
  key: StepKey;
  label: string;
  state: StepState;
}

export interface Option {
  value: string;
  label: string;
  /** Shown but cannot be chosen (e.g. a doctor busy at the appointment time) */
  disabled?: boolean;
  /** For dependent dropdowns: only shown while the parent field has this value */
  parent?: string;
  /** Grade pictures (Norwood / Ludwig) */
  imageUrl?: string;
}

export interface FileItem {
  id: string;
  name: string;
  url: string;
  kind: 'photo' | 'history_document';
}

/* ---------------- step 1: profile ---------------- */

export interface ProfileData {
  name: string;
  /** Locked: it is the appointment's number */
  phone: string;
  age: string;
  gender: string;
  email: string;
  source: string;
  photo: FileItem | null;
  documents: FileItem[];
}

/* ---------------- step 2: clinical examination (schema driven) ---------------- */

export type FieldType = 'chips' | 'select' | 'text' | 'textarea' | 'number' | 'number_group' | 'grade';

/** Show a section / field only while values[field] is one of `in` */
export interface Condition {
  field: string;
  in: string[];
}

export interface SchemaField {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder: string;
  hint: string;
  options: Option[];
  /** chips: several answers allowed */
  multiple: boolean;
  /** chips / select: choosing one of these values asks for a short description (saved in `<key>_note`) */
  describeOn: string[];
  /** select: options are filtered by the value of this other field (Option.parent) */
  dependsOn: string;
  /** number_group: the boxes (Frontal / Occipital / Lesional) */
  parts: { key: string; label: string }[];
  /** number / number_group: text after the box, e.g. "/50" */
  suffix: string;
  /** Takes half the width */
  half: boolean;
  visibleWhen: Condition | null;
}

export interface SchemaSection {
  key: string;
  title: string;
  icon: string;
  visibleWhen: Condition | null;
  fields: SchemaField[];
}

export type FieldValue = string | string[] | Record<string, string>;
export type ClinicalValues = Record<string, FieldValue>;

/* ---------------- step 3: treatment ---------------- */

export interface TreatmentItem {
  treatmentId: string;
  sittings: string;
  gapDays: string;
  /** "YYYY-MM-DD" */
  startDate: string;
}

export interface TreatmentData {
  items: TreatmentItem[];
  suggestion: string;
}

export interface TreatmentLookup {
  value: string;
  label: string;
  pricePerSitting: number;
  maxSittings: number;
  defaultGapDays: number;
}

/* ---------------- step 4: payment ---------------- */

export type Decision = 'go_ahead' | 'consult_only';
export type DiscountType = 'percentage' | 'amount';
export type DiscountStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface PriceLine {
  treatment: string;
  pricePerSitting: number;
  sittings: number;
  gapDays: number | null;
  amount: number;
}

export interface DiscountData {
  enabled: boolean;
  type: DiscountType;
  value: string;
  reason: string;
  status: DiscountStatus;
  /** Rupees the manager approved (0 until approved) */
  approvedAmount: number;
  managerNote: string;
}

export interface PaymentModeField {
  key: string;
  label: string;
  required: boolean;
  placeholder: string;
}

export interface PaymentMode {
  value: string;
  label: string;
  icon: string;
  fields: PaymentModeField[];
}

export interface PaymentData {
  decision: Decision;
  priceLines: PriceLine[];
  total: number;
  discount: DiscountData;
  mode: string;
  /** Values of the chosen mode's extra fields, e.g. { transaction_id: "..." } */
  modeFields: Record<string, string>;
  advance: string;
  minAdvance: number;
  /** Consultation fee only: no fee is collected */
  freeConsultation: boolean;
  consultationFee: string;
  defaultConsultationFee: number;
}

/* ---------------- step 5: terms & invoice ---------------- */

export interface TermsStatus {
  smsState: 'sent' | 'not_sent';
  smsSentAt: string;
  acceptedState: 'accepted' | 'waiting' | 'not_required';
  acceptedAt: string;
  acceptedMethod: string;
  invoiceState: 'generated' | 'pending' | 'not_required';
  invoiceNumber: string;
  invoiceUrl: string;
  customerState: 'created' | 'not_created' | 'not_required';
  customerId: string;
  link: string;
  /** What this ending means: treatment (normal) or free consultation (Nill Card) */
  outcome: 'treatment' | 'nill_card';
}

/* ---------------- the whole consultation ---------------- */

export type ConsultationStatus = 'in_progress' | 'awaiting_terms' | 'completed' | 'nill_card';

export interface Consultation {
  id: string;
  appointmentId: string;
  status: ConsultationStatus;
  currentStep: StepKey;
  title: string;
  subtitle: string;
  steps: StepInfo[];
  profile: ProfileData;
  schema: SchemaSection[];
  clinical: ClinicalValues;
  treatment: TreatmentData;
  payment: PaymentData;
  terms: TermsStatus;
}

export interface ConsultationLookups {
  genders: Option[];
  sources: Option[];
  treatments: TreatmentLookup[];
  paymentModes: PaymentMode[];
}

export const STEP_ORDER: StepKey[] = ['profile', 'clinical', 'treatment', 'payment', 'terms'];

export const rupees = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
