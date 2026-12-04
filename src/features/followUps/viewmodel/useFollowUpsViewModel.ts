import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { LeadsService } from '../../leads/service/leadsService';
import {
  EMPTY_FOLLOW_UP_FILTERS,
  FollowUp,
  FollowUpFilters,
} from '../model/followUps.types';
import { applyFollowUpFilters, computeFollowUpStats } from '../model/followUps.utils';
import { FollowUpsService } from '../service/followUpsService';

export interface FollowUpOptions {
  sources: string[];
  branches: string[];
  telecallers: string[];
}

const NO_OPTIONS: FollowUpOptions = { sources: [], branches: [], telecallers: [] };

/** State of the Follow-Ups list. The screen only draws what this returns. */
export const useFollowUpsViewModel = () => {
  const [items, setItems] = useState<FollowUp[]>([]);
  const [options, setOptions] = useState<FollowUpOptions>(NO_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FollowUpFilters>(EMPTY_FOLLOW_UP_FILTERS);

  const load = useCallback(async () => {
    setError(null);
    try {
      // Dropdown lists are the same as the lead form's
      const [list, opts] = await Promise.all([FollowUpsService.list(), LeadsService.options()]);
      setItems(list);
      setOptions({ sources: opts.sources, branches: opts.branches, telecallers: opts.telecallers });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the follow-ups.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const visible = useMemo(() => applyFollowUpFilters(items, filters), [items, filters]);
  const stats = useMemo(() => computeFollowUpStats(items), [items]);

  const setFilter = useCallback(
    <K extends keyof FollowUpFilters>(key: K, value: FollowUpFilters[K]) => {
      setFilters(prev => ({ ...prev, [key]: value }));
    },
    [],
  );
  const hasFilters = useMemo(
    () => JSON.stringify(filters) !== JSON.stringify(EMPTY_FOLLOW_UP_FILTERS),
    [filters],
  );
  const clearFilters = useCallback(() => setFilters(EMPTY_FOLLOW_UP_FILTERS), []);

  return {
    items: visible,
    stats,
    options,
    loading,
    error,
    filters,
    hasFilters,
    setFilter,
    clearFilters,
    reload: load,
  };
};
