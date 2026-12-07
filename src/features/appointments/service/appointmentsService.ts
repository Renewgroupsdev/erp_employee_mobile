import { apiDelete, apiGet, apiList, apiPost, apiPut, ENDPOINTS, ListQuery, mockPage, Page } from '../../../core/api';
import { addAppointment, Appointment, AppointmentStatus, getAppointments, setAppointmentStatus } from '../model/appointments';

/**
 * APPOINTMENTS DATA LAYER (roles: admin all, manager + staff own branch).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Appointments".
 * true  = the in-memory list in model/appointments.ts, false = real API
 */
const USE_MOCK = true;

export type NewAppointment = Omit<Appointment, 'id' | 'status' | 'payment'>;

export const AppointmentsService = {
  async list(query?: ListQuery, signal?: AbortSignal): Promise<Page<Appointment>> {
    if (USE_MOCK) {
      const rows = getAppointments().filter(
        a => (!query?.status || a.status === query.status) && (!query?.date || a.date === query.date),
      );
      return mockPage(rows, query, a => `${a.name} ${a.phone} ${a.doctor} ${a.id}`);
    }
    return apiList<Appointment>(ENDPOINTS.APPOINTMENTS, query, { signal });
  },

  async get(id: string, signal?: AbortSignal): Promise<Appointment | undefined> {
    if (USE_MOCK) {
      return getAppointments().find(a => a.id === id);
    }
    return apiGet<Appointment>(ENDPOINTS.appointment(id), { signal });
  },

  async create(input: NewAppointment): Promise<Appointment> {
    if (USE_MOCK) {
      return addAppointment(input);
    }
    return apiPost<Appointment>(ENDPOINTS.APPOINTMENTS, input);
  },

  async setStatus(id: string, status: AppointmentStatus): Promise<void> {
    if (!USE_MOCK) {
      await apiPut(ENDPOINTS.appointment(id), { status });
    }
    setAppointmentStatus(id, status);
  },

  /** Cancels the appointment (the server keeps it with status "cancelled") */
  async cancel(id: string): Promise<void> {
    if (!USE_MOCK) {
      await apiDelete(ENDPOINTS.appointment(id));
    }
    setAppointmentStatus(id, 'cancelled');
  },
};
