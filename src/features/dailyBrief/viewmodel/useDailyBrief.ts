import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

import { AppAlert } from '../../../shared/alert';
import { DashboardData } from '../../dashboard/model/dashboard.types';
import { useSourceState } from '../../dashboard/model/sourceStore';
import { DASHBOARD_STATS_SOURCE } from '../../dashboard/registry/dataSources';
import { useDashboardContext } from '../../dashboard/viewmodel/DashboardContext';
import { useSessionUser } from '../../login/model/sessionUser';
import { Brief, dayKey } from '../model/dailyBrief';
import { loadBrief } from '../service/dailyBriefService';

/** User and day a popup with `once` was last shown for. In memory only: every app start shows it again. */
let shownFor = '';

/**
 * Every new answer of the dashboard API decides about the popup: show it, change it or close it.
 * The API is called each time the dashboard opens and each time the app comes back to it.
 * It waits until the dashboard is on screen and until no other alert is open.
 */
export const useDailyBrief = () => {
  const { reload } = useDashboardContext();
  const user = useSessionUser();
  const focused = useIsFocused();
  const alert = useSyncExternalStore(AppAlert.subscribe, AppAlert.current);
  const { data, loading, loadedAt } = useSourceState<DashboardData>(DASHBOARD_STATS_SOURCE);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [visible, setVisible] = useState(false);
  const focusedAt = useRef(0);
  const handled = useRef(0);

  useEffect(() => {
    if (!focused) {
      return;
    }
    focusedAt.current = Date.now();
    let away = false;
    const sub = AppState.addEventListener('change', s => {
      if (s === 'background') {
        away = true;
      } else if (s === 'active' && away) {
        away = false;
        focusedAt.current = Date.now();
        reload();
      }
    });
    return () => sub.remove();
  }, [focused, reload]);

  const who = String(user?.id ?? user?.emp_code ?? '');

  useEffect(() => {
    // An answer from before the dashboard opened is old: a finished task would show again
    if (!focused || loading || alert || !data || !loadedAt || loadedAt < focusedAt.current || loadedAt === handled.current) {
      return;
    }
    const key = `${who}|${dayKey()}`;
    const seen = shownFor === key;
    if (seen && !data.popup) {
      handled.current = loadedAt; // the app's own popup was already shown: no need to count again
      return;
    }
    let active = true;
    loadBrief(data).then(next => {
      if (!active) {
        return; // the user left the dashboard: asked again when they come back
      }
      handled.current = loadedAt;
      if (!next) {
        setVisible(false);
      } else if (!next.once || !seen) {
        if (next.once) {
          shownFor = key;
        }
        setBrief(next);
        setVisible(true);
      }
    });
    return () => {
      active = false;
    };
  }, [focused, loading, alert, data, loadedAt, who]);

  const close = useCallback(() => setVisible(false), []);
  return { visible, brief, close };
};
