import { Api, ENDPOINTS } from '../../../core/api';
import { LeadsService } from '../../leads/service/leadsService';
import { CallNote, FollowUp, FollowUpDetail } from '../model/followUps.types';
import { LEAD_STATUS_LABELS } from '../../leads/model/leads.types';

/**
 * FOLLOW-UPS DATA LAYER: the screens only call FollowUpsService.
 *
 * true  = sample data in memory.
 * false = real API: set the path in core/api/config.ts (Endpoints.FOLLOW_UPS) and check the
 *         mapper `fromApi` below against your response.
 *
 * The sample rows use the lead ids of the Lead Management sample data (LD-000xx), so View and
 * Edit open a real sample lead.
 */
const USE_MOCK = true;

/** One follow-up as the API is expected to send it (snake_case) */
interface ApiFollowUp {
  id: string | number;
  lead_id: string | number;
  name: string;
  phone: string;
  source?: string | null;
  service_category?: string | null;
  branch?: string | null;
  telecaller?: string | null;
  type: FollowUp['type'];
  state: FollowUp['state'];
  count?: number;
  date?: string | null;
}

const fromApi = (a: ApiFollowUp): FollowUp => ({
  id: String(a.id),
  leadId: String(a.lead_id),
  name: a.name,
  phone: a.phone,
  source: a.source ?? '',
  serviceCategory: a.service_category ?? '',
  branch: a.branch ?? '',
  telecaller: a.telecaller ?? 'Unassigned',
  type: a.type,
  state: a.state,
  count: a.count ?? 0,
  date: a.date ?? undefined,
});

/** The detail response: the follow-up fields plus the lead's extra fields and the notes */
interface ApiFollowUpDetail extends ApiFollowUp {
  lead_status?: string | null;
  gender?: FollowUpDetail['gender'] | null;
  service_request?: string | null;
  notes?: { id: string | number; author: string; at: string; text: string }[];
}

const apiService = {
  async list(signal?: AbortSignal): Promise<FollowUp[]> {
    const res = await Api.get<{ data: { items: ApiFollowUp[] } }>(ENDPOINTS.FOLLOW_UPS, { signal });
    return res.data.items.map(fromApi);
  },
  async get(id: string, signal?: AbortSignal): Promise<FollowUpDetail> {
    const res = await Api.get<{ data: ApiFollowUpDetail }>(ENDPOINTS.followUp(id), { signal });
    const a = res.data;
    return {
      ...fromApi(a),
      leadStatus: a.lead_status ?? '',
      gender: a.gender ?? undefined,
      serviceRequest: a.service_request ?? undefined,
      notes: (a.notes ?? []).map(n => ({ ...n, id: String(n.id) })),
    };
  },
};

const at = (days: number, hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const MOCK: FollowUp[] = [
  { id: 'F1', leadId: 'LD-00058', name: 'Mohan', phone: '9854564558', source: 'Facebook', serviceCategory: 'Hair', branch: 'Renew Madurai', telecaller: 'Sakthi', type: 'call', state: 'pending', count: 2, date: at(0, 16) },
  { id: 'F2', leadId: 'LD-00060', name: 'Zelora Office', phone: '9994531592', source: 'WhatsApp', serviceCategory: 'Hair', branch: 'Common', telecaller: 'Priya', type: 'whatsapp', state: 'pending', count: 1, date: at(0, 11) },
  { id: 'F3', leadId: 'LD-00057', name: 'Kaveri', phone: '7094120283', source: 'Instagram', serviceCategory: 'Skin', branch: 'Renew Madurai', telecaller: 'Priya', type: 'call', state: 'pending', count: 3, date: at(-1, 15) },
  { id: 'F4', leadId: 'LD-00056', name: 'Arun Prakash', phone: '7010181279', source: 'Instagram', serviceCategory: 'Beard', branch: 'Renew Chennai', telecaller: 'Arun', type: 'visit', state: 'pending', count: 0, date: at(2, 10) },
  { id: 'F5', leadId: 'LD-00055', name: 'Selvi M', phone: '7305877188', source: 'Google Ads', serviceCategory: 'Slimming', branch: 'Renew Chennai', telecaller: 'Meena', type: 'call', state: 'completed', count: 4, date: at(-2, 12) },
  { id: 'F6', leadId: 'LD-00053', name: 'Divya Menon', phone: '9876501234', source: 'Website', serviceCategory: 'Skin', branch: 'Renew Madurai', telecaller: 'Meena', type: 'visit', state: 'appointment', count: 2, date: at(1, 17) },
  { id: 'F7', leadId: 'LD-00059', name: 'Rajasathyavan', phone: '8526707524', source: 'WhatsApp', serviceCategory: 'Hair', branch: 'Common', telecaller: 'Unassigned', type: 'call', state: 'pending', count: 0 },
];

const wait = <T,>(value: T, ms = 60) => new Promise<T>(resolve => setTimeout(() => resolve(value), ms));

/** Sample call notes by follow-up id */
const MOCK_NOTES: Record<string, CallNote[]> = {
  F1: [
    { id: 'n1', author: 'Sakthi', at: at(-1, 15), text: 'Asked about hair fall treatment price. Will confirm after talking to family.' },
    { id: 'n2', author: 'Sakthi', at: at(-3, 11), text: 'First call done. Interested in a consultation this week.' },
  ],
  F3: [{ id: 'n3', author: 'Priya', at: at(-2, 14), text: 'Call back needed, was in a meeting.' }],
  F5: [{ id: 'n4', author: 'Meena', at: at(-2, 12), text: 'Booked the slimming package. Payment done.' }],
};

const mockService = {
  list: () => wait([...MOCK]),
  async get(id: string): Promise<FollowUpDetail> {
    const item = MOCK.find(f => f.id === id);
    if (!item) {
      throw new Error('Follow-up not found.');
    }
    // Gender, service request and status live on the lead
    const leads = await LeadsService.list();
    const lead = leads.find(l => l.id === item.leadId);
    return wait({
      ...item,
      leadStatus: lead ? LEAD_STATUS_LABELS[lead.status] : 'New Lead',
      gender: lead?.gender,
      serviceRequest: lead?.serviceRequest,
      notes: MOCK_NOTES[id] ?? [],
    });
  },
};

export const FollowUpsService = USE_MOCK ? mockService : apiService;
