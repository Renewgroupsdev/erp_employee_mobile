import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { Capabilities, FilterDef, Pagination, StatItem } from '../../../core/api';
import { AppAlert } from '../../../shared/alert';

/** What a list API (products, vendors ...) must answer: rows + the server's stats / filters / buttons */
export interface ResourcePage<T> {
  items: T[];
  pagination: Pagination;
  stats: StatItem[];
  filters: FilterDef[];
  capabilities: Capabilities;
}

export interface ResourceApi<T> {
  list(q: { page: number; perPage: number; search: string; filters: Record<string, string> }, signal?: AbortSignal): Promise<ResourcePage<T>>;
  remove(id: string): Promise<void>;
}

export interface ResourceRow {
  id: string;
  name: string;
}

const PER_PAGE = 20;

/** State and actions of a list screen. Stats, filters and buttons all come from the server's answer. */
export const useResourceList = <T extends ResourceRow>(api: ResourceApi<T>, noun: string) => {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<StatItem[]>([]);
  const [filterDefs, setFilterDefs] = useState<FilterDef[]>([]);
  const [capabilities, setCapabilities] = useState<Capabilities>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [applied, setApplied] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});

  const pageRef = useRef(1);
  const hasMoreRef = useRef(false);
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setApplied(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      busyRef.current = false;
      setError(null);
      if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const page = await api.list({ page: 1, perPage: PER_PAGE, search: applied, filters }, ctrl.signal);
        if (ctrl.signal.aborted) {
          return;
        }
        pageRef.current = 1;
        hasMoreRef.current = page.pagination.hasMore === true;
        setItems(page.items);
        setTotal(page.pagination.total ?? page.items.length);
        setStats(page.stats);
        setFilterDefs(page.filters);
        setCapabilities(page.capabilities);
      } catch (e) {
        if (!ctrl.signal.aborted) {
          setError(e instanceof Error ? e.message : `Could not load the ${noun}s.`);
        }
      } finally {
        if (!ctrl.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [api, noun, applied, filters],
  );

  // Reload when the screen is shown again (after add / edit) or a filter changes
  useFocusEffect(
    useCallback(() => {
      load();
      return () => abortRef.current?.abort();
    }, [load]),
  );

  const loadMore = useCallback(async () => {
    if (busyRef.current || !hasMoreRef.current || loading) {
      return;
    }
    busyRef.current = true;
    setLoadingMore(true);
    try {
      const next = pageRef.current + 1;
      const page = await api.list({ page: next, perPage: PER_PAGE, search: applied, filters });
      pageRef.current = next;
      hasMoreRef.current = page.pagination.hasMore === true;
      setItems(prev => [...prev, ...page.items.filter(n => !prev.some(p => p.id === n.id))]);
    } catch {
      // Keep what is shown; pulling to refresh retries
    } finally {
      busyRef.current = false;
      setLoadingMore(false);
    }
  }, [api, loading, applied, filters]);

  const setFilter = useCallback((key: string, value: string) => setFilters(prev => ({ ...prev, [key]: value })), []);
  const hasFilters = useMemo(() => !!query || Object.values(filters).some(Boolean), [query, filters]);
  const clearFilters = useCallback(() => {
    setQuery('');
    setFilters({});
  }, []);

  const deleting = useRef(false);
  const confirmDelete = useCallback(
    (p: T) => {
      AppAlert.show(`Delete ${noun}`, `Delete ${p.name}? This cannot be undone.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (deleting.current) {
              return;
            }
            deleting.current = true;
            try {
              await api.remove(p.id);
              load('refresh');
            } catch (e) {
              AppAlert.show('Could not delete', e instanceof Error ? e.message : 'Try again.');
            } finally {
              deleting.current = false;
            }
          },
        },
      ]);
    },
    [load, api, noun],
  );

  return {
    items, total, stats, filterDefs, capabilities, loading, refreshing, loadingMore, error,
    query, setQuery, filters, setFilter, hasFilters, clearFilters,
    reload: useCallback(() => load('refresh'), [load]),
    retry: useCallback(() => load('initial'), [load]),
    loadMore, confirmDelete,
  };
};
