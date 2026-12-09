import { useCallback, useEffect, useRef, useState } from 'react';

import { FilterDef, ListQuery, StatItem } from '../../../core/api';
import { Appointment } from '../model/appointments';
import { AppointmentsService } from './appointmentsService';

/** Loads the appointments from the API (GET appointments, server filters) and reloads on demand. */
export const useAppointmentList = (query: ListQuery = {}) => {
  const [items, setItems] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<StatItem[]>([]);
  const [filters, setFilters] = useState<FilterDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  const key = JSON.stringify(query);

  const reload = useCallback(() => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setLoading(true);
    setError(null);
    AppointmentsService.list({ perPage: 100, ...(JSON.parse(key) as ListQuery) }, c.signal)
      .then(p => {
        setItems(p.items);
        setStats(p.stats ?? []);
        setFilters(p.filters ?? []);
      })
      .catch(e => {
        if (!c.signal.aborted) {
          setError(e instanceof Error ? e.message : 'Could not load appointments.');
        }
      })
      .finally(() => {
        if (!c.signal.aborted) {
          setLoading(false);
        }
      });
  }, [key]);

  useEffect(() => {
    reload();
    return () => ctrl.current?.abort();
  }, [reload]);

  return { items, stats, filters, loading, error, reload };
};
