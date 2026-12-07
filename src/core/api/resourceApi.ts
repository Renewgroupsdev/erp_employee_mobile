import Api from './ApiService';
import { camelizeKeys, snakeizeKeys } from './caseMap';
import { TokenStorage } from './tokenStorage';

/**
 * Shared helpers for every module service (contract: docs/API_COMPLETE_GUIDE.md, section A).
 *
 * - Every URL except auth/* is sent as  <role_id>/<path>   (the role id comes from login).
 * - Every response is  { success, code, message, data, meta, errors }.
 * - Every list is      data = { items, stats, filters, tabs, capabilities },  meta.pagination.
 * - Keys come back snake_case and are converted to camelCase here.
 */

export interface Pagination {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

/** One stat card of a list screen */
export interface StatItem {
  key: string;
  label: string;
  value: number;
  icon?: string;
  tone?: string;
  filled?: boolean;
}

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

/** A filter the server wants the screen to show (options differ by role) */
export interface FilterDef {
  key: string;
  label: string;
  type: 'select' | 'date' | 'text';
  icon?: string;
  value: string;
  options?: FilterOption[];
}

export interface TabDef {
  key: string;
  label: string;
  count?: number;
}

/** What the logged-in role may do on this screen (drives which buttons are shown) */
export interface Capabilities {
  create?: boolean;
  edit?: boolean;
  delete?: boolean;
  export?: boolean;
  [key: string]: boolean | undefined;
}

export interface Page<T> {
  items: T[];
  pagination: Pagination;
  stats?: StatItem[];
  filters?: FilterDef[];
  tabs?: TabDef[];
  capabilities?: Capabilities;
}

/** page / perPage / search / sort / order + any endpoint filter (guide: "List query") */
export interface ListQuery {
  page?: number;
  perPage?: number;
  search?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  [filter: string]: string | number | boolean | undefined;
}

interface Envelope<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
  meta?: { pagination?: unknown };
}

type Opts = { signal?: AbortSignal };

/** auth/* is the only group outside the role prefix */
const rolePath = (url: string): string => {
  if (url.startsWith('auth/')) {
    return url;
  }
  const roleId = TokenStorage.getRoleId();
  if (roleId === null || roleId === undefined || roleId === '') {
    throw new Error('No role id: log in first.');
  }
  return `${roleId}/${url}`;
};

/** Drops empty filters ('' / undefined / 'all') and converts the names to snake_case */
const toParams = (q?: ListQuery) => {
  const out: Record<string, string | number | boolean> = {};
  Object.entries(q ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== 'all') {
      out[k] = v;
    }
  });
  return snakeizeKeys<Record<string, string | number | boolean>>(out);
};

export const apiList = async <T>(
  url: string,
  query?: ListQuery,
  opts?: Opts & { map?: (raw: T) => T },
): Promise<Page<T>> => {
  const res = await Api.get<Envelope<unknown>>(rolePath(url), { params: toParams(query), signal: opts?.signal });
  const data = camelizeKeys<Omit<Page<T>, 'pagination'> & Record<string, unknown>>(res.data);
  const pagination = camelizeKeys<Pagination>(res.meta?.pagination ?? {});
  return { ...data, items: opts?.map ? data.items.map(opts.map) : data.items, pagination };
};

/** One object (GET /x) or one record (GET /x/{id}: the server wraps it as { item }) */
export const apiGet = async <T>(url: string, opts?: Opts & { params?: ListQuery; map?: (raw: T) => T }): Promise<T> => {
  const res = await Api.get<Envelope<unknown>>(rolePath(url), { params: toParams(opts?.params), signal: opts?.signal });
  const raw = camelizeKeys<Record<string, unknown>>(res.data);
  const data = ('item' in raw ? raw.item : raw) as T;
  return opts?.map ? opts.map(data) : data;
};

/** create / row action: the server answers { item } */
export const apiPost = async <T>(url: string, body?: unknown, opts?: Opts): Promise<T> => {
  const res = await Api.post<Envelope<unknown>>(rolePath(url), body === undefined ? undefined : snakeizeKeys(body), { signal: opts?.signal });
  const raw = camelizeKeys<Record<string, unknown>>(res.data);
  return (raw && 'item' in raw ? raw.item : raw) as T;
};

export const apiPut = async <T>(url: string, body: unknown, opts?: Opts): Promise<T> => {
  const res = await Api.put<Envelope<unknown>>(rolePath(url), snakeizeKeys(body), { signal: opts?.signal });
  const raw = camelizeKeys<Record<string, unknown>>(res.data);
  return (raw && 'item' in raw ? raw.item : raw) as T;
};

export const apiPatch = async <T>(url: string, body?: unknown, opts?: Opts): Promise<T> => {
  const res = await Api.patch<Envelope<unknown>>(rolePath(url), body === undefined ? undefined : snakeizeKeys(body), { signal: opts?.signal });
  const raw = camelizeKeys<Record<string, unknown>>(res.data);
  return (raw && 'item' in raw ? raw.item : raw) as T;
};

/** delete answers { id, deleted: true } */
export const apiDelete = async (url: string, opts?: Opts): Promise<{ id: string; deleted: boolean }> => {
  const res = await Api.delete<Envelope<{ id: string; deleted: boolean }>>(rolePath(url), { signal: opts?.signal });
  return res.data;
};

/* ------------------------------------------------------------------ */
/*  Mock-mode helpers: same shape as the API, so screens do not change  */
/* ------------------------------------------------------------------ */

/** Wraps a local list in the API page shape, with search + page / perPage like the server does */
export const mockPage = <T>(all: readonly T[], query: ListQuery = {}, searchIn: (item: T) => string = x => JSON.stringify(x)): Page<T> => {
  const text = (query.search ?? '').toString().trim().toLowerCase();
  const filtered = text ? all.filter(i => searchIn(i).toLowerCase().includes(text)) : [...all];
  const perPage = Number(query.perPage) || 20;
  const page = Number(query.page) || 1;
  const start = (page - 1) * perPage;
  return {
    items: filtered.slice(start, start + perPage),
    pagination: {
      page,
      perPage,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / perPage)),
      hasMore: start + perPage < filtered.length,
    },
  };
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-07" (API) -> "07 Dec 2026" (what the HR / Franchise / Branch screens show) */
export const isoToDisplay = (iso?: string | null): string => {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso ?? '';
};

/** Returns a copy of `row` with the listed ISO date fields shown as "07 Dec 2026" */
export const showDates = <T extends object>(row: T, fields: readonly (keyof T)[]): T => {
  const copy = { ...row } as Record<string, unknown>;
  fields.forEach(f => {
    copy[f as string] = isoToDisplay(copy[f as string] as string);
  });
  return copy as T;
};
