import { Api, apiDelete, apiGet, apiPost, apiPut, camelizeKeys, ENDPOINTS, rolePath } from '../../../core/api';
import {
  Condition,
  Consultation,
  ConsultationLookups,
  DiscountData,
  FieldValue,
  FileItem,
  Option,
  PaymentData,
  PaymentMode,
  ProfileData,
  SchemaField,
  SchemaSection,
  StepKey,
  TermsStatus,
  TreatmentData,
  TreatmentLookup,
} from '../model/consultation.types';

/**
 * CONSULTATION DATA LAYER: always the real API (docs/APPOINTMENT_CONSULTATION_API.md).
 * Every PUT / POST answers with the whole consultation, so the screen just replaces its state.
 *
 * Keys of the clinical schema and of `clinical.values` are the server's own names (snake_case).
 * The api helpers camelCase every key of a response, so the schema's key names are camelCased
 * here too, and the helpers turn them back into snake_case on the way out.
 */

const toCamel = (k: string) => k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

type Raw = Record<string, any>;

const opt = (o: Raw): Option => ({
  value: String(o.value),
  label: String(o.label ?? o.value),
  disabled: o.disabled === true,
  parent: o.parent != null ? String(o.parent) : undefined,
  imageUrl: o.imageUrl ?? undefined,
});

const cond = (c?: Raw | null): Condition | null =>
  c && c.field ? { field: toCamel(String(c.field)), in: (c.in ?? []).map(String) } : null;

const field = (f: Raw): SchemaField => ({
  key: toCamel(String(f.key)),
  label: f.label ?? '',
  type: f.type ?? 'text',
  required: f.required === true,
  placeholder: f.placeholder ?? '',
  hint: f.hint ?? '',
  options: (f.options ?? []).map(opt),
  multiple: f.multiple === true,
  describeOn: (f.describeOn ?? []).map(String),
  dependsOn: f.dependsOn ? toCamel(String(f.dependsOn)) : '',
  parts: (f.parts ?? []).map((p: Raw) => ({ key: toCamel(String(p.key)), label: p.label ?? '' })),
  suffix: f.suffix ?? '',
  half: f.half === true,
  visibleWhen: cond(f.visibleWhen),
});

const section = (s: Raw): SchemaSection => ({
  key: String(s.key),
  title: s.title ?? '',
  icon: s.icon ?? 'grid',
  visibleWhen: cond(s.visibleWhen),
  fields: (s.fields ?? []).map(field),
});

const file = (f: Raw): FileItem => ({
  id: String(f.id),
  name: f.name ?? '',
  url: f.url ?? '',
  kind: f.kind === 'photo' ? 'photo' : 'history_document',
});

const str = (v: unknown) => (v == null ? '' : String(v));

const profile = (p: Raw): ProfileData => ({
  name: str(p.name),
  phone: str(p.phone),
  age: str(p.age),
  gender: str(p.gender),
  email: str(p.email),
  source: str(p.source),
  photo: p.photo ? file(p.photo) : null,
  documents: (p.documents ?? []).map(file),
});

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const treatment = (t: Raw): TreatmentData => {
  const items = (t.items ?? []).map((i: Raw) => ({
    treatmentId: str(i.treatmentId),
    sittings: str(i.sittings ?? 1),
    gapDays: str(i.gapDays ?? 30),
    startDate: str(i.startDate),
  }));
  // Nothing saved yet: start with one blank treatment card so the step is never empty
  return {
    items: items.length ? items : [{ treatmentId: '', sittings: '1', gapDays: '30', startDate: todayKey() }],
    suggestion: str(t.suggestion),
  };
};

const discount = (d: Raw = {}): DiscountData => ({
  enabled: d.enabled === true,
  type: d.type === 'amount' ? 'amount' : 'percentage',
  value: d.value ? str(d.value) : '',
  reason: str(d.reason),
  status: d.status ?? 'none',
  approvedAmount: Number(d.approvedAmount ?? 0),
  managerNote: str(d.managerNote),
});

const payment = (p: Raw): PaymentData => ({
  decision: p.decision === 'consult_only' ? 'consult_only' : 'go_ahead',
  priceLines: (p.priceLines ?? []).map((l: Raw) => ({
    treatment: str(l.treatment),
    pricePerSitting: Number(l.pricePerSitting ?? 0),
    sittings: Number(l.sittings ?? 1),
    gapDays: l.gapDays != null ? Number(l.gapDays) : null,
    amount: Number(l.amount ?? 0),
  })),
  total: Number(p.total ?? 0),
  discount: discount(p.discount),
  mode: str(p.mode),
  modeFields: Object.fromEntries(Object.entries((p.modeFields ?? {}) as Raw).map(([k, v]) => [k, str(v)])),
  advance: p.advance != null && p.advance !== '' ? str(p.advance) : '',
  minAdvance: Number(p.minAdvance ?? 0),
  freeConsultation: p.freeConsultation === true,
  consultationFee: p.consultationFee != null ? str(p.consultationFee) : '',
  defaultConsultationFee: Number(p.defaultConsultationFee ?? 0),
});

