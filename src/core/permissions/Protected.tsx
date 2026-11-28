import React, { ComponentType, ReactNode } from 'react';

import AccessDeniedView from './AccessDeniedView';
import { Permission } from './permissions';
import { useCanAll } from './permissionService';

interface CanProps {
  /** Every listed permission is needed */
  permissions: readonly Permission[];
  fallback?: ReactNode;
  children: ReactNode;
}

/** <Can permissions={['approvals.review']}>...</Can> */
export const Can = ({ permissions, fallback = null, children }: CanProps) =>
  useCanAll(permissions) ? <>{children}</> : <>{fallback}</>;

/**
 * Route guard. Wrap a screen ONCE (module level, not inside render):
 *   component: withPermissions(ProfileScreen, ['profile.view'])
 * Without the permissions the screen is never rendered, so it never loads data.
 */
export const withPermissions = <P extends object>(
  Component: ComponentType<P>,
  required: readonly Permission[],
): ComponentType<P> => {
  const Guarded = (props: P) =>
    useCanAll(required) ? <Component {...props} /> : <AccessDeniedView />;
  Guarded.displayName = `Guarded(${Component.displayName ?? Component.name ?? 'Screen'})`;
  return Guarded;
};
