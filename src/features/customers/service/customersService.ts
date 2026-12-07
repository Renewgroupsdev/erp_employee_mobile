import { apiGet, apiList, apiPost, ENDPOINTS, ListQuery, mockPage, Page } from '../../../core/api';
import { Customer, getCustomers, startTreatment, TreatmentInput } from '../model/customers';

/**
 * CUSTOMERS DATA LAYER (roles: admin all, manager + staff own branch).
 * Contract: docs/API_COMPLETE_GUIDE.md -> "Customers".
 * true  = the in-memory list in model/customers.ts, false = real API
 */
const USE_MOCK = true;

export const CustomersService = {
  async list(query?: ListQuery, signal?: AbortSignal): Promise<Page<Customer>> {
    if (USE_MOCK) {
      const rows = getCustomers().filter(
        c => (!query?.segment || c.segment === query.segment) && (!query?.status || c.status === query.status),
      );
      return mockPage(rows, query, c => `${c.name} ${c.phone} ${c.id}`);
    }
    return apiList<Customer>(ENDPOINTS.CUSTOMERS, query, { signal });
  },

  async get(id: string, signal?: AbortSignal): Promise<Customer | undefined> {
    if (USE_MOCK) {
      return getCustomers().find(c => c.id === id);
    }
    return apiGet<Customer>(ENDPOINTS.customer(id), { signal });
  },

  /** Starts a treatment course and bills it (Add Treatment screen) */
  async startTreatment(input: TreatmentInput): Promise<Customer | undefined> {
    if (USE_MOCK) {
      startTreatment(input);
      return getCustomers().find(c => c.id === input.customerId);
    }
    const { customerId, ...body } = input;
    return apiPost<Customer>(ENDPOINTS.customerTreatments(customerId), body);
  },
};
