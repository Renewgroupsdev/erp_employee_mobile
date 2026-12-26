import { getAccess } from '../../../core/access/accessStore';
import { ChatBranch, ChatFile, ChatHome, ChatMention, ChatMessage, ChatPerson, ChatSource, ChatThreadRef, MessageAction } from '../model/chat.types';
import { chatAccessOf } from '../model/chatAccess';
import { previewText } from '../model/chat.utils';

/**
 * TEST DATA until the chat API exists. Kept in memory: a restart of the app starts again.
 * It checks the rights like the server must do (an employee cannot open another branch).
 */
export type MockRole = 'employee' | 'lead' | 'admin';

interface Staff {
  id: string;
  name: string;
  role: string;
  /** Null = no own branch (admin) */
  branchId: string | null;
  online: boolean;
}

const PAGE_SIZE = 20;
const WAIT_MS = 350;
/** The real value comes from the server (editableUntil of each message) */
const EDIT_MS = 2 * 60 * 60 * 1000;

const BRANCHES = [
  { id: 'blr', name: 'Bengaluru' },
  { id: 'mdu', name: 'Madurai' },
  { id: 'che', name: 'Chennai' },
];

const TEAMS: Record<string, [name: string, role: string][]> = {
  blr: [['Priya Raman', 'Branch Lead'], ['Karthik Rao', 'Branch Manager'], ['Arun Kumar', 'Telecaller'], ['Divya Shetty', 'Doctor'], ['Naveen Gowda', 'Therapist'], ['Sneha Iyer', 'Receptionist']],
  mdu: [['Meena Sundar', 'Branch Lead'], ['Vignesh Pandi', 'Telecaller'], ['Lakshmi Devi', 'Therapist']],
  che: [['Rahul Menon', 'Branch Manager'], ['Anitha Balan', 'Doctor'], ['Suresh Babu', 'Receptionist'], ['Fathima Noor', 'Telecaller']],
};

const STAFF: Staff[] = [
  { id: 'admin', name: 'Head Office', role: 'Admin', branchId: null, online: true },
  ...Object.entries(TEAMS).flatMap(([branchId, team]) =>
    team.map(([name, role], i) => ({ id: `${branchId}-${i + 1}`, name, role, branchId, online: i % 2 === 0 })),
  ),
];

/** Who is logged in, for each test role */
const USER_OF: Record<MockRole, string> = { employee: 'blr-3', lead: 'blr-1', admin: 'admin' };
/** Set by the unit tests only. Otherwise the permissions of the login decide who the test user is. */
let testRole: MockRole | null = null;
const roleNow = (): MockRole => {
  const access = chatAccessOf(getAccess()?.permissions ?? []);
  return testRole ?? (access.selectBranch ? 'admin' : access.viewMembers ? 'lead' : 'employee');
};

const byId = (id: string) => STAFF.find(s => s.id === id);
const me = () => byId(USER_OF[roleNow()]) as Staff;
const teamOf = (branchId: string) => STAFF.filter(s => s.branchId === branchId);

const threads = new Map<string, ChatMessage[]>();
/** Thread -> ids of its pinned messages, last pinned first */
const pins = new Map<string, string[]>();
/** "<user>|<person>" -> when that user pinned the person */
const pinnedPeople = new Map<string, string>();
/** "<user>|<thread>" -> number of messages that user has seen */
const seen = new Map<string, number>();
/** Test data starts with a few unread messages in the Bengaluru group */
const SEEN_AT_START: Record<string, number> = { 'branch:blr': 41 };
let nextId = 1;

const message = (from: Staff, text: string, createdAt: string, clientId?: string, files?: ChatFile[], mentions?: ChatMention[]): ChatMessage => ({
  id: `m${nextId++}`,
  clientId,
  senderId: from.id,
  senderName: from.name,
  senderRole: from.role,
  text,
  files,
  mentions,
  createdAt,
});