const terms = (t: Raw = {}): TermsStatus => ({
  smsState: t.smsState === 'sent' ? 'sent' : 'not_sent',
  smsSentAt: str(t.smsSentAt),
  acceptedState: t.acceptedState ?? 'waiting',
  acceptedAt: str(t.acceptedAt),
  acceptedMethod: str(t.acceptedMethod),
  invoiceState: t.invoiceState ?? 'pending',
  invoiceNumber: str(t.invoiceNumber),
  invoiceUrl: str(t.invoiceUrl),
  customerState: t.customerState ?? 'not_created',
  customerId: str(t.customerId),
  link: str(t.link),
  outcome: t.outcome === 'nill_card' ? 'nill_card' : 'treatment',
});

const consultation = (c: Raw): Consultation => ({
  id: str(c.id),
  appointmentId: str(c.appointmentId),
  status: c.status ?? 'in_progress',
  currentStep: c.currentStep ?? 'profile',
  title: c.title ?? 'Consultation Form',
  subtitle: c.subtitle ?? '',
  steps: (c.steps ?? []).map((s: Raw) => ({ key: s.key as StepKey, label: s.label ?? '', state: s.state ?? 'todo' })),
  profile: profile(c.profile ?? {}),
  schema: (c.clinical?.schema ?? []).map(section),
  // Values keep their camelCased keys (the schema keys above are camelCased the same way)
  clinical: (c.clinical?.values ?? {}) as Record<string, FieldValue>,
  treatment: treatment(c.treatment ?? {}),
  payment: payment(c.payment ?? {}),
  terms: terms(c.terms),
});

const lookups = (l: Raw = {}): ConsultationLookups => ({
  genders: (l.genders ?? []).map(opt),
  sources: (l.sources ?? []).map(opt),
  treatments: (l.treatments ?? []).map(
    (t: Raw): TreatmentLookup => ({
      value: String(t.value),
      label: t.label ?? '',
      pricePerSitting: Number(t.pricePerSitting ?? 0),
      maxSittings: Number(t.maxSittings ?? 1),
      defaultGapDays: Number(t.defaultGapDays ?? 30),
    }),
  ),
  paymentModes: (l.paymentModes ?? []).map(
    (m: Raw): PaymentMode => ({
      value: String(m.value),
      label: m.label ?? '',
      icon: m.icon ?? 'receipt',
      fields: (m.fields ?? []).map((f: Raw) => ({
        key: toCamel(String(f.key)),
        label: f.label ?? '',
        required: f.required === true,
        placeholder: f.placeholder ?? '',
      })),
    }),
  ),
});

export interface ConsultationBundle {
  consultation: Consultation;
  lookups: ConsultationLookups;
}

/** Body of PUT consultation/clinical keeps the server's key names: values were camelCased on the way in */
export const ConsultationService = {
  /** GET appointments/{id}/consultation : every step + the dropdown data */
  async get(appointmentId: string, signal?: AbortSignal): Promise<ConsultationBundle> {
    const res = await apiGet<{ consultation: Raw; lookups?: Raw }>(ENDPOINTS.consultation(appointmentId), { signal });
    return { consultation: consultation(res.consultation), lookups: lookups(res.lookups) };
  },

  /** PUT appointments/{id}/consultation/<step> : saves one step, answers the whole consultation */
  async saveStep(appointmentId: string, step: Exclude<StepKey, 'terms'>, body: unknown): Promise<Consultation> {
    const res = await apiPut<{ consultation: Raw }>(ENDPOINTS.consultationStep(appointmentId, step), body);
    return consultation(res.consultation);
  },

  /** POST consultation/discount-request : sends the discount to the branch manager */
  async requestDiscount(appointmentId: string, body: { type: string; value: number; reason: string }): Promise<Consultation> {
    const res = await apiPost<{ consultation: Raw }>(ENDPOINTS.consultationDiscount(appointmentId), body);
    return consultation(res.consultation);
  },

  /** GET consultation/terms : latest SMS / acceptance / invoice / customer state */
  async terms(appointmentId: string, signal?: AbortSignal): Promise<{ terms: TermsStatus; status: Consultation['status'] }> {
    const res = await apiGet<{ terms: Raw; status?: Consultation['status'] }>(ENDPOINTS.consultationTerms(appointmentId), { signal });
    return { terms: terms(res.terms), status: res.status ?? 'awaiting_terms' };
  },

  /** POST consultation/terms/resend | accept-in-person */
  async termsAction(appointmentId: string, action: 'resend' | 'accept-in-person'): Promise<Consultation> {
    const res = await apiPost<{ consultation: Raw }>(ENDPOINTS.consultationTermsAction(appointmentId, action));
    return consultation(res.consultation);
  },

  /** POST consultation/files (multipart): a profile photo or a history document */
  async upload(
    appointmentId: string,
    kind: FileItem['kind'],
    f: { uri: string; name: string; type: string },
    onProgress?: (percent: number) => void,
  ): Promise<FileItem> {
    const form = new FormData();
    form.append('kind', kind);
    form.append('file', f as unknown as Blob);
    const res = await Api.upload<{ data: Raw }>(rolePath(ENDPOINTS.consultationFiles(appointmentId)), form, onProgress);
    const data = camelizeKeys<Raw>(res.data);
    return file(data.item ?? data);
  },

  async removeFile(appointmentId: string, fileId: string): Promise<void> {
    await apiDelete(ENDPOINTS.consultationFile(appointmentId, fileId));
  },
};
