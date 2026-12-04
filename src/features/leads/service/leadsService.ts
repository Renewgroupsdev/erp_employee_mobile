import { Api, ENDPOINTS } from '../../../core/api';
import { Lead, LeadForm, LeadOptions } from '../model/leads.types';

/**
 * LEADS DATA LAYER: the screens only call LeadsService, never the API or the sample list.
 *
 * true  = sample data held in memory (add / edit / delete work until the app restarts).
 * false = real API. Fill in the endpoints in core/api/config.ts and check the two mappers
 *         below (fromApi / toApi) against your response.
 */
const USE_MOCK = true;

/* ------------------------------------------------------------------ */
/*  Real API (used when USE_MOCK = false)                              */
/* ------------------------------------------------------------------ */

/** One lead as the API is expected to send it (snake_case) */
interface ApiLead {
  id: string | number;
  name: string;
  phone: string;
  pincode?: string | null;
  source?: string | null;
  gender?: Lead['gender'] | null;
  service_category?: string | null;
  service_request?: string | null;
  status: Lead['status'];
  belongs_to?: Lead['belongsTo'] | null;
  branch?: string | null;
  telecaller?: string | null;
  address?: string | null;
  reason?: string | null;
  created_at: string;
  next_follow_up?: string | null;
  contacted?: boolean;
}

const fromApi = (a: ApiLead): Lead => ({
  id: String(a.id),
  name: a.name,
  phone: a.phone,
  pincode: a.pincode ?? undefined,
  source: a.source ?? '',
  gender: a.gender ?? undefined,
  serviceCategory: a.service_category ?? '',
  serviceRequest: a.service_request ?? undefined,
  status: a.status,
  belongsTo: a.belongs_to ?? 'branch',
  branch: a.branch ?? '',
  telecaller: a.telecaller ?? 'Unassigned',
  address: a.address ?? undefined,
  reason: a.reason ?? undefined,
  createdAt: a.created_at,
  nextFollowUp: a.next_follow_up ?? undefined,
  contacted: a.contacted ?? a.status !== 'new',
});

const toApi = (f: LeadForm) => ({
  name: f.name.trim(),
  phone: f.phone,
  pincode: f.pincode || null,
  source: f.source || null,
  gender: f.gender || null,
  service_category: f.serviceCategory || null,
  status: f.status,
  belongs_to: f.belongsTo,
  branch: f.branch || null,
  telecaller: f.telecaller || null,
  address: f.address.trim() || null,
  reason: f.reason.trim() || null,
});

const apiService = {
  async list(signal?: AbortSignal): Promise<Lead[]> {
    const res = await Api.get<{ data: { items: ApiLead[] } }>(ENDPOINTS.LEADS, { signal });
    return res.data.items.map(fromApi);
  },
  async options(signal?: AbortSignal): Promise<LeadOptions> {
    const res = await Api.get<{ data: LeadOptions }>(ENDPOINTS.LEAD_OPTIONS, { signal });
    return res.data;
  },
  async create(form: LeadForm): Promise<Lead> {
    const res = await Api.post<{ data: ApiLead }>(ENDPOINTS.LEADS, toApi(form));
    return fromApi(res.data);
  },
  async update(id: string, form: LeadForm): Promise<Lead> {
    const res = await Api.put<{ data: ApiLead }>(ENDPOINTS.lead(id), toApi(form));
    return fromApi(res.data);
  },
  async remove(id: string): Promise<void> {
    await Api.delete(ENDPOINTS.lead(id));
  },
};

/* ------------------------------------------------------------------ */
/*  Mock (used when USE_MOCK = true)                                   */
/* ------------------------------------------------------------------ */

const MOCK_OPTIONS: LeadOptions = {
  sources: [
    'Hoarding / Banner',
    'Newspaper Ad',
    'Website',
    'WhatsApp',
    'Referral',
    'Walk-in',
    'Youtube',
    'Facebook',
    'Instagram',
    'Google Ads',
  ],
  services: ['Beard', 'Hair', 'Skin', 'Slimming', 'Combo'],
  branches: ['Common', 'Renew Madurai', 'Renew Chennai', 'Renew Bengaluru'],
  telecallers: ['Unassigned', 'Priya', 'Arun', 'Meena', 'Sakthi'],
};

const daysFromNow = (days: number, hour = 11) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

