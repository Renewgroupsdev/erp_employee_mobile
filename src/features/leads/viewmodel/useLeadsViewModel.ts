import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { AppAlert } from '../../../shared/alert';
import { EMPTY_FILTERS, Lead, LeadFilters, LeadOptions } from '../model/leads.types';
import { applyFilters, computeStats } from '../model/leads.utils';
import { LeadsService } from '../service/leadsService';

const NO_OPTIONS: LeadOptions = { sources: [], services: [], branches: [], telecallers: [] };

/** State and actions of the Lead Management list. The screen only draws what this returns. */
export const useLeadsViewModel = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [options, setOptions] = useState<LeadOptions>(NO_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LeadFilters>(EMPTY_FILTERS);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [list, opts] = await Promise.all([LeadsService.list(), LeadsService.options()]);
      setLeads(list);
      setOptions(opts);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the leads.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload whenever the screen is shown again (e.g. after adding or editing a lead)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const visible = useMemo(() => applyFilters(leads, filters), [leads, filters]);
  // Cards count every lead you can see, not only the filtered ones
  const stats = useMemo(() => computeStats(leads), [leads]);

  const setFilter = useCallback(<K extends keyof LeadFilters>(key: K, value: LeadFilters[K]) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  const hasFilters = useMemo(
    () => JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS),
    [filters],
  );
  const clearFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);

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
    leads: visible,
    total: leads.length,
    stats,
    options,
    loading,
    error,
    filters,
    hasFilters,
    setFilter,
    clearFilters,
    reload: load,
    confirmDelete,
  };
};
