import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';

import {
  GmailAccount,
  GmailFolder,
  GmailMessage,
  GmailPage,
} from '../model/gmail.types';
import { GmailApi, GmailApiError } from '../service/gmailApi';
import { GmailCache } from '../service/gmailCache';
import { GmailChanges } from '../service/gmailChanges';
import { GmailAuthError, GoogleAuth } from '../service/googleAuth';

/** Debug log of every Gmail list response (Metro / log-android) */
const logResponse = (kind: string, folder: GmailFolder, query: string, page: GmailPage, extra = '') => {
  if (!__DEV__) {
    return;
  }
  const top = page.messages[0];
  console.log(
    `[gmail] ${kind} | folder=${folder} q="${query}" | rows=${page.messages.length} more=${page.nextPageToken !== null} est=${page.resultSizeEstimate}${extra} | newest: "${top?.subject ?? '-'}" ${top?.dateMs ? new Date(top.dateMs).toLocaleString() : ''}`,
  );
};

/** How often the open inbox checks for new mail */
const POLL_MS = 60000;

/** init = restoring sign-in | signedOut = needs Connect | ready = inbox | reauth = must reconnect */
export type GmailPhase = 'init' | 'signedOut' | 'ready' | 'reauth';

const mergeUnique = (current: GmailMessage[], more: GmailMessage[]) => {
  const seen = new Set(current.map(m => m.id));
  return [...current, ...more.filter(m => !seen.has(m.id))];
};

/**
 * All state + actions of the Gmail list (every folder). The screen only renders this.
 * - request ids drop answers of an old folder / search / account
 * - loadingRef blocks duplicate page requests
 */
