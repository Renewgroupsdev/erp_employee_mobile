import { Dispatch, SetStateAction, useCallback, useEffect, useRef, useState } from 'react';

import { Page } from '../../../core/api';
import { Employee } from '../model/hr';
import { HrService } from '../service/hrService';

export interface HrLoad<T> {
  data: T | null;
  /** First load (no data yet) */
  loading: boolean;
  /** Pull-to-refresh in progress */
  refreshing: boolean;
  error: string | null;
  reload: () => void;
  refresh: () => void;
  /** Local edit after an action (e.g. status changed) */
  setData: Dispatch<SetStateAction<T | null>>;
}

/**
 * Loads data from an HrService call when the screen opens (and when `deps` change).
 * Every request is logged by apiClient in debug builds.
 */
export const useHrLoad = <T,>(loader: (signal: AbortSignal) => Promise<T>, deps: readonly unknown[] = []): HrLoad<T> => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async (mode: 'load' | 'refresh') => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    if (mode === 'load') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);
    try {
      const result = await loaderRef.current(controller.signal);
      if (!controller.signal.aborted) {
        setData(result);
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(e instanceof Error ? e.message : 'Could not load.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    run('load');
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const reload = useCallback(() => {
    run('load');
  }, [run]);
  const refresh = useCallback(() => {
    run('refresh');
  }, [run]);

  return { data, loading, refreshing, error, reload, refresh, setData };
};

/** All employees (id -> Employee) so request / appraisal cards can show the person */
export const useEmployeeDirectory = () => {
  const state = useHrLoad<Page<Employee>>(signal => HrService.employees({ perPage: 100 }, signal), []);
  const list = state.data?.items ?? [];
  const find = useCallback((id: string) => list.find(e => String(e.id) === String(id)), [list]);
  return { ...state, list, find };
};
