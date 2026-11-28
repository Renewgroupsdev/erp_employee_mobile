import { useSyncExternalStore } from 'react';

import { SourceState } from '../types/DashboardTypes';

/**
 * Shared state of every dashboard data source, by source key.
 * Same pattern as the other module stores in the app.
 */
const EMPTY: SourceState = { data: null, loading: false, error: null };

let sources: Record<string, SourceState> = {};
const listeners = new Set<() => void>();

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const getSourceState = <T>(key: string) => (sources[key] ?? EMPTY) as SourceState<T>;

export const setSourceState = (key: string, patch: Partial<SourceState>) => {
  sources = { ...sources, [key]: { ...getSourceState(key), ...patch } };
  listeners.forEach(l => l());
};

/** Back to empty (on logout, so the next user never sees old numbers) */
export const clearSources = () => {
  sources = {};
  listeners.forEach(l => l());
};

export const useSourceState = <T>(key: string): SourceState<T> =>
  useSyncExternalStore(subscribe, () => getSourceState<T>(key));

/** true while any listed source is loading */
export const useAnySourceLoading = (keys: readonly string[]) =>
  useSyncExternalStore(subscribe, () => keys.some(k => getSourceState(k).loading));
