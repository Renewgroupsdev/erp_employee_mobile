import { apiList, Capabilities, Pagination, StatItem } from '../../../core/api';
import { InventoryKind, InventoryRow, toRow } from '../model/inventory';

export interface InventoryPage {
  items: InventoryRow[];
  pagination: Pagination;
  stats: StatItem[];
  capabilities: Capabilities;
}

/** INVENTORY DATA LAYER: always the real API; the endpoint comes from the menu response (or its default). */
export const InventoryService = {
  async list(kind: InventoryKind, endpoint: string, q: { page?: number; search?: string }, signal?: AbortSignal): Promise<InventoryPage> {
    const res = await apiList<Record<string, unknown>>(endpoint, { page: q.page ?? 1, perPage: 20, search: q.search || undefined }, { signal });
    return {
      items: res.items.map(r => toRow(kind, r)),
      pagination: res.pagination,
      stats: res.stats ?? [],
      capabilities: res.capabilities ?? {},
    };
  },
};
