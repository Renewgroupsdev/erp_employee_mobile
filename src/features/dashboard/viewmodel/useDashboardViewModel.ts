import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { DetailSection } from '../model/dashboard.types';
import { getGreeting, getInitials } from '../model/dashboard.utils';
import { useNotificationsStore } from '../../notifications/model/notificationsStore';
import { NotificationsService } from '../../notifications/service/notificationsService';
import { useSessionUser } from '../../login/model/sessionUser';
import { confirmLogout } from '../../login/service/confirmLogout';
import { setSourceState, useAnySourceLoading } from '../model/sourceStore';
import { DASHBOARD_STATS_SOURCE, getDataSource } from '../registry/dataSources';
import { DashboardConfig, DashboardWidgetConfig } from '../types/DashboardTypes';
import { ApprovalsService } from '../../approvals/service/approvalsService';
import { setApprovals } from '../../approvals/model/approvalsStore';
import { useAccess } from '../../../core/access/accessStore';
import { useRoleGroup } from '../model/roles';
import { resolveWidgets } from '../registry/serverWidgets';

/** App name shown in the side menu (was MOCK_MANAGER.clinicName; not sent by any API yet) */
const APP_NAME = 'Renew Plus';

const loadSource = async (key: string) => {
  const source = getDataSource(key);
  if (!source) {
    setSourceState(key, { loading: false, error: `Unknown data source "${key}".` });
    return;
  }
  setSourceState(key, { loading: true, error: null });
  try {
    const data = await source.load();
    setSourceState(key, { data, loading: false, loadedAt: Date.now() });
  } catch (e) {
    setSourceState(key, {
      loading: false,
      error: e instanceof Error ? e.message : 'Could not load the dashboard.',
    });
  }
};

/** Real approvals for the dashboard hub + Approvals screen (the shared store) */
const loadApprovals = () =>
  ApprovalsService.list({ perPage: 100 })
    .then(page => setApprovals(page.items))
    .catch(() => undefined);

const sourceOf = (widget: DashboardWidgetConfig) =>
  'source' in widget ? widget.source : undefined;

/**
 * ONE ViewModel for every dashboard.
 * Given a DashboardConfig it:
 *  - loads the data sources those widgets use (every time the screen gets focus)
 *  - holds the screen state (side menu) and the shared actions
 */
export const useDashboardViewModel = (config: DashboardConfig) => {
  const user = useSessionUser();
  const notifications = useNotificationsStore();
  const [menuOpen, setMenuOpen] = useState(false);

  // Widgets: the list the server sent for this user. Only when it sent none: the built-in widgets of this role group.
  const role = useRoleGroup();
  const access = useAccess();
  const widgets = useMemo(() => resolveWidgets(config, access, role), [config, access, role]);

  const sourceKeys = useMemo(
    // The dashboard API is always loaded: widgets from the server carry no `source`, so it is added here
    () => Array.from(new Set([DASHBOARD_STATS_SOURCE, ...widgets.map(sourceOf).filter((s): s is string => Boolean(s))])),
    [widgets],
  );

  const loading = useAnySourceLoading(sourceKeys);

  /** Changes with every reload: widgets with their own API call load again */
  const [reloads, setReloads] = useState(0);

  /** Pull to refresh, and back from the background: everything the dashboard shows */
  const reload = useCallback(() => {
    if (__DEV__) {
      console.log('[dashboard] pull-to-refresh -> API CALL', sourceKeys.join(', '));
    }
    setReloads(n => n + 1);
    loadApprovals();
    NotificationsService.load({ perPage: 50 }).catch(() => undefined); // bell badge
    return Promise.all(sourceKeys.map(loadSource)).then(() => undefined);
  }, [sourceKeys]);

  // Every time the dashboard gets focus: call the API again
  useFocusEffect(
    useCallback(() => {
      if (__DEV__) {
        console.log('[dashboard] focus -> API CALL', sourceKeys.join(', '));
      }
      Promise.all(sourceKeys.map(loadSource));
      loadApprovals();
    }, [sourceKeys]),
  );

  const greeting = useMemo(() => getGreeting(), []);
  const fullName = user?.name ?? '';
  const initials = useMemo(() => getInitials(fullName) || 'U', [fullName]);
  const identity = useMemo(
    () => ({
      fullName,
      role: user?.role_name ?? user?.role ?? '',
      clinicName: APP_NAME,
    }),
    [fullName, user?.role_name, user?.role],
  );

  const unreadCount = useMemo(() => notifications.filter(n => !n.read).length, [notifications]);

  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const openNotifications = useCallback(() => NavigationService.navigate(Routes.Notifications), []);

  // Grid card tap opens the full details screen
  const openSection = useCallback((section: DetailSection) => {
    NavigationService.navigate(Routes.SectionDetail, { sectionKey: section.key });
  }, []);

  const logout = useCallback(() => {
    setMenuOpen(false);
    confirmLogout();
  }, []);

  return {
    config,
    role,
    widgets,
    user,
    greeting,
    initials,
    identity,
    unreadCount,
    menuOpen,
    loading,
    reload,
    reloads,
    openMenu,
    closeMenu,
    openNotifications,
    openSection,
    logout,
  };
};

export type DashboardViewModel = ReturnType<typeof useDashboardViewModel>;
