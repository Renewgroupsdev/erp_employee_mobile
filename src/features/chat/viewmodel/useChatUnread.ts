import { useCallback, useRef, useState } from 'react';

import { totalUnread } from '../model/chat.utils';
import { ChatService } from '../service/chatService';
import { useScreenPolling } from './useScreenPolling';

const REFRESH_MS = 15000;

/** Unread messages of all chats, kept fresh while the screen is visible. A failed refresh keeps the last number. */
export const useChatUnread = () => {
  const [count, setCount] = useState(0);
  const latest = useRef(0);
  const refresh = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const home = await ChatService.home();
      if (mine === latest.current) {
        setCount(totalUnread(home));
      }
    } catch {
      // Tried again at the next refresh
    }
  }, []);
  useScreenPolling(refresh, REFRESH_MS);
  return count;
};
