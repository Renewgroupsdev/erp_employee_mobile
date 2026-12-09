import { apiGet, apiList, apiPost, ENDPOINTS, ListQuery, Page } from '../../../core/api';
import { Customer, TreatmentInput } from '../model/customers';

/**
 * CUSTOMERS DATA LAYER (roles: admin all, manager + staff own branch).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Customers".
 */
export const CustomersService = {
  /** Filters: search, segment, status, payment, date, branch, page, perPage */
  async list(query?: ListQuery, signal?: AbortSignal): Promise<Page<Customer>> {
    return apiList<Customer>(ENDPOINTS.CUSTOMERS, query, { signal });
  },

  async get(id: string, signal?: AbortSignal): Promise<Customer | undefined> {
    return apiGet<Customer>(ENDPOINTS.customer(id), { signal });
  },

  /** Starts a treatment course and bills it (Add Treatment screen) */
  async startTreatment(input: TreatmentInput): Promise<Customer | undefined> {
    const { customerId, ...body } = input;
    return apiPost<Customer>(ENDPOINTS.customerTreatments(customerId), body);
  },
};
