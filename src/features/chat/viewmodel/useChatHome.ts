import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { toApiError } from '../../../core/api';
import { AppAlert } from '../../../shared/alert';
import { ALL_BRANCHES, ChatHome, ChatPerson } from '../model/chat.types';
import { ChatAccess } from '../model/chatAccess';
import { ChatService } from '../service/chatService';
import { useChatAccess } from './useChatAccess';
import { useScreenPolling } from './useScreenPolling';

const REFRESH_MS = 10000;

export type ChatTab = 'chat' | 'people';

/** What the user may see (permissions of the login), the chosen branch and its people. target = the branch of a tapped notification. */
export const useChatHome = (target?: { branchId?: string }) => {
  const access = useChatAccess();
  const [home, setHome] = useState<ChatHome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(target?.branchId ?? null);
  const [people, setPeople] = useState<{ branchId: string; items: ChatPerson[] } | null>(null);
  const [peopleError, setPeopleError] = useState<string | null>(null);
  const [tab, setTab] = useState<ChatTab>('chat');
  const latest = useRef(0);

  // A notification was tapped while this screen was open
  useEffect(() => {
    if (target?.branchId) {
      setPicked(target.branchId);
      setTab('chat');
    }
  }, [target]);

  // A new `picked` makes a new refresh, which runs at once
  const refresh = useCallback(async () => {
    const mine = ++latest.current;
    const current = () => mine === latest.current;
    let next: ChatHome;
    try {
      next = await ChatService.home();
    } catch (e) {
      if (current()) {
        setError(toApiError(e).message);
      }
      return;
    }
    if (!current()) {
      return;
    }
    setHome(next);
    setError(null);
    const branchId = branchOf(next, access, picked)?.id;
    if (!branchId || !access.viewMembers) {
      return;
    }
    try {
      const items = await ChatService.people(branchId);
      if (current()) {
        setPeople({ branchId, items });
        setPeopleError(null);
      }
    } catch (e) {
      if (current()) {
        setPeopleError(toApiError(e).message);
      }
    }
  }, [access, picked]);

  useScreenPolling(refresh, REFRESH_MS);

  const branch = home ? branchOf(home, access, picked) : null;
  /** "All branches" is chosen: one chat to everyone, no members */
  const all = home !== null && isAll(access, picked);
  const rows = useMemo(() => (people && people.branchId === branch?.id ? people.items : null), [people, branch?.id]);

  const showPeople = !all && access.viewMembers;

  /** Entering or leaving the group chat: its messages are read, so its count goes at once */
  const branchId = branch?.id;
  const openTab = useCallback(
    (next: ChatTab) => {
      setTab(next);
      setHome(h => h && { ...h, branches: h.branches.map(b => (b.id === branchId ? { ...b, unread: 0 } : b)) });
    },
    [branchId],
  );

  /** Shown at once. When the server refuses it, the refresh brings the old order back. */
  const pinPerson = useCallback(
    async (person: ChatPerson, on: boolean) => {
      latest.current++; // an answer asked for before this change is old
      const pinnedAt = on ? new Date().toISOString() : undefined;
      setPeople(old => old && { ...old, items: old.items.map(p => (p.id === person.id ? { ...p, pinnedAt } : p)) });
      try {
        await ChatService.pinPerson(person.id, on);
      } catch (e) {
        AppAlert.show('Not done', toApiError(e).message);
      }
      await refresh();
    },
    [refresh],
  );

  return {
    home,
    error,
    branch,
    all,
    access,
    selectBranch: setPicked,
    people: rows,
    peopleError,
    pinPerson,
    showPeople,
    unread: (rows ?? []).reduce((sum, p) => sum + p.unread, 0),
    tab: showPeople ? tab : ('chat' as const),
    openTab,
    refresh,
  };
};

const isAll = (access: ChatAccess, picked: string | null) => access.allBranches && picked === ALL_BRANCHES;

/** Null = all branches, or the user is in no branch */
const branchOf = (home: ChatHome, access: ChatAccess, picked: string | null) =>
  isAll(access, picked) ? null :
  (access.selectBranch ? home.branches.find(b => b.id === picked) : undefined) ??
  home.branches.find(b => b.id === home.defaultBranchId) ??
  home.branches[0] ??
  null;
