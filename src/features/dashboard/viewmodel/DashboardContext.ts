import { createContext, useContext } from 'react';

import type { DashboardViewModel } from './useDashboardViewModel';

/** Gives widgets the dashboard ViewModel without passing props through the renderer */
export const DashboardContext = createContext<DashboardViewModel | null>(null);

export const useDashboardContext = (): DashboardViewModel => {
  const value = useContext(DashboardContext);
  if (!value) {
    throw new Error('Dashboard widgets must be rendered inside <DashboardScreen>.');
  }
  return value;
};