export const useGmailInbox = () => {
  const [phase, setPhase] = useState<GmailPhase>('init');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<GmailAccount[]>([]);
  const [active, setActive] = useState<GmailAccount | null>(null);
  const [connecting, setConnecting] = useState(false);

  const [folder, setFolderState] = useState<GmailFolder>('primary');
  const [search, setSearch] = useState('');
  const [messages, setMessages] = useState<GmailMessage[]>([]);
  const [nextToken, setNextToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);
  const loadingRef = useRef(false);
  const silentRef = useRef(false);
  const pausedUntil = useRef(0);
  const messagesRef = useRef<GmailMessage[]>([]);
  const mounted = useRef(true);
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = nextToken;
  messagesRef.current = messages;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleError = useCallback((e: unknown) => {
    if (e instanceof GmailAuthError) {
      if (e.code === 'reauth') {
        setAuthMessage(e.message);
        setPhase('reauth');
        return;
      }
      setError(e.message);
      return;
    }
    setError(e instanceof GmailApiError ? e.message : 'Could not load email. Please retry.');
  }, []);

  /** First page (or refresh). rows = what we already have of that folder. next/query passed in so folder switches use the new value at once. */
  const loadFirst = useCallback(
    async (next: GmailFolder, query: string, email: string, mode: 'initial' | 'refresh', rows: GmailMessage[]) => {
      const id = ++requestId.current;
      loadingRef.current = true;
      setError(null);
      mode === 'refresh' ? setRefreshing(true) : setLoading(true);
      try {
        const page = await GmailApi.list({
          folder: next,
          search: query,
          known: new Map(rows.map(m => [m.id, m])),
          isStale: () => id !== requestId.current || !mounted.current,
        });
        if (id !== requestId.current || !mounted.current) {
          return;
        }
        logResponse(mode, next, query, page);
        setMessages(mergeUnique([], page.messages));
        setNextToken(page.nextPageToken);
        if (!query) {
          GmailCache.write(email, next, page.messages);
        }
      } catch (e) {
        if (id === requestId.current && mounted.current) {
          handleError(e);
        }
      } finally {
        if (id === requestId.current && mounted.current) {
          loadingRef.current = false;
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [handleError],
  );

  /** Switch folder / search / account: show cached first page (folders only), then load fresh */
  const reset = useCallback(
    async (next: GmailFolder, query: string, account: GmailAccount) => {
      const id = ++requestId.current;
      loadingRef.current = true; // keeps the new-mail check from loading the same page meanwhile
      setMessages([]);
      setNextToken(null);
      const cached = query ? [] : await GmailCache.read(account.email, next);
      if (id !== requestId.current || !mounted.current) {
        return; // another folder was opened while reading
      }
      setMessages(cached);
      loadFirst(next, query, account.email, 'initial', cached);
    },
    [loadFirst],
  );

  const enterAccount = useCallback(
    async (account: GmailAccount) => {
      setActive(account);
      setAccounts(await GoogleAuth.listAccounts());
      setPhase('ready');
      setAuthMessage(null);
      setSearch('');
      setFolderState('primary');
      reset('primary', '', account);
    },
    [reset],
  );

  // Restore previous sign-in on open
  useEffect(() => {
    (async () => {
      try {
        setAccounts(await GoogleAuth.listAccounts());
        const account = await GoogleAuth.restore();
        if (!mounted.current) {
          return;
        }
        account ? enterAccount(account) : setPhase('signedOut');
      } catch (e) {
        if (e instanceof GmailAuthError && e.code === 'not_configured') {
          setAuthMessage(e.message);
        }
        if (mounted.current) {
          setPhase('signedOut');
        }
      }
    })();
  }, [enterAccount]);

  const runAuth = useCallback(
    async (fn: () => Promise<GmailAccount>) => {
      setConnecting(true);
      setAuthMessage(null);
      try {
        await enterAccount(await fn());
      } catch (e) {
        if (e instanceof GmailAuthError && e.code === 'cancelled') {
          // user closed the Google popup: stay where we are, no error
        } else if (e instanceof GmailAuthError) {
          setAuthMessage(e.message);
        } else {
          setAuthMessage('Could not connect. Please try again.');
        }
      } finally {
        if (mounted.current) {
          setConnecting(false);
        }
      }
    },
    [enterAccount],
  );

  const connect = useCallback(() => runAuth(() => GoogleAuth.signIn()), [runAuth]);
  const addAccount = connect;
  const switchAccount = useCallback(
    (email: string) => runAuth(() => GoogleAuth.switchTo(email)),
    [runAuth],
  );

  const disconnect = useCallback(async () => {
    if (!active) {
      return;
    }
    await GoogleAuth.disconnect(active.email, true);
    await GmailCache.clear(active.email);
    requestId.current += 1;
    setMessages([]);
    setActive(null);
    setAccounts(await GoogleAuth.listAccounts());
    setPhase('signedOut');
  }, [active]);

  const setFolder = useCallback(
    (next: GmailFolder) => {
      if (next === folder || !active) {
        return;
      }
      setFolderState(next);
      reset(next, '', active);
    },
    [active, folder, reset],
  );

  const submitSearch = useCallback(
    (text: string) => {
      if (!active) {
        return;
      }
      const q = text.trim();
      setSearch(q);
      reset(folder, q, active);
    },
    [active, folder, reset],
  );

  const clearSearch = useCallback(() => submitSearch(''), [submitSearch]);

  const refresh = useCallback(() => {
    if (!active || loadingRef.current) {
      return;
    }
    loadFirst(folder, search, active.email, 'refresh', messagesRef.current);
  }, [active, folder, search, loadFirst]);

  const loadMore = useCallback(async () => {
    const token = tokenRef.current;
    if (!active || !token || loadingRef.current) {
      return;
    }
    const id = requestId.current;
    loadingRef.current = true;
    setLoadingMore(true);
    try {
      const page = await GmailApi.list({
        pageToken: token,
        isStale: () => id !== requestId.current || !mounted.current,
        folder,
        search,
      });
      if (id !== requestId.current || !mounted.current) {
        return;
      }
      logResponse('load-more', folder, search, page);
      setMessages(cur => mergeUnique(cur, page.messages));
      setNextToken(page.nextPageToken);
    } catch (e) {
      if (id === requestId.current && mounted.current) {
        handleError(e);
      }
    } finally {
      if (id === requestId.current && mounted.current) {
        loadingRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [active, folder, search, handleError]);

  /** Star/unstar: update the row now, undo it if Gmail rejects the change */
  const toggleStar = useCallback(
    async (message: GmailMessage) => {
      const next = !message.starred;
      const apply = (starred: boolean) =>
        setMessages(cur =>
          cur.map(m =>
            m.id === message.id
              ? {
                  ...m,
                  starred,
                  labelIds: starred
                    ? [...m.labelIds.filter(l => l !== 'STARRED'), 'STARRED']
                    : m.labelIds.filter(l => l !== 'STARRED'),
                }
              : m,
          ),
        );
      apply(next);
      try {
        await GmailApi.setStarred(message.id, next);
      } catch (e) {
        if (mounted.current) {
          apply(message.starred);
          handleError(e);
        }
      }
    },
    [handleError],
  );

  const dismissError = useCallback(() => setError(null), []);

  const compose = useCallback(() => NavigationService.navigate(Routes.GmailCompose), []);

  // Sent, deleted, trashed or restored on another screen: the row goes away at once
  useEffect(() => GmailChanges.onRemoved(id => setMessages(cur => cur.filter(m => m.id !== id))), []);

  /** Open the mail: show it, and mark it read (row updates at once, undone if Gmail refuses). A draft opens for editing. */
  const openMessage = useCallback((message: GmailMessage) => {
    if (message.draftId) {
      NavigationService.navigate(Routes.GmailCompose, { draft: message });
      return;
    }
    NavigationService.navigate(Routes.GmailDetail, { message });
    if (!message.unread) {
      return;
    }
    const setUnread = (unread: boolean) =>
      setMessages(cur =>
        cur.map(m =>
          m.id === message.id
            ? {
                ...m,
                unread,
                labelIds: unread
                  ? [...m.labelIds.filter(l => l !== 'UNREAD'), 'UNREAD']
                  : m.labelIds.filter(l => l !== 'UNREAD'),
              }
            : m,
        ),
      );
    setUnread(false);
    GmailApi.markRead(message.id).catch(() => mounted.current && setUnread(true));
  }, []);

  /**
   * Quiet check for new mail: fetch page 1 and put new / changed rows at the top.
   * Rows as new as page 1 that are not in it any more were moved or deleted: they go away.
   * No spinner, no error, scroll position and older pages stay.
   */
  const silentRefresh = useCallback(async () => {
    if (!active || loadingRef.current || silentRef.current || Date.now() < pausedUntil.current) {
      return;
    }
    silentRef.current = true;
    const id = requestId.current;
    try {
      const page = await GmailApi.list({
        folder,
        search,
        known: new Map(messagesRef.current.map(m => [m.id, m])),
        isStale: () => id !== requestId.current || !mounted.current,
      });
      if (id !== requestId.current || !mounted.current || loadingRef.current) {
        return;
      }
      const had = new Set(messagesRef.current.map(m => m.id));
      logResponse('auto-check', folder, search, page, ` new=${page.messages.filter(m => !had.has(m.id)).length}`);
      setMessages(cur => {
        const fresh = new Set(page.messages.map(m => m.id));
        if (!page.nextPageToken) {
          return page.messages; // page 1 is the whole folder
        }
        const oldest = Math.min(...page.messages.map(m => m.dateMs));
        return [...page.messages, ...cur.filter(m => !fresh.has(m.id) && m.dateMs < oldest)];
      });
      if (!search) {
        GmailCache.write(active.email, folder, page.messages);
      }
    } catch (e) {
      // quiet. Rate limit: stop checking for a minute
      if (e instanceof GmailApiError && e.status === 429) {
        pausedUntil.current = Date.now() + 60000;
      }
    } finally {
      silentRef.current = false;
    }
  }, [active, folder, search]);

  // New-mail check: every 60 s while this screen is open and the app is in front,
  // and right when the user comes back to the screen / the app.
  const focused = useIsFocused();
  const silentRefreshRef = useRef(silentRefresh);
  silentRefreshRef.current = silentRefresh;
  useEffect(() => {
    if (phase !== 'ready' || !focused) {
      return;
    }
    silentRefreshRef.current();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {
        silentRefreshRef.current();
      }
    }, POLL_MS);
    const sub = AppState.addEventListener('change', s => s === 'active' && silentRefreshRef.current());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [phase, focused]);

  return {
    phase,
    authMessage,
    accounts,
    active,
    connecting,
    folder,
    search,
    messages,
    hasMore: nextToken !== null,
    loading,
    refreshing,
    loadingMore,
    error,
    connect,
    addAccount,
    switchAccount,
    disconnect,
    setFolder,
    submitSearch,
    clearSearch,
    refresh,
    loadMore,
    toggleStar,
    openMessage,
    compose,
    dismissError,
  };
};
