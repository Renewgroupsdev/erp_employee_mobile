import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useFocusEffect } from '@react-navigation/native';

import { AppAlert } from '../../../shared/alert';
import { toApiError } from '../../../core/api';
import { ChatFile, ChatMention, ChatMessage, ChatPage, ChatThreadRef } from '../model/chat.types';
import { firstUnreadKey, keyOf, mergeLatest, mergeMessages, toRows } from '../model/chat.utils';
import { ChatEvents } from '../service/chatEvents';
import { ChatService } from '../service/chatService';
import { useScreenPolling } from './useScreenPolling';

const REFRESH_MS = 5000;
const EMPTY: ChatPage = { items: [], hasMore: false };

let counter = 0;
const newClientId = () => `${Date.now().toString(36)}-${(++counter).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Messages of one chat. The component must get a new `key` for another chat, so nothing is mixed.
 * visible = false stops loading: messages the user cannot see must stay unread.
 */
export const useChatThread = (kind: ChatThreadRef['kind'], id: string, me: string, visible: boolean) => {
  const thread = useMemo<ChatThreadRef>(() => ({ kind, id }), [kind, id]);
  const [page, setPage] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderFailed, setOlderFailed] = useState(false);
  /** The "New messages" line. Set when the chat opens, removed once the user has seen it. */
  const [unreadKey, setUnreadKey] = useState<string>();
  const [pinned, setPinned] = useState<ChatMessage[]>([]);
  /** Goes up with every pin / delete: an answer that was asked for before it is old and is not used */
  const change = useRef(0);
  const opened = useRef(false);
  const olderBusy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const asked = change.current;
    try {
      const latest = await ChatService.messages(thread);
      if (alive.current && asked === change.current) {
        if (!opened.current) {
          opened.current = true;
          setUnreadKey(firstUnreadKey(latest.items, latest.unread ?? 0, me));
        }
        setPage(old => mergeLatest(old, latest));
        setPinned(latest.pinned ?? []);
        setLoaded(true);
        setError(null);
      }
    } catch (e) {
      if (alive.current) {
        setError(toApiError(e).message);
      }
    }
  }, [thread, me]);
  useScreenPolling(refresh, REFRESH_MS, visible);
  // No notification for the chat the user is looking at
  useFocusEffect(useCallback(() => (visible ? ChatEvents.opened(thread) : undefined), [thread, visible]));

  const oldest = page.items.find(m => !m.status)?.id;
  const loadOlder = useCallback(async () => {
    if (olderBusy.current || !page.hasMore || !oldest) {
      return;
    }
    olderBusy.current = true;
    setLoadingOlder(true);
    setOlderFailed(false);
    try {
      const older = await ChatService.messages(thread, oldest);
      if (alive.current) {
        // The list may have been replaced in the meantime: then these messages no longer fit
        setPage(p => (p.items.some(m => m.id === oldest) ? { items: mergeMessages(p.items, older.items), hasMore: older.hasMore } : p));
      }
    } catch {
      if (alive.current) {
        setOlderFailed(true);
      }
    } finally {
      olderBusy.current = false;
      if (alive.current) {
        setLoadingOlder(false);
      }
    }
  }, [thread, oldest, page.hasMore]);

  const deliver = useCallback(
    async (m: ChatMessage) => {
      const clientId = keyOf(m);
      const put = (next: ChatMessage) => alive.current && setPage(p => ({ ...p, items: mergeMessages(p.items, [next]) }));
      put({ ...m, status: 'sending' });
      try {
        put({ ...(await ChatService.send(thread, { clientId, text: m.text, files: m.files ?? [], mentions: m.mentions ?? [] })), clientId, status: undefined });
      } catch {
        // A refresh may already have shown that the message did arrive
        if (alive.current) {
          setPage(p => ({ ...p, items: p.items.map(x => (keyOf(x) === clientId && x.status ? { ...x, status: 'failed' as const } : x)) }));
        }
      }
    },
    [thread],
  );

  const send = useCallback(
    (text: string, files: ChatFile[], mentions: ChatMention[]) => {
      setUnreadKey(undefined);
      const clientId = newClientId();
      deliver({ id: clientId, clientId, senderId: me, senderName: '', text, files, mentions, createdAt: new Date().toISOString() });
    },
    [deliver, me],
  );

  /** Shows the change at once. When the server refuses it, the refresh brings the old state back. */
  const act = useCallback(
    async (show: () => void, call: () => Promise<void>, undo?: () => void) => {
      change.current++;
      show();
      try {
        await call();
      } catch (e) {
        if (alive.current) {
          undo?.();
          AppAlert.show('Not done', toApiError(e).message);
        }
      }
      change.current++;
      if (alive.current) {
        await refresh();
      }
    },
    [refresh],
  );

  const pin = useCallback(
    (m: ChatMessage, on: boolean) =>
      act(
        () => setPinned(old => [...(on ? [m] : []), ...old.filter(p => p.id !== m.id)]),
        () => ChatService.pin(thread, m.id, on),
      ),
    [act, thread],
  );

  const edit = useCallback(
    (m: ChatMessage, text: string, mentions: ChatMention[]) => {
      const show = (next: ChatMessage) => {
        const swap = (list: ChatMessage[]) => list.map(x => (x.id === m.id ? next : x));
        setPinned(swap);
        setPage(p => ({ ...p, items: swap(p.items) }));
      };
      return act(
        () => show({ ...m, text, mentions, edited: true }),
        () => ChatService.edit(thread, m.id, { text, mentions }),
        () => show(m),
      );
    },
    [act, thread],
  );

  const remove = useCallback(
    async (m: ChatMessage) => {
      if (m.status) {
        // Never reached the server: only forget it here
        setPage(p => ({ ...p, items: p.items.filter(x => keyOf(x) !== keyOf(m)) }));
        return;
      }
      const gone = { text: '', files: undefined, mentions: undefined, actions: undefined, deleted: true };
      await act(
        () => {
          setPinned(old => old.filter(p => p.id !== m.id));
          setPage(p => ({ ...p, items: p.items.map(x => (x.id === m.id ? { ...x, ...gone } : x)) }));
        },
        () => ChatService.remove(thread, m.id),
        // An older message is not in the refresh
        () => setPage(p => ({ ...p, items: p.items.map(x => (x.id === m.id ? m : x)) })),
      );
    },
    [act, thread],
  );

  const hideUnread = useCallback(() => setUnreadKey(undefined), []);
  const rows = useMemo(() => toRows(page.items, unreadKey), [page.items, unreadKey]);
  // Everything loaded so far was deleted: there may be older messages to show
  const searching = loaded && rows.length === 0 && page.hasMore && !olderFailed;
  useEffect(() => {
    if (searching && !loadingOlder) {
      loadOlder();
    }
  }, [searching, loadingOlder, loadOlder]);
  return { rows, pinned, pin, edit, remove, loaded: loaded && !searching, error, loadingOlder, olderFailed, hasMore: page.hasMore, loadOlder, refresh, hideUnread, send, retry: deliver };
};
