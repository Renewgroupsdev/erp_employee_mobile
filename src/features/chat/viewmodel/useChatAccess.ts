import { useMemo } from 'react';

import { useAccess } from '../../../core/access/accessStore';
import { ChatAccess, chatAccessOf } from '../model/chatAccess';
import { chatPermissions } from '../service/chatService';

/** Rights of the logged-in user in chat */
export const useChatAccess = (): ChatAccess => {
  const permissions = chatPermissions(useAccess());
  return useMemo(() => chatAccessOf(permissions), [permissions]);
};
