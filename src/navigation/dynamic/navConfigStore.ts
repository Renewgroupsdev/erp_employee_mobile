import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { AppNavConfig } from './navConfig.types';
import { DEFAULT_NAV_CONFIG } from './navConfigPresets';
import { sanitizeNavConfig } from './navConfig.utils';

const STORAGE_KEY = '@nav/config';

type Listener = () => void;

let current: AppNavConfig = sanitizeNavConfig(DEFAULT_NAV_CONFIG);
const listeners = new Set<Listener>();

const emit = () => {
  listeners.forEach(listener => listener());
};

const persist = async (config: AppNavConfig | null) => {
  try {
    if (config) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } else {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
  } catch (error) {
    if (__DEV__) {
      console.log('[nav] storage error:', error);
    }
  }
};

/**
 * Global bottom navigation config.
 * Use it from anywhere: ViewModels, services, after API calls.
 */
export const NavConfigService = {
  get: (): AppNavConfig => current,

  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** Replace tabs + dashboard. Saved for the next app start. */
  async set(config: Partial<AppNavConfig>) {
    current = sanitizeNavConfig(config);
    emit();
    await persist(current);
  },

  /** Load the saved config (called by Splash) */
  async load(): Promise<AppNavConfig> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        current = sanitizeNavConfig(JSON.parse(raw));
        emit();
      }
    } catch (error) {
      if (__DEV__) {
        console.log('[nav] load error:', error);
      }
    }
    return current;
  },

  /** Back to default (called on logout) */
  async reset() {
    current = sanitizeNavConfig(DEFAULT_NAV_CONFIG);
    emit();
    await persist(null);
  },

  /** Change only the dashboard, keep the same tabs */
  async setDashboard(dashboard: string) {
    await NavConfigService.set({ ...current, dashboard });
  },

  /** Live badge on one tab (not saved). null = hide */
  setBadge(tabKey: string, badge: number | string | null) {
    current = {
      ...current,
      tabs: current.tabs.map(tab => (tab.key === tabKey ? { ...tab, badge } : tab)),
    };
    emit();
  },
};

/** React hook: the component re-renders only when the config changes */
export const useNavConfig = () =>
  useSyncExternalStore(NavConfigService.subscribe, NavConfigService.get);
