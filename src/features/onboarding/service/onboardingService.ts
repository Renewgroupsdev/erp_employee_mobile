import { Api, apiDelete, apiGet, apiPut, camelizeKeys, ENDPOINTS, rolePath } from '../../../core/api';
import { PickedFile } from '../../consultation/service/filePicker';
import { KycDocument } from '../../hr/model/employeeForm';
import { employeeForm, kycDocument, opts } from '../../hr/service/employeeFormService';
import { Onboarding, stepsOf } from '../model/onboarding';

type Raw = Record<string, any>;

const text = (v: unknown) => (v === null || v === undefined ? '' : String(v));

const parse = (r: Raw): Onboarding => {
  const { kyc, statutory } = employeeForm({ kyc: r.kyc ?? {}, statutory: r.statutory ?? {} });
  return {
    completed: r.completed === true,
    deadline: text(r.deadline),
    message: text(r.message),
    steps: stepsOf(r.steps),
    kycTypes: opts(r.lookups?.kycTypes),
    requiredDocuments: Array.isArray(r.requiredDocuments) ? r.requiredDocuments.map(String) : [],
    kyc,
    statutory,
  };
};

/** The logged-in employee's own details: the server knows who it is from the token. Every save answers with the same data as load(). */
export const OnboardingService = {
  load: async (signal?: AbortSignal) => parse(await apiGet<Raw>(ENDPOINTS.ONBOARDING, { signal })),

  saveStep: async (step: string, body: unknown) => parse(await apiPut<Raw>(ENDPOINTS.onboardingStep(step), body)),

  async uploadDocument(type: string, number: string, f: PickedFile): Promise<KycDocument> {
    const form = new FormData();
    form.append('type', type);
    form.append('number', number);
    form.append('file', f as unknown as Blob);
    const res = await Api.upload<{ data: Raw }>(rolePath(ENDPOINTS.ONBOARDING_DOCUMENTS), form);
    const d = camelizeKeys<Raw>(res.data);
    return kycDocument(d.item ?? d);
  },

  async removeDocument(id: string): Promise<void> {
    await apiDelete(ENDPOINTS.onboardingDocument(id));
  },
};
