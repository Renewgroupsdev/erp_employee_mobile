import { setAccess } from '../src/core/access/accessStore';
import { ChatMessage, ChatPage } from '../src/features/chat/model/chat.types';
import { canEdit, mergeLatest, pinnedFirst, countNewer, firstUnreadKey, mergeMessages, previewText, toRows, totalUnread } from '../src/features/chat/model/chat.utils';
import { chatAccessOf } from '../src/features/chat/model/chatAccess';
import { EMOJI_GROUPS, isBigEmoji, removeBefore, splitCharacters } from '../src/features/chat/model/emoji';
import { findPeople, insertTag, splitTags, tagQuery, tagsIn } from '../src/features/chat/model/mentions';
import { ChatMock } from '../src/features/chat/service/chatMock';

// The test data waits like a real server: no need to wait here
beforeAll(() => {
  jest.spyOn(globalThis, 'setTimeout').mockImplementation(((run: () => void) => {
    run();
    return 0;
  }) as never);
});
afterAll(() => jest.restoreAllMocks());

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

  it('every role can tag the team of the group, not themselves', async () => {
    for (const [role, count] of [['employee', 5], ['lead', 5], ['admin', 6]] as const) {
      ChatMock.setRole(role);
      expect(await ChatMock.taggable('blr')).toHaveLength(count);
    }
    ChatMock.setRole('employee');
    await expect(ChatMock.taggable('mdu')).rejects.toThrow();
  });
});