const TALK = [
  'Good morning team ☀️',
  '👍',
  'Today we have 12 appointments',
  'Room 2 is ready',
  'Please update the follow-ups before 5 PM',
  'Done from my side ✅',
  'The new stock has arrived',
];
const seed = () => {
  const day = 24 * 60 * 60 * 1000;
  const blr = teamOf('blr');
  const start = Date.now() - 2 * day;
  threads.set(
    'branch:blr',
    Array.from({ length: 45 }, (_, i) =>
      message(blr[i % blr.length], TALK[i % TALK.length], new Date(start + (i * 2 * day) / 46).toISOString()),
    ),
  );
  threads.set('branch:mdu', [message(teamOf('mdu')[0], 'Welcome to the Madurai group', new Date(start).toISOString())]);
};
seed();

const ALL_KEY = 'all';
const keyOf = (t: ChatThreadRef) =>
  t.kind === 'all' ? ALL_KEY : t.kind === 'branch' ? `branch:${t.id}` : `person:${[USER_OF[roleNow()], t.id].sort().join('+')}`;
/** The group of a branch also has the messages to all branches */
const listOf = (t: ChatThreadRef) => {
  const own = threads.get(keyOf(t)) ?? [];
  const toAll = t.kind === 'branch' ? threads.get(ALL_KEY) ?? [] : [];
  return toAll.length ? [...own, ...toAll].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)) : own;
};
/** Changes one message, in whichever chat it is */
const change = (messageId: string, next: (m: ChatMessage) => ChatMessage) =>
  threads.forEach((list, key) => threads.set(key, list.map(m => (m.id === messageId ? next(m) : m))));

const unreadOf = (t: ChatThreadRef) => {
  const key = keyOf(t);
  const from = seen.get(`${me().id}|${key}`) ?? SEEN_AT_START[key] ?? 0;
  return listOf(t).slice(from).filter(m => m.senderId !== me().id && !m.deleted).length;
};

const canLead = () => roleNow() !== 'employee';
const mayOpenBranch = (id: string) => BRANCHES.some(b => b.id === id) && (roleNow() === 'admin' || me().branchId === id);
const mayOpen = (t: ChatThreadRef) => {
  if (t.kind === 'all') {
    return roleNow() === 'admin';
  }
  if (t.kind === 'branch') {
    return mayOpenBranch(t.id);
  }
  // An employee has no personal chats
  const other = byId(t.id);
  if (!canLead() || !other || other.id === me().id) {
    return false;
  }
  return other.branchId === null || mayOpenBranch(other.branchId);
};

const editEnd = (m: ChatMessage) => Date.parse(m.createdAt) + EDIT_MS;

/** Everyone edits (for some time) and deletes only their own messages. Pin: leads, managers and admins. */
const actionsOn = (t: ChatThreadRef, m: ChatMessage): MessageAction[] => {
  if (m.deleted) {
    return [];
  }
  const mayPin = canLead();
  const own = m.senderId === me().id;
  return [...(own && Date.now() < editEnd(m) ? ['edit' as const] : []), ...(own ? ['delete' as const] : []), ...(mayPin ? ['pin' as const] : [])];
};
const seenByMe = (t: ChatThreadRef, m: ChatMessage): ChatMessage => {
  const actions = actionsOn(t, m);
  return { ...m, actions, editableUntil: actions.includes('edit') ? new Date(editEnd(m)).toISOString() : undefined };
};

const allow = (t: ChatThreadRef, id: string, action: MessageAction) => {
  const m = mayOpen(t) ? listOf(t).find(x => x.id === id) : undefined;
  if (!m || !actionsOn(t, m).includes(action)) {
    throw new Error(action === 'edit' && m?.senderId === me().id && !m.deleted ? 'The time to edit this message is over.' : 'You cannot do this with this message.');
  }
};

const wait = () => new Promise<void>(resolve => setTimeout(resolve, WAIT_MS));
const refuse = (): never => {
  throw new Error('You cannot open this chat.');
};

const personRow = (s: Staff): ChatPerson => {
  const thread: ChatThreadRef = { kind: 'person', id: s.id };
  const list = listOf(thread);
  const last = list.filter(m => !m.deleted).pop();
  return {
    id: s.id,
    name: s.name,
    role: s.role,
    online: s.online,
    canChat: mayOpen(thread),
    unread: unreadOf(thread),
    lastMessage: last && { text: previewText(last), createdAt: last.createdAt },
    pinnedAt: pinnedPeople.get(`${me().id}|${s.id}`),
  };
};