let mockLeads: Lead[] = [
  { id: 'LD-00060', name: 'Zelora Office', phone: '9994531592', source: 'WhatsApp', serviceCategory: 'Hair', status: 'new', belongsTo: 'branch', branch: 'Common', telecaller: 'Unassigned', createdAt: daysFromNow(0, 9), contacted: false },
  { id: 'LD-00059', name: 'Rajasathyavan', phone: '8526707524', source: 'WhatsApp', serviceCategory: 'Hair', status: 'new', belongsTo: 'branch', branch: 'Common', telecaller: 'Unassigned', createdAt: daysFromNow(0, 8), contacted: false },
  { id: 'LD-00058', name: 'Mohan', phone: '9854564558', source: 'Facebook', gender: 'male', serviceCategory: 'Hair', serviceRequest: 'Hair fall treatment', status: 'followUp', belongsTo: 'branch', branch: 'Renew Madurai', telecaller: 'Sakthi', createdAt: daysFromNow(-2), nextFollowUp: daysFromNow(0, 16), contacted: true },
  { id: 'LD-00057', name: 'Kaveri', phone: '7094120283', source: 'Instagram', gender: 'female', serviceCategory: 'Skin', status: 'followUp', belongsTo: 'branch', branch: 'Renew Madurai', telecaller: 'Priya', createdAt: daysFromNow(-4), nextFollowUp: daysFromNow(-1, 15), contacted: true },
  { id: 'LD-00056', name: 'Arun Prakash', phone: '7010181279', source: 'Instagram', gender: 'male', serviceCategory: 'Beard', status: 'contacted', belongsTo: 'franchise', branch: 'Renew Chennai', telecaller: 'Arun', createdAt: daysFromNow(-3), contacted: true },
  { id: 'LD-00055', name: 'Selvi M', phone: '7305877188', source: 'Google Ads', gender: 'female', serviceCategory: 'Slimming', status: 'converted', belongsTo: 'branch', branch: 'Renew Chennai', telecaller: 'Meena', createdAt: daysFromNow(-9), contacted: true },
  { id: 'LD-00054', name: 'Rajesh K', phone: '9600112233', source: 'Referral', gender: 'male', serviceCategory: 'Combo', status: 'lost', belongsTo: 'branch', branch: 'Renew Bengaluru', telecaller: 'Meena', createdAt: daysFromNow(-20), contacted: true },
  { id: 'LD-00053', name: 'Divya Menon', phone: '9876501234', source: 'Website', gender: 'female', serviceCategory: 'Skin', status: 'new', belongsTo: 'branch', branch: 'Renew Madurai', telecaller: 'Unassigned', createdAt: daysFromNow(-1), contacted: false },
];
let mockNext = 61;

/** Pretend the network takes a moment, so loading states are visible in development */
const wait = <T,>(value: T, ms = 60) => new Promise<T>(resolve => setTimeout(() => resolve(value), ms));

const fromForm = (f: LeadForm, base?: Lead): Lead => ({
  id: base?.id ?? `LD-${String(mockNext++).padStart(5, '0')}`,
  name: f.name.trim() || 'Unnamed lead',
  phone: f.phone,
  pincode: f.pincode || undefined,
  source: f.source,
  gender: f.gender || undefined,
  serviceCategory: f.serviceCategory,
  serviceRequest: base?.serviceRequest,
  status: f.status,
  belongsTo: f.belongsTo,
  branch: f.branch,
  telecaller: f.telecaller || 'Unassigned',
  address: f.address.trim() || undefined,
  reason: f.reason.trim() || undefined,
  createdAt: base?.createdAt ?? new Date().toISOString(),
  nextFollowUp: base?.nextFollowUp,
  contacted: base ? base.contacted || f.status !== 'new' : f.status !== 'new',
});

const mockService = {
  list: () => wait([...mockLeads]),
  options: () => wait(MOCK_OPTIONS, 150),
  async create(form: LeadForm) {
    const lead = fromForm(form);
    mockLeads = [lead, ...mockLeads];
    return wait(lead, 250);
  },
  async update(id: string, form: LeadForm) {
    const base = mockLeads.find(l => l.id === id);
    const lead = fromForm(form, base);
    mockLeads = mockLeads.map(l => (l.id === id ? lead : l));
    return wait(lead, 250);
  },
  async remove(id: string) {
    mockLeads = mockLeads.filter(l => l.id !== id);
    return wait(undefined, 200);
  },
};

export const LeadsService = USE_MOCK ? mockService : apiService;