describe('rights in the test data', () => {
  const branch = (id: string) => ({ kind: 'branch' as const, id });
  const person = (id: string) => ({ kind: 'person' as const, id });

  it('employee: own branch only, no branch list, no members', async () => {
    ChatMock.setRole('employee');
    const home = await ChatMock.home();
    expect(home.branches.map(b => b.id)).toEqual(['blr']);
    await expect(ChatMock.people('blr')).rejects.toThrow();
    await expect(ChatMock.messages(branch('mdu'))).rejects.toThrow();
    await expect(ChatMock.send(person('blr-4'), { clientId: 'x', text: 'hi', files: [], mentions: [] })).rejects.toThrow();
  });

  it('a group message reaches the lead and the admin', async () => {
    ChatMock.setRole('employee');
    await ChatMock.send(branch('blr'), { clientId: 'g1', text: 'hello all', files: [], mentions: [] });
    for (const role of ['lead', 'admin'] as const) {
      ChatMock.setRole(role);
      const { items } = await ChatMock.messages(branch('blr'));
      expect(items[items.length - 1]).toMatchObject({ text: 'hello all', senderName: 'Arun Kumar' });
    }
  });

  it('lead writes to a member; an employee has no personal chats', async () => {
    ChatMock.setRole('lead');
    expect((await ChatMock.people('blr')).map(p => p.id)).not.toContain('blr-1');
    await ChatMock.send(person('blr-3'), { clientId: 'p1', text: 'call me', files: [], mentions: [] });
    ChatMock.setRole('employee');
    await expect(ChatMock.people('blr')).rejects.toThrow();
    await expect(ChatMock.messages(person('blr-1'))).rejects.toThrow();
    await expect(ChatMock.send(person('blr-1'), { clientId: 'p2', text: 'ok', files: [], mentions: [] })).rejects.toThrow();
    expect((await ChatMock.home()).branches[0].personalUnread).toBe(0);
    ChatMock.setRole('admin');
    expect((await ChatMock.messages(person('blr-3'))).items).toEqual([]); // private to the two
  });

  it('counts unread group and personal messages, never the own ones', async () => {
    const unread = async () => totalUnread(await ChatMock.home());
    ChatMock.setRole('lead');
    await ChatMock.messages(branch('blr'));
    await ChatMock.messages(person('blr-3'));
    expect(await unread()).toBe(0);
    await ChatMock.send(branch('blr'), { clientId: 'u0', text: 'mine', files: [], mentions: [] });
    expect(await unread()).toBe(0);
    ChatMock.setRole('employee');
    await ChatMock.send(branch('blr'), { clientId: 'u1', text: 'a', files: [], mentions: [] });
    ChatMock.setRole('admin');
    await ChatMock.send(person('blr-1'), { clientId: 'u2', text: 'b', files: [], mentions: [] });
    ChatMock.setRole('lead');
    expect(await unread()).toBe(2);
    await ChatMock.messages(branch('blr'));
    expect(await unread()).toBe(1);
    await ChatMock.messages(person('admin'));
    expect(await unread()).toBe(0);
  });

  it('sends files, and lists show what was attached', async () => {
    const photo = { kind: 'image' as const, name: 'a.jpg', mime: 'image/jpeg', size: 10, uri: 'file:///a.jpg' };
    ChatMock.setRole('lead');
    const sent = await ChatMock.send(person('blr-6'), { clientId: 'f1', text: '', files: [photo], mentions: [] });
    expect(sent.files).toEqual([photo]);
    expect((await ChatMock.people('blr')).find(p => p.id === 'blr-6')?.lastMessage?.text).toBe('📷 Photo');
    expect(previewText({ text: '', files: [{ ...photo, kind: 'file', name: 'b.pdf' }] })).toBe('📎 b.pdf');
  });

  it('pins: lead and admin in the group, both people in a personal chat', async () => {
    const pinned = async () => (await ChatMock.messages(branch('blr'))).pinned?.map(m => m.text);
    ChatMock.setRole('lead');
    const a = await ChatMock.send(branch('blr'), { clientId: 'pin1', text: 'rule 1', files: [], mentions: [] });
    const b = await ChatMock.send(branch('blr'), { clientId: 'pin2', text: 'rule 2', files: [], mentions: [] });
    await ChatMock.pin(branch('blr'), a.id, true);
    await ChatMock.pin(branch('blr'), b.id, true);
    ChatMock.setRole('employee');
    expect(await pinned()).toEqual(['rule 2', 'rule 1']);
    await expect(ChatMock.pin(branch('blr'), a.id, false)).rejects.toThrow();
    await expect(ChatMock.remove(branch('blr'), a.id)).rejects.toThrow();
    ChatMock.setRole('lead');
    await ChatMock.pin(branch('blr'), b.id, false);
    await ChatMock.remove(branch('blr'), a.id); // a deleted message is no longer pinned
    expect(await pinned()).toEqual([]);
  });

  it('without a test role, the permissions of the login decide', async () => {
    const branchesFor = async (...permissions: string[]) => {
      setAccess({ nav: [], permissions, menu: [], widgets: [], quickActions: [] });
      return (await ChatMock.home()).branches.length;
    };
    ChatMock.setRole(null);
    expect(await branchesFor('leads.list')).toBe(1);
    await expect(ChatMock.people('blr')).rejects.toThrow();
    expect(await branchesFor('chat.members')).toBe(1);
    expect(await ChatMock.people('blr')).not.toHaveLength(0);
    expect(await branchesFor('chat.*')).toBe(3);
    setAccess(null);
  });

  it('shows only what the permissions of the login allow', () => {
    expect(chatAccessOf([])).toEqual({ selectBranch: false, allBranches: false, viewMembers: false });
    expect(chatAccessOf(['chat.*'])).toEqual({ selectBranch: true, allBranches: true, viewMembers: true });
    // "All branches" is a line of the branch list, so it needs the list
    expect(chatAccessOf(['chat.all_branches']).allBranches).toBe(false);
  });

  it('a message to all branches is in every branch; edit and delete reach all of them', async () => {
    const all = { kind: 'all' as const, id: 'all' };
    const inBranch = async (id: string) => (await ChatMock.messages(branch(id))).items.filter(m => m.toAll).map(m => m.text);
    ChatMock.setRole('lead');
    await expect(ChatMock.messages(all)).rejects.toThrow();
    await expect(ChatMock.send(all, { clientId: 'a0', text: 'x', files: [], mentions: [] })).rejects.toThrow();
    ChatMock.setRole('admin');
    const m = await ChatMock.send(all, { clientId: 'a1', text: 'holiday', files: [], mentions: [] });
    await ChatMock.send(branch('mdu'), { clientId: 'a2', text: 'only Madurai', files: [], mentions: [] });
    expect((await ChatMock.messages(all)).items.map(x => x.text)).toEqual(['holiday']);
    ChatMock.setRole('employee');
    expect((await ChatMock.home()).branches[0].unread).toBeGreaterThan(0);
    expect(await inBranch('blr')).toEqual(['holiday']);
    ChatMock.setRole('admin');
    await ChatMock.edit(branch('che'), m.id, { text: 'holiday on Monday', mentions: [] });
    expect([await inBranch('blr'), await inBranch('mdu'), await inBranch('che')]).toEqual(Array(3).fill(['holiday on Monday']));
    await ChatMock.remove(all, m.id);
    expect((await ChatMock.messages(branch('mdu'))).items.find(x => x.id === m.id)?.deleted).toBe(true);
  });

  it('edits only own messages, for everyone', async () => {
    ChatMock.setRole('employee');
    const m = await ChatMock.send(branch('blr'), { clientId: 'edit1', text: 'helo', files: [], mentions: [] });
    await ChatMock.edit(branch('blr'), m.id, { text: 'hello', mentions: [] });
    await expect(ChatMock.edit(branch('blr'), m.id, { text: '', mentions: [] })).rejects.toThrow();
    ChatMock.setRole('admin');
    const seen = (await ChatMock.messages(branch('blr'))).items.find(x => x.id === m.id);
    expect(seen).toMatchObject({ text: 'hello', edited: true, createdAt: m.createdAt });
    await expect(ChatMock.edit(branch('blr'), m.id, { text: 'no', mentions: [] })).rejects.toThrow();
  });

  it('edits only as long as the server allows', async () => {
    ChatMock.setRole('employee');
    const m = await ChatMock.send(branch('blr'), { clientId: 'edit2', text: 'late', files: [], mentions: [] });
    const end = Date.parse(m.editableUntil as string);
    expect(canEdit(m, end - 1)).toBe(true);
    expect(canEdit(m, end)).toBe(false);
    expect(canEdit({ ...m, editableUntil: undefined }, end)).toBe(true); // no limit
    const clock = jest.spyOn(Date, 'now').mockReturnValue(end);
    await expect(ChatMock.edit(branch('blr'), m.id, { text: 'x', mentions: [] })).rejects.toThrow('time to edit');
    expect((await ChatMock.messages(branch('blr'))).items.find(x => x.id === m.id)?.actions).toEqual(['delete']);
    clock.mockRestore();
  });

  it('pins people to the top, only for the user who did it', async () => {
    const names = async () => pinnedFirst(await ChatMock.people('blr')).map(p => p.id);
    ChatMock.setRole('lead');
    const before = await names();
    const last = before[before.length - 1];
    await ChatMock.pinPerson(last, true);
    expect(await names()).toEqual([last, ...before.slice(0, -1)]);
    ChatMock.setRole('admin');
    expect((await ChatMock.people('blr')).some(p => p.pinnedAt)).toBe(false);
    ChatMock.setRole('lead');
    await ChatMock.pinPerson(last, false);
    expect(await names()).toEqual(before);
  });

  it('deletes for everyone, and nothing of the text is left', async () => {
    ChatMock.setRole('employee');
    const m = await ChatMock.send(branch('blr'), { clientId: 'del1', text: 'secret', files: [], mentions: [] });
    expect(m.actions).toEqual(['edit', 'delete']);
    // Not even an admin deletes messages of others
    ChatMock.setRole('admin');
    await expect(ChatMock.remove(branch('blr'), m.id)).rejects.toThrow();
    ChatMock.setRole('employee');
    await ChatMock.remove(branch('blr'), m.id);
    ChatMock.setRole('admin');
    const seen = (await ChatMock.messages(branch('blr'))).items.find(x => x.id === m.id);
    expect(seen).toMatchObject({ deleted: true, text: '', actions: [] });
  });

  it('loads older messages page by page without a repeat', async () => {
    ChatMock.setRole('admin');
    const first = await ChatMock.messages(branch('blr'));
    const second = await ChatMock.messages(branch('blr'), first.items[0].id);
    expect(first.hasMore).toBe(true);
    expect(new Set([...ids(first), ...ids(second)]).size).toBe(40);
  });
});
