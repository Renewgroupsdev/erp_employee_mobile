import { ChatMessage, ChatPage } from '../src/features/chat/model/chat.types';
import { canEdit, mergeLatest, pinnedFirst, countNewer, firstUnreadKey, mergeMessages, previewText, toRows, totalUnread } from '../src/features/chat/model/chat.utils';
import { chatAccessOf } from '../src/features/chat/model/chatAccess';
import { EMOJI_GROUPS, isBigEmoji, removeBefore, splitCharacters } from '../src/features/chat/model/emoji';
import { findPeople, insertTag, splitTags, tagQuery, tagsIn } from '../src/features/chat/model/mentions';

const msg = (n: number, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id: `s${n}`,
  senderId: 'a',
  senderName: 'A',
  text: `t${n}`,
  createdAt: new Date(2026, 11, 26, 10, n).toISOString(),
  ...extra,
});
const ids = (p: ChatPage) => p.items.map(m => m.id);

describe('messages', () => {
  it('shows a sent message once, also when a refresh brings it before the answer', () => {
    const local = msg(5, { id: 'c1', clientId: 'c1', status: 'sending' });
    const server = msg(5, { clientId: 'c1' });
    const out = mergeMessages(mergeMessages([msg(1), local], [msg(1), server]), [server]);
    expect(out).toEqual([msg(1), server]);
  });

  it('keeps unsent messages at the end and does not lose a message to a late refresh', () => {
    const failed = msg(0, { id: 'c2', clientId: 'c2', status: 'failed' });
    const out = mergeLatest({ items: [msg(1), msg(3), failed], hasMore: true }, { items: [msg(1), msg(2)], hasMore: true });
    expect(ids(out)).toEqual(['s1', 's2', 's3', 'c2']);
    expect(out.hasMore).toBe(true);
  });

  it('leaves no hole when many messages came while the app was away', () => {
    const out = mergeLatest({ items: [msg(1), msg(2)], hasMore: false }, { items: [msg(30), msg(31)], hasMore: true });
    expect(ids(out)).toEqual(['s30', 's31']);
    expect(out.hasMore).toBe(true);
  });

  it('puts the day above its first message (list is newest first)', () => {
    const rows = toRows([msg(1), msg(2), { ...msg(3), createdAt: new Date(2026, 11, 27).toISOString() }]);
    expect(rows.map(r => ('day' in r ? 'day' : r.key))).toEqual(['s3', 'day', 's2', 's1', 'day']);
  });
});

describe('rows', () => {
  it('joins messages of one person and marks the first unread one', () => {
    const items = [msg(1), msg(2), msg(3, { senderId: 'me' }), msg(4), msg(5)];
    const key = firstUnreadKey(items, 1, 'me');
    expect(key).toBe('s5');
    const shape = toRows(items, key).map(r => ('message' in r ? `${r.key}${r.first ? 'F' : ''}${r.last ? 'L' : ''}` : r.key.slice(0, 6)));
    expect(shape).toEqual(['s5FL', 'unread', 's4FL', 's3FL', 's2L', 's1F', expect.stringMatching(/^day/)]);
    expect(firstUnreadKey(items, 0, 'me')).toBeUndefined();
    expect(firstUnreadKey(items, 99, 'me')).toBe('s1');
    // Deleted messages are not in the unread count
    expect(firstUnreadKey([msg(1), msg(2), msg(3, { deleted: true, text: '' })], 1, 'me')).toBe('s2');
  });

  it('does not show deleted messages, nor the day when nothing else is left of it', () => {
    const gone = { deleted: true, text: '' };
    const rows = toRows([msg(1, { ...gone, createdAt: new Date(2026, 11, 20).toISOString() }), msg(2), msg(3, { senderId: 'b', ...gone }), msg(4)]);
    expect(rows.map(r => r.key.slice(0, 3))).toEqual(['s4', 's2', 'day']);
    expect(rows[0]).toMatchObject({ first: false, last: true }); // joined with s2
  });

  it('counts new messages below the place the user scrolled to', () => {
    const rows = toRows([msg(1), msg(2), msg(3, { senderId: 'me' }), msg(4)]);
    expect(countNewer(rows, 's1', 'me')).toBe(2);
    expect(countNewer(rows, 's4', 'me')).toBe(0);
    expect(countNewer(rows, 'gone', 'me')).toBe(0);
  });
});

