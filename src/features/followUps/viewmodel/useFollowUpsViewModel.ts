import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ListQuery } from '../../../core/api';
import { useCallAnswered } from '../../callOutcome/viewmodel/useCallAnswered';
import {
  EMPTY_FOLLOW_UP_FILTERS,
  FollowUp,
  FollowUpDateFilter,
  FollowUpFilters,
  FollowUpOptions,
  FollowUpStats,
} from '../model/followUps.types';
import { FollowUpsService } from '../service/followUpsService';

const PER_PAGE = 20;
const NO_OPTIONS: FollowUpOptions = { sources: [], branches: [], telecallers: [] };

const toQuery = (f: FollowUpFilters, page: number, search: string): ListQuery => ({
  page,
  perPage: PER_PAGE,
  search,
  state: f.state,
  type: f.type,
  source: f.source,
  branch: f.branch,
  telecaller: f.telecaller,
  date: f.date,
});

/** State of the Follow-Ups list: server search / filters / paging + the stats cards. startDate = the date filter to start with. */
export const useFollowUpsViewModel = (startDate: FollowUpDateFilter = 'all') => {
  const [items, setItems] = useState<FollowUp[]>([]);
  const [stats, setStats] = useState<FollowUpStats | null>(null);
  const [options, setOptions] = useState<FollowUpOptions>(NO_OPTIONS);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FollowUpFilters>({ ...EMPTY_FOLLOW_UP_FILTERS, date: startDate });
  const [search, setSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const pageRef = useRef(1);
  const abortRef = useRef<AbortController | null>(null);

  // Debounce the search box
  useEffect(() => {
    const t = setTimeout(() => setSearch(filters.query.trim()), 400);
    return () => clearTimeout(t);
  }, [filters.query]);

  const { state, type, source, branch, telecaller, date } = filters;

  useEffect(() => {
    const ctrl = new AbortController();
    abortRef.current?.abort();
    abortRef.current = ctrl;
    setError(null);
    pageRef.current = 1;
    const f = { ...EMPTY_FOLLOW_UP_FILTERS, state, type, source, branch, telecaller, date };
    Promise.all([
      FollowUpsService.list(toQuery(f, 1, search), ctrl.signal),
      FollowUpsService.stats(ctrl.signal).catch(() => null),
    ])
      .then(([page, s]) => {
        setItems(page.items);
        setTotal(page.pagination.total ?? page.items.length);
        setHasMore(!!page.pagination.hasMore);
        setStats(s);
        // keep the dropdown lists once known (the server may narrow them by the active filter)
        setOptions(prev => ({
          sources: page.options.sources.length ? page.options.sources : prev.sources,
          branches: page.options.branches.length ? page.options.branches : prev.branches,
          telecallers: page.options.telecallers.length ? page.options.telecallers : prev.telecallers,
        }));
      })
      .catch(e => {
        if (ctrl.signal.aborted) {
          return;
        }
        setItems([]);
        setError(e instanceof Error ? e.message : 'Could not load the follow-ups.');
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => ctrl.abort();
  }, [state, type, source, branch, telecaller, date, search, reloadKey]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore || loading) {
      return;
    }
    setLoadingMore(true);
    try {
      const next = pageRef.current + 1;
      const f = { ...EMPTY_FOLLOW_UP_FILTERS, state, type, source, branch, telecaller, date };
      const page = await FollowUpsService.list(toQuery(f, next, search));
      pageRef.current = next;
      setItems(prev => [...prev, ...page.items]);
      setHasMore(!!page.pagination.hasMore);
    } catch {
      // keep what is shown; pull to refresh retries
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, loadingMore, loading, state, type, source, branch, telecaller, date, search]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadKey(k => k + 1);
  }, []);
  const refresh = useCallback(() => {
    setRefreshing(true);
    setReloadKey(k => k + 1);
  }, []);
  useCallAnswered(refresh);

  const setFilter = useCallback(
    <K extends keyof FollowUpFilters>(key: K, value: FollowUpFilters[K]) => {
      if (key !== 'query') {
        setLoading(true);
      }
      setFilters(prev => ({ ...prev, [key]: value }));
    },
    [],
  );
  const hasFilters = useMemo(
    () => JSON.stringify(filters) !== JSON.stringify(EMPTY_FOLLOW_UP_FILTERS),
    [filters],
  );
  const clearFilters = useCallback(() => {
    setLoading(true);
    setFilters(EMPTY_FOLLOW_UP_FILTERS);
  }, []);

  return {
    items,
    stats,
    total,
    options,
    loading,
    refreshing,
    loadingMore,
    error,
    filters,
    hasFilters,
    setFilter,
    clearFilters,
    loadMore,
    reload,
    refresh,
  };
};
