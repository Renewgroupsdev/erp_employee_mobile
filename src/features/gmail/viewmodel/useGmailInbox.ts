import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

import { NavigationService } from '../../../navigation/navigationRef';
import { Routes } from '../../../navigation/routes';

import {
  CATEGORY_LABEL,
  GmailAccount,
  GmailCategory,
  GmailMessage,
  GmailPage,
} from '../model/gmail.types';
import { GmailApi, GmailApiError } from '../service/gmailApi';
import { GmailCache } from '../service/gmailCache';
import { GmailAuthError, GoogleAuth } from '../service/googleAuth';

/** Debug log of every Gmail list response (Metro / log-android) */
const logResponse = (kind: string, cat: GmailCategory, query: string, page: GmailPage, extra = '') => {
  if (!__DEV__) {
    return;
  }
  const top = page.messages[0];
  console.log(
    `[gmail] ${kind} | tab=${cat} q="${query}" | rows=${page.messages.length} more=${page.nextPageToken !== null} est=${page.resultSizeEstimate}${extra} | newest: "${top?.subject ?? '-'}" ${top?.dateMs ? new Date(top.dateMs).toLocaleString() : ''}`,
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
 * All Gmail inbox state + actions. The screen only renders this.
 * - request ids drop answers of an old tab / search / account
 * - loadingRef blocks duplicate page requests
 */
export const useGmailInbox = () => {
  const [phase, setPhase] = useState<GmailPhase>('init');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<GmailAccount[]>([]);
  const [active, setActive] = useState<GmailAccount | null>(null);
  const [connecting, setConnecting] = useState(false);

  const [category, setCategoryState] = useState<GmailCategory>('primary');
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

  /** First page (or refresh). cat/query passed in so tab switches use the new value at once. */
  const loadFirst = useCallback(
    async (cat: GmailCategory, query: string, email: string, mode: 'initial' | 'refresh') => {
      const id = ++requestId.current;
      loadingRef.current = true;
      setError(null);
      mode === 'refresh' ? setRefreshing(true) : setLoading(true);
      try {
        const page = await GmailApi.listInbox({
          categoryLabel: CATEGORY_LABEL[cat],
          search: query,
        });
        if (id !== requestId.current || !mounted.current) {
          return;
        }
        logResponse(mode, cat, query, page);
        setMessages(mergeUnique([], page.messages));
        setNextToken(page.nextPageToken);
        if (!query) {
          GmailCache.write(email, cat, page.messages);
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

  /** Switch tab / search / account: show cached first page (tabs only), then load fresh */
  const reset = useCallback(
    async (cat: GmailCategory, query: string, account: GmailAccount) => {
      requestId.current += 1;
      loadingRef.current = false;
      setMessages([]);
      setNextToken(null);
      if (!query) {
        const cached = await GmailCache.read(account.email, cat);
        if (cached.length && mounted.current) {
          setMessages(cached);
        }
      }
      loadFirst(cat, query, account.email, 'initial');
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
      setCategoryState('primary');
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

  const setCategory = useCallback(
    (cat: GmailCategory) => {
      if (cat === category || !active) {
        return;
      }
      setCategoryState(cat);
      reset(cat, '', active);
    },
    [active, category, reset],
  );

  const submitSearch = useCallback(
    (text: string) => {
      if (!active) {
        return;
      }
      const q = text.trim();
      setSearch(q);
      reset(category, q, active);
    },
    [active, category, reset],
  );

  const clearSearch = useCallback(() => submitSearch(''), [submitSearch]);

  const refresh = useCallback(() => {
    if (!active || loadingRef.current) {
      return;
    }
    loadFirst(category, search, active.email, 'refresh');
  }, [active, category, search, loadFirst]);

  const loadMore = useCallback(async () => {
    const token = tokenRef.current;
    if (!active || !token || loadingRef.current) {
      return;
    }
    const id = requestId.current;
    loadingRef.current = true;
    setLoadingMore(true);
    try {
      const page = await GmailApi.listInbox({
        pageToken: token,
        categoryLabel: CATEGORY_LABEL[category],
        search,
      });
      if (id !== requestId.current || !mounted.current) {
        return;
      }
      logResponse('load-more', category, search, page);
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
  }, [active, category, search, handleError]);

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

  /** Open the mail: show it, and mark it read (row updates at once, undone if Gmail refuses) */
  const openMessage = useCallback((message: GmailMessage) => {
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
   * No spinner, no error, scroll position and older pages stay.
   */
  const silentRefresh = useCallback(async () => {
    if (!active || loadingRef.current || silentRef.current || Date.now() < pausedUntil.current) {
      return;
    }
    silentRef.current = true;
    const id = requestId.current;
    try {
      const page = await GmailApi.listInbox({
        categoryLabel: CATEGORY_LABEL[category],
        search,
        known: new Map(messagesRef.current.map(m => [m.id, m])),
      });
      if (id !== requestId.current || !mounted.current || loadingRef.current) {
        return;
      }
      const had = new Set(messagesRef.current.map(m => m.id));
      logResponse('auto-check', category, search, page, ` new=${page.messages.filter(m => !had.has(m.id)).length}`);
      setMessages(cur => {
        const fresh = new Set(page.messages.map(m => m.id));
        return [...page.messages, ...cur.filter(m => !fresh.has(m.id))];
      });
      if (!search) {
        GmailCache.write(active.email, category, page.messages);
      }
    } catch (e) {
      // quiet. Rate limit: stop checking for a minute
      if (e instanceof GmailApiError && e.status === 429) {
        pausedUntil.current = Date.now() + 60000;
      }
    } finally {
      silentRef.current = false;
    }
  }, [active, category, search]);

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
    category,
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
    setCategory,
    submitSearch,
    clearSearch,
    refresh,
    loadMore,
    toggleStar,
    openMessage,
    dismissError,
  };
};