describe('emoji', () => {
  it('knows every emoji of the panel as one big character', () => {
    const wrong = EMOJI_GROUPS.flatMap(g => g.items).filter(e => splitCharacters(e).length !== 1 || !isBigEmoji(e));
    expect(wrong).toEqual([]);
    EMOJI_GROUPS.forEach(g => expect(new Set(g.items).size).toBe(g.items.length));
  });

  it('shows only 1 to 3 emojis big', () => {
    expect(isBigEmoji('👍 🎉')).toBe(true);
    expect(isBigEmoji('👍🎉🔥✅')).toBe(false);
    expect(isBigEmoji('ok 👍')).toBe(false);
    expect(isBigEmoji('5')).toBe(false);
    expect(isBigEmoji('')).toBe(false);
  });

  it('deletes a whole emoji at the cursor', () => {
    expect(removeBefore('hi 👩‍⚕️!', 'hi 👩‍⚕️'.length)).toEqual({ text: 'hi !', at: 3 });
    expect(removeBefore('🇮🇳🇮🇳', 8)).toEqual({ text: '🇮🇳', at: 4 });
    expect(removeBefore('abc', 0)).toEqual({ text: 'abc', at: 0 });
  });
});

describe('@ tagging', () => {
  const people = [{ id: '1', name: 'Arun', role: '' }, { id: '2', name: 'Arun Kumar', role: '' }, { id: '3', name: 'Priya Raman', role: '' }];

  it('finds what is typed after @', () => {
    expect(tagQuery('hi @pri', 7)).toBe('pri');
    expect(tagQuery('@', 1)).toBe('');
    expect(tagQuery('hi @pri you', 7)).toBe('pri');
    expect(tagQuery('mail a@b', 8)).toBeNull();
    expect(tagQuery('hello', 5)).toBeNull();
    expect(findPeople(people, 'ra').map(p => p.id)).toEqual(['3']);
    expect(findPeople(people, 'arun kumar ')).toEqual([]); // finished: the list closes
  });

  it('puts the name at the cursor', () => {
    expect(insertTag('hi @pri', 7, 'Priya Raman')).toEqual({ text: 'hi @Priya Raman ', at: 16 });
    expect(insertTag('hi @pri come', 7, 'Priya Raman')).toEqual({ text: 'hi @Priya Raman come', at: 16 });
  });

  it('knows who is tagged', () => {
    expect(tagsIn('@Arun Kumar and @Priya Raman, @Priya Raman!', people).map(p => p.id)).toEqual(['2', '3']);
    expect(tagsIn('@Arunkumar x@Arun Arun', people)).toEqual([]);
    expect(splitTags('hi @Arun!', people).map(p => p.text)).toEqual(['hi ', '@Arun', '!']);
  });
});

describe('rights and pins', () => {
  it('shows only what the permissions of the login allow', () => {
    expect(chatAccessOf([])).toEqual({ selectBranch: false, allBranches: false, viewMembers: false });
    expect(chatAccessOf(['chat.view', 'chat.members'])).toEqual({ selectBranch: false, allBranches: false, viewMembers: true });
    expect(chatAccessOf(['chat.*'])).toEqual({ selectBranch: true, allBranches: true, viewMembers: true });
    // "All branches" is a line of the branch list, so it needs the list
    expect(chatAccessOf(['chat.all_branches']).allBranches).toBe(false);
  });

  it('edits only as long as the server allows', () => {
    const m = msg(1, { actions: ['edit'], editableUntil: '2026-12-26T12:00:00Z' });
    const end = Date.parse('2026-12-26T12:00:00Z');
    expect(canEdit(m, end - 1)).toBe(true);
    expect(canEdit(m, end)).toBe(false);
    expect(canEdit({ ...m, editableUntil: undefined }, end)).toBe(true); // no limit
    expect(canEdit({ ...m, actions: ['delete'] }, end - 1)).toBe(false);
  });

  it('puts pinned people first, the last pinned one on top', () => {
    const person = (id: string, pinnedAt?: string) => ({ id, name: id, role: '', online: false, canChat: true, unread: 0, pinnedAt });
    const people = [person('a'), person('b', '2026-12-25T10:00:00Z'), person('c'), person('d', '2026-12-26T10:00:00Z')];
    expect(pinnedFirst(people).map(p => p.id)).toEqual(['d', 'b', 'a', 'c']);
  });

  it('counts everything unread for the chat button', () => {
    const branch = { id: '1', name: 'A', memberCount: 1, onlineCount: 1 };
    const branches = [{ ...branch, unread: 2, personalUnread: 1 }, { ...branch, id: '2', unread: 4, personalUnread: 0 }];
    expect(totalUnread({ me: '1', defaultBranchId: null, branches })).toBe(7);
  });

  it('lists show what was attached', () => {
    const file = { mime: '', size: 1, uri: 'https://x' };
    expect(previewText({ text: '', files: [{ ...file, kind: 'image', name: 'a.jpg' }] })).toBe('📷 Photo');
    expect(previewText({ text: '', files: [{ ...file, kind: 'file', name: 'a.pdf' }] })).toBe('📎 a.pdf');
    expect(previewText({ text: 'see', files: [{ ...file, kind: 'file', name: 'a.pdf' }] })).toBe('see');
  });
});
