import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { hasAll, usePermissions } from '../../../core/permissions';
import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';
import { DetailSection } from '../../branchManager/model/branchManager.types';
import { getGreeting, getInitials } from '../../branchManager/model/branchManager.utils';
import { useNotificationsStore } from '../../branchManager/model/notificationsStore';
import { useSessionUser } from '../../login/model/sessionUser';
import { confirmLogout } from '../../login/service/confirmLogout';
import { setSourceState, useAnySourceLoading } from '../model/sourceStore';
import { getDataSource } from '../registry/dataSources';
import { DashboardConfig, DashboardWidgetConfig } from '../types/DashboardTypes';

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
    setSourceState(key, { data, loading: false });
  } catch (e) {
    setSourceState(key, {
      loading: false,
      error: e instanceof Error ? e.message : 'Could not load the dashboard.',
    });
  }
};

const sourceOf = (widget: DashboardWidgetConfig) =>
  'source' in widget ? widget.source : undefined;

/**
 * ONE ViewModel for every dashboard.
 * Given a DashboardConfig it:
 *  - keeps only the widgets the user has permission for
 *  - loads the data sources those widgets use (every time the screen gets focus)
 *  - holds the screen state (side menu) and the shared actions
 */
export const useDashboardViewModel = (config: DashboardConfig) => {
  const user = useSessionUser();
  const granted = usePermissions();
  const notifications = useNotificationsStore();
  const [menuOpen, setMenuOpen] = useState(false);

  const widgets = useMemo(
    () => config.widgets.filter(widget => hasAll(granted, widget.requires)),
    [config, granted],
  );

  const sourceKeys = useMemo(
    () => Array.from(new Set(widgets.map(sourceOf).filter((s): s is string => Boolean(s)))),
    [widgets],
  );

  const loading = useAnySourceLoading(sourceKeys);

  const reload = useCallback(
    () => Promise.all(sourceKeys.map(loadSource)).then(() => undefined),
    [sourceKeys],
  );

  // Reload every time the dashboard tab / screen gets focus
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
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
  const canOpenNotifications = granted.has('notifications.view');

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
    widgets,
    user,
    greeting,
    initials,
    identity,
    unreadCount,
    canOpenNotifications,
    menuOpen,
    loading,
    reload,
    openMenu,
    closeMenu,
    openNotifications,
    openSection,
    logout,
  };
};

export type DashboardViewModel = ReturnType<typeof useDashboardViewModel>;
