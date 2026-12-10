import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { AppAlert } from '../../../shared/alert';
import { FilterOption, StatItem } from '../../../core/api';
import { EMPTY_FILTERS, Lead, LeadFilters, LeadOptions } from '../model/leads.types';
import { LeadsService } from '../service/leadsService';

const NO_OPTIONS: LeadOptions = { sources: [], services: [], branches: [], telecallers: [] };
const PER_PAGE = 20;

/** State and actions of the Lead Management list. The screen only draws what this returns. */
export const useLeadsViewModel = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<StatItem[]>([]);
  const [statusOptions, setStatusOptions] = useState<FilterOption[]>([]);
  const [options, setOptions] = useState<LeadOptions>(NO_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LeadFilters>(EMPTY_FILTERS);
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

  const serverFilters = useMemo<LeadFilters>(
    () => ({ ...filters, query: appliedQuery }),
    [filters, appliedQuery],
  );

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
        const page = await LeadsService.listPage(
          { page: 1, perPage: PER_PAGE, filters: serverFilters },
          ctrl.signal,
        );
        if (ctrl.signal.aborted) {
          return;
        }
        pageRef.current = 1;
        hasMoreRef.current = page.pagination.hasMore === true;
        setLeads(page.items);
        setTotal(page.pagination.total ?? page.items.length);
        setStats(page.stats);
        setOptions(page.options);
        setStatusOptions(page.statusOptions);
      } catch (e) {
        if (!ctrl.signal.aborted) {
          setError(e instanceof Error ? e.message : 'Could not load the leads.');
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

  // Reload when the screen is shown again (e.g. after adding or editing a lead) or a filter changes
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
      const page = await LeadsService.listPage(
        { page: next, perPage: PER_PAGE, filters: serverFilters },
        ctrl.signal,
      );
      pageRef.current = next;
      hasMoreRef.current = page.pagination.hasMore === true;
      setLeads(prev => [...prev, ...page.items.filter(n => !prev.some(p => p.id === n.id))]);
    } catch {
      // Keep what is shown; pulling to refresh retries
    } finally {
      busyRef.current = false;
      setLoadingMore(false);
    }
  }, [loading, serverFilters]);

  const setFilter = useCallback(<K extends keyof LeadFilters>(key: K, value: LeadFilters[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const hasFilters = useMemo(
    () => JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS),
    [filters],
  );
  const clearFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);
  const reload = useCallback(() => load('refresh'), [load]);
  const retry = useCallback(() => load('initial'), [load]);

  const confirmDelete = useCallback(
    (lead: Lead) => {
      AppAlert.show('Delete lead', `Delete ${lead.name} (${lead.id})? This cannot be undone.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await LeadsService.remove(lead.id);
              setLeads(prev => prev.filter(l => l.id !== lead.id));
              setTotal(t => Math.max(0, t - 1));
              setStats(prev =>
                prev.map(x => (x.key === 'total' ? { ...x, value: Math.max(0, x.value - 1) } : x)),
              );
            } catch (e) {
              AppAlert.show('Could not delete', e instanceof Error ? e.message : 'Try again.');
            }
          },
        },
      ]);
    },
    [],
  );

  return {
    leads,
    total,
    stats,
    options,
    statusOptions,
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
