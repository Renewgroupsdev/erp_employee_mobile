import { apiGet, apiPost, apiPut, ENDPOINTS } from '../../../core/api';
import {
  AppointmentFormValues,
  AppointmentLookups,
  Availability,
  LocationKind,
  Option,
  Period,
  Slot,
  VisitorProfile,
} from '../model/appointmentForm';
import { Gender } from '../model/appointments';

/**
 * ADD / EDIT APPOINTMENT DATA LAYER: always the real API (docs/APPOINTMENT_CONSULTATION_API.md).
 * apiGet / apiPost / apiPut convert snake_case <-> camelCase.
 */

type RawOption = { value: string | number; label: string };
const opts = (list?: RawOption[] | null): Option[] =>
  (list ?? []).map(o => ({ value: String(o.value), label: o.label }));

interface RawLookups {
  genders?: RawOption[];
  sources?: RawOption[];
  kinds?: RawOption[];
  locations?: { branch?: RawOption[]; franchise?: RawOption[] };
  slotMinutes?: number;
  bookingWindowDays?: number;
  defaultKind?: LocationKind;
  defaultLocationId?: string | number | null;
}

interface RawValues {
  phone?: string | null;
  name?: string | null;
  email?: string | null;
  gender?: Gender | null;
  age?: string | number | null;
  address?: string | null;
  pincode?: string | null;
  source?: string | null;
  kind?: LocationKind | null;
  locationId?: string | number | null;
  date?: string | null;
  time?: string | null;
  doctorId?: string | number | null;
  notes?: string | null;
}

const KINDS_FALLBACK: Option[] = [
  { value: 'branch', label: 'Branch' },
  { value: 'franchise', label: 'Franchise' },
];

const toValues = (v: RawValues): AppointmentFormValues => ({
  phone: v.phone ?? '',
  name: v.name ?? '',
  email: v.email ?? '',
  gender: v.gender ?? '',
  age: v.age != null ? String(v.age) : '',
  address: v.address ?? '',
  pincode: v.pincode ?? '',
  source: v.source ?? '',
  kind: v.kind ?? 'branch',
  locationId: v.locationId != null ? String(v.locationId) : '',
  date: v.date ?? '',
  time: v.time ?? '',
  doctorId: v.doctorId != null ? String(v.doctorId) : '',
  notes: v.notes ?? '',
});

export interface AppointmentFormData {
  lookups: AppointmentLookups;
  /** Saved values when editing, otherwise null */
  values: AppointmentFormValues | null;
}

interface RawAvailability {
  slotMinutes?: number;
  notice?: string | null;
  periods?: {
    key: string;
    label: string;
    range?: string | null;
    free?: number | null;
    slots?: { time: string; state?: Slot['state'] | null; doctors?: RawOption[] | null }[] | null;
  }[];
}

export const AppointmentFormService = {
  /** GET appointments/form?id= : dropdown data, and the saved values when `id` is given */
  async form(id?: string, signal?: AbortSignal): Promise<AppointmentFormData> {
    const res = await apiGet<{ lookups?: RawLookups; values?: RawValues | null }>(ENDPOINTS.APPOINTMENT_FORM, {
      params: id ? { id } : undefined,
      signal,
    });
    const l = res.lookups ?? {};
    return {
      lookups: {
        genders: l.genders?.length
          ? opts(l.genders)
          : [
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
              { value: 'other', label: 'Other' },
            ],
        sources: opts(l.sources),
        kinds: l.kinds?.length ? opts(l.kinds) : KINDS_FALLBACK,
        locations: { branch: opts(l.locations?.branch), franchise: opts(l.locations?.franchise) },
        slotMinutes: l.slotMinutes ?? 45,
        bookingWindowDays: l.bookingWindowDays ?? 14,
        defaultKind: l.defaultKind ?? 'branch',
        defaultLocationId: l.defaultLocationId != null ? String(l.defaultLocationId) : '',
      },
      values: res.values ? toValues(res.values) : null,
    };
  },

  /** GET appointments/lookup?phone= : details of a returning visitor, null for a new one */
  async visitor(phone: string, signal?: AbortSignal): Promise<VisitorProfile | null> {
    const res = await apiGet<{ found?: boolean; profile?: RawValues | null }>(ENDPOINTS.APPOINTMENT_LOOKUP, {
      params: { phone },
      signal,
    });
    if (!res.found || !res.profile) {
      return null;
    }
    const p = toValues(res.profile);
    return {
      name: p.name,
      email: p.email,
      gender: p.gender,
      age: p.age,
      address: p.address,
      pincode: p.pincode,
      source: p.source,
    };
  },

  /** GET appointments/availability : free slots and free doctors of a day at one branch / franchise */
  async availability(
    q: { date: string; kind: LocationKind; locationId: string; excludeId?: string },
    signal?: AbortSignal,
  ): Promise<Availability> {
    const res = await apiGet<RawAvailability>(ENDPOINTS.APPOINTMENT_AVAILABILITY, {
      params: { date: q.date, kind: q.kind, locationId: q.locationId, excludeId: q.excludeId },
      signal,
    });
    const periods: Period[] = (res.periods ?? []).map(p => {
      const slots: Slot[] = (p.slots ?? []).map(s => ({
        time: s.time,
        state: s.state ?? 'free',
        doctors: opts(s.doctors),
      }));
      return {
        key: p.key,
        label: p.label,
        range: p.range ?? '',
        free: p.free ?? slots.filter(s => s.state === 'free').length,
        slots,
      };
    });
    return { slotMinutes: res.slotMinutes ?? 45, periods, notice: res.notice ?? '' };
  },

  /** Body for POST / PUT (the api helpers turn the keys into snake_case) */
  body(v: AppointmentFormValues) {
    return {
      phone: v.phone,
      name: v.name.trim(),
      email: v.email.trim() || null,
      gender: v.gender || null,
      age: v.age ? parseInt(v.age, 10) : null,
      address: v.address.trim() || null,
      pincode: v.pincode || null,
      source: v.source || null,
      kind: v.kind,
      locationId: v.locationId,
      date: v.date,
      time: v.time,
      doctorId: v.doctorId,
      notes: v.notes.trim() || null,
    };
  },

  /** POST appointments : returns the new appointment id */
  async create(v: AppointmentFormValues): Promise<string> {
    const item = await apiPost<{ id: string | number }>(ENDPOINTS.APPOINTMENTS, AppointmentFormService.body(v));
    return String(item.id);
  },

  /** PUT appointments/{id} */
  async update(id: string, v: AppointmentFormValues): Promise<void> {
    await apiPut(ENDPOINTS.appointment(id), AppointmentFormService.body(v));
  },
};
