import { apiDelete, apiGet, apiList, apiPost, apiPut, ENDPOINTS, ListQuery, Page } from '../../../core/api';
import { Appointment } from '../model/appointments';

/**
 * APPOINTMENTS DATA LAYER (roles: admin all, manager + staff own branch).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Appointments". Always the real API.
 */

export type NewAppointment = Omit<Appointment, 'id' | 'status' | 'payment'>;

export const AppointmentsService = {
  async list(query?: ListQuery, signal?: AbortSignal): Promise<Page<Appointment>> {
    return apiList<Appointment>(ENDPOINTS.APPOINTMENTS, query, { signal });
  },

  async get(id: string, signal?: AbortSignal): Promise<Appointment> {
    return apiGet<Appointment>(ENDPOINTS.appointment(id), { signal });
  },

  async create(input: NewAppointment): Promise<Appointment> {
    return apiPost<Appointment>(ENDPOINTS.APPOINTMENTS, input);
  },

  async update(id: string, input: Partial<Appointment>): Promise<Appointment> {
    return apiPut<Appointment>(ENDPOINTS.appointment(id), input);
  },

  /** Cancels the appointment (the server keeps it with status "cancelled") */
  async cancel(id: string): Promise<void> {
    await apiDelete(ENDPOINTS.appointment(id));
  },
};
