import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { Capabilities, FilterOption, StatItem } from '../../../core/api';
import { AppAlert } from '../../../shared/alert';
import { EMPTY_FILTERS, Lookup, Treatment, TreatmentFilters } from '../model/treatments.types';
import { TreatmentsService } from '../service/treatmentsService';

const PER_PAGE = 20;

/** State and actions of the Treatment Management list. The screen only draws what this returns. */
export const useTreatmentsViewModel = () => {
  const [items, setItems] = useState<Treatment[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<StatItem[]>([]);
  const [categories, setCategories] = useState<Lookup[]>([]);
  const [statuses, setStatuses] = useState<FilterOption[]>([]);
  const [capabilities, setCapabilities] = useState<Capabilities>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TreatmentFilters>(EMPTY_FILTERS);
  // Search text is sent to the server after a short pause
  const [appliedQuery, setAppliedQuery] = useState('');

  const pageRef = useRef(1);
  const hasMoreRef = useRef(false);
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setAppliedQuery(filters.query), 400);
    return () => clearTimeout(t);
  }, [filters.query]);

  const serverFilters = useMemo<TreatmentFilters>(() => ({ ...filters, query: appliedQuery }), [filters, appliedQuery]);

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
        const page = await TreatmentsService.listPage({ page: 1, perPage: PER_PAGE, filters: serverFilters }, ctrl.signal);
        if (ctrl.signal.aborted) {
          return;
        }
        pageRef.current = 1;
        hasMoreRef.current = page.pagination.hasMore === true;
        setItems(page.items);
        setTotal(page.pagination.total ?? page.items.length);
        setStats(page.stats);
        setCategories(page.categories);
        setStatuses(page.statuses);
        setCapabilities(page.capabilities);
      } catch (e) {
        if (!ctrl.signal.aborted) {
          setError(e instanceof Error ? e.message : 'Could not load the treatments.');
        }
      } finally {
        if (!ctrl.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [serverFilters],
  );

  // Reload when the screen is shown again (after create / edit) or a filter changes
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
    const ctrl = abortRef.current ?? new AbortController();
    try {
      const next = pageRef.current + 1;
      const page = await TreatmentsService.listPage({ page: next, perPage: PER_PAGE, filters: serverFilters }, ctrl.signal);
      pageRef.current = next;
      hasMoreRef.current = page.pagination.hasMore === true;
      setItems(prev => [...prev, ...page.items.filter(n => !prev.some(p => p.id === n.id))]);
    } catch {
      // Keep what is shown; pulling to refresh retries
    } finally {
      busyRef.current = false;
      setLoadingMore(false);
    }
  }, [loading, serverFilters]);

  const setFilter = useCallback(<K extends keyof TreatmentFilters>(key: K, value: TreatmentFilters[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const hasFilters = useMemo(() => JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS), [filters]);
  const clearFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);
  const reload = useCallback(() => load('refresh'), [load]);
  const retry = useCallback(() => load('initial'), [load]);

  const confirmDelete = useCallback(
    (t: Treatment) => {
      AppAlert.show('Delete treatment', `Delete ${t.name}? This cannot be undone.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await TreatmentsService.remove(t.id);
              // Counts and stats come from the server: load them again
              load('refresh');
            } catch (e) {
              AppAlert.show('Could not delete', e instanceof Error ? e.message : 'Try again.');
            }
          },
        },
      ]);
    },
    [load],
  );

  return {
    items,
    total,
    stats,
    categories,
    statuses,
    capabilities,
    loading,
    refreshing,
    loadingMore,
    error,
    filters,
    hasFilters,
    setFilter,
    clearFilters,
    reload,
    retry,
    loadMore,
    confirmDelete,
  };
};
