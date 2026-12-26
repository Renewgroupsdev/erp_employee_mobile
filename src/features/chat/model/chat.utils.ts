import { ChatHome, ChatMessage, ChatPage, ChatPerson } from './chat.types';

const at = (m: ChatMessage) => Date.parse(m.createdAt);
const isLocal = (m: ChatMessage) => m.status !== undefined;

/** Stays the same when the server confirms a message, so its bubble is not drawn again */
export const keyOf = (m: ChatMessage) => m.clientId ?? m.id;

/** Adds messages from the server. Each message is kept once; messages still being sent stay at the end. */
export const mergeMessages = (old: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] => {
  const byKey = new Map(old.map(m => [keyOf(m), m]));
  incoming.forEach(m => byKey.set(keyOf(m), m));
  const all = [...byKey.values()];
  return [...all.filter(m => !isLocal(m)).sort((a, b) => at(a) - at(b)), ...all.filter(isLocal)];
};

/**
 * Adds the newest page. When it does not reach the messages already shown (the app was away for long),
 * the old ones are dropped: they load again on scroll, and no message in between is missed.
 */
export const mergeLatest = (old: ChatPage, page: ChatPage): ChatPage => {
  const known = new Set(old.items.filter(m => !isLocal(m)).map(keyOf));
  if (known.size > 0 && (!page.hasMore || page.items.some(m => known.has(keyOf(m))))) {
    return { items: mergeMessages(old.items, page.items), hasMore: old.hasMore };
  }
  return { items: mergeMessages(old.items.filter(isLocal), page.items), hasMore: page.hasMore };
};

/** The number on the chat button: everything unread in the branches this user may open */
export const totalUnread = (home: ChatHome) => home.branches.reduce((sum, b) => sum + b.unread + b.personalUnread, 0);

export const badgeText = (count: number) => (count > 99 ? '99+' : String(count));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "10:47 AM" */
export const timeText = (iso: string) => {
  const d = new Date(iso);
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** "Today", "Yesterday" or "28 Nov 2026" */
export const dayText = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) {
    return 'Today';
  }
  return d.toDateString() === yesterday.toDateString()
    ? 'Yesterday'
    : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const sizeText = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.0', '')} MB`;

/** One line for a list: the text, or what was attached */
export const previewText = (m: Pick<ChatMessage, 'text' | 'files'>) =>
  m.text || (m.files?.[0]?.kind === 'image' ? '📷 Photo' : m.files?.[0] ? `📎 ${m.files[0].name}` : '');

/** Key of the first of the `unread` newest messages of others. Undefined = nothing unread. */
export const firstUnreadKey = (items: ChatMessage[], unread: number, me: string): string | undefined => {
  // The server does not count deleted messages
  const others = items.filter(m => m.senderId !== me && !m.deleted);
  return unread > 0 && others.length ? keyOf(others[Math.max(0, others.length - unread)]) : undefined;
};

/** The edit time may be over while the chat is open */
export const canEdit = (m: ChatMessage, now = Date.now()) =>
  !m.status && (m.actions?.includes('edit') ?? false) && (!m.editableUntil || now < Date.parse(m.editableUntil));

/** Pinned people first, the last pinned one on top. The others stay in the order of the server. */
export const pinnedFirst = (people: ChatPerson[]) => {
  const time = (p: ChatPerson) => (p.pinnedAt ? Date.parse(p.pinnedAt) : 0);
  return [...people].sort((a, b) => time(b) - time(a));
};

export type ChatRow =
  | { key: string; day: string }
  | { key: string; unread: true }
  /** first / last = of messages in a row by the same person */
  | { key: string; message: ChatMessage; first: boolean; last: boolean };

/** Newest first (for the inverted list), with a title above each day and above the message `unreadKey`. Deleted messages are not shown. */
export const toRows = (items: ChatMessage[], unreadKey?: string): ChatRow[] => {
  const rows: ChatRow[] = [];
  let day = '';
  items.filter(m => !m.deleted).forEach(m => {
    const key = keyOf(m);
    const next = dayText(m.createdAt);
    if (next !== day) {
      rows.push({ key: `day-${next}`, day: next });
      day = next;
    }
    if (key === unreadKey) {
      rows.push({ key: 'unread', unread: true });
    }
    const above = rows[rows.length - 1];
    const joins = 'message' in above && above.message.senderId === m.senderId;
    if (joins) {
      above.last = false;
    }
    rows.push({ key, message: m, first: !joins, last: true });
  });
  return rows.reverse();
};

/** Messages of others that are newer than the row `key` */
export const countNewer = (rows: ChatRow[], key: string, me: string) => {
  const index = rows.findIndex(r => r.key === key);
  return rows.slice(0, Math.max(0, index)).filter(r => 'message' in r && r.message.senderId !== me).length;
};