export const ChatMock: ChatSource & { setRole(next: MockRole | null): void } = {
  setRole(next) {
    testRole = next;
  },

  async home(): Promise<ChatHome> {
    await wait();
    const branches: ChatBranch[] = BRANCHES.filter(b => mayOpenBranch(b.id)).map(b => {
      const team = teamOf(b.id);
      const writers = STAFF.filter(s => s.id !== me().id && (s.branchId === b.id || s.branchId === null));
      return {
        ...b,
        memberCount: team.length,
        onlineCount: team.filter(s => s.online).length,
        unread: unreadOf({ kind: 'branch', id: b.id }),
        personalUnread: !canLead() ? 0 : writers.reduce((sum, s) => sum + unreadOf({ kind: 'person', id: s.id }), 0),
      };
    });
    return {
      me: me().id,
      branches,
      defaultBranchId: me().branchId ?? branches[0]?.id ?? null,
    };
  },

  async people(branchId) {
    await wait();
    if (!canLead() || !mayOpenBranch(branchId)) {
      refuse();
    }
    const others = STAFF.filter(s => s.id !== me().id);
    // The admin is in no branch, so a personal chat with the admin is listed besides the team
    return others
      .filter(s => s.branchId === branchId || (s.branchId === null && listOf({ kind: 'person', id: s.id }).length > 0))
      .map(personRow);
  },

  async pinPerson(personId, pinned) {
    await wait();
    const key = `${me().id}|${personId}`;
    if (pinned) {
      pinnedPeople.set(key, new Date().toISOString());
    } else {
      pinnedPeople.delete(key);
    }
  },

  async taggable(branchId) {
    await wait();
    if (!mayOpenBranch(branchId)) {
      refuse();
    }
    return teamOf(branchId).filter(s => s.id !== me().id).map(({ id, name, role: job }) => ({ id, name, role: job }));
  },

  async messages(thread, before) {
    await wait();
    if (!mayOpen(thread)) {
      refuse();
    }
    const list = listOf(thread);
    const end = before ? Math.max(0, list.findIndex(m => m.id === before)) : list.length;
    const start = Math.max(0, end - PAGE_SIZE);
    const unread = before ? undefined : unreadOf(thread);
    if (!before) {
      seen.set(`${me().id}|${keyOf(thread)}`, list.length);
    }
    return {
      items: list.slice(start, end).map(m => seenByMe(thread, m)),
      hasMore: start > 0,
      unread,
      pinned: before ? undefined : (pins.get(keyOf(thread)) ?? []).flatMap(id => list.filter(m => m.id === id)).map(m => seenByMe(thread, m)),
    };
  },

  async send(thread, { clientId, text, files, mentions }) {
    const from = me();
    const key = keyOf(thread);
    const allowed = mayOpen(thread);
    await wait();
    if (!allowed) {
      refuse();
    }
    const list = threads.get(key) ?? [];
    const existing = list.find(m => m.clientId === clientId); // sent again after a lost answer
    if (existing) {
      return seenByMe(thread, existing);
    }
    const sent = { ...message(from, text, new Date().toISOString(), clientId, files, mentions), toAll: thread.kind === 'all' || undefined };
    threads.set(key, [...list, sent]);
    return seenByMe(thread, sent);
  },

  async edit(thread, messageId, { text, mentions }) {
    await wait();
    allow(thread, messageId, 'edit');
    change(messageId, m => {
      if (!text && !m.files?.length) {
        throw new Error('The message is empty.');
      }
      return { ...m, text, mentions, edited: true };
    });
  },

  async pin(thread, messageId, pinned) {
    await wait();
    allow(thread, messageId, 'pin');
    const others = (pins.get(keyOf(thread)) ?? []).filter(id => id !== messageId);
    pins.set(keyOf(thread), pinned ? [messageId, ...others] : others);
  },

  async remove(thread, messageId) {
    await wait();
    allow(thread, messageId, 'delete');
    change(messageId, m => ({ ...m, text: '', files: undefined, mentions: undefined, deleted: true }));
    pins.forEach((list, key) => pins.set(key, list.filter(id => id !== messageId)));
  },
};
