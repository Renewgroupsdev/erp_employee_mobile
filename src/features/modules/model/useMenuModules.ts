import { useMemo } from 'react';

import { useAccess } from '../../../core/access/accessStore';
import { roleAllowed, useRoleGroup } from '../../dashboard/model/roles';
import { ModuleConfig, MODULES, serverModules } from './modules';

/**
 * The drawer items for the logged-in user.
 * 1. The menu the server sent (any role, any items, filtered by the permissions it sent).
 * 2. Only when the server sent no menu: the built-in list, filtered by role group.
 */
export const useMenuModules = (): readonly ModuleConfig[] => {
  const access = useAccess();
  const role = useRoleGroup();
  return useMemo(
    () => serverModules(access) ?? MODULES.filter(m => roleAllowed(m.roles, role)),
    [access, role],
  );
};
