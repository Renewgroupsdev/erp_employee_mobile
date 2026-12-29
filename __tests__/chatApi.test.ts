import { AxiosRequestConfig } from 'axios';

import { apiClient, TokenStorage } from '../src/core/api';
import { ChatApi } from '../src/features/chat/service/chatApi';
import chatExamples from './fixtures/chatExamples.json';

/** Example bodies and answers of the chat API */
const examples = (name: string): Record<string, any>[] => (chatExamples as Record<string, Record<string, any>[]>)[name];
const answerOf = (name: string) => examples(name).find(e => 'success' in e);
const bodyOf = (name: string) => examples(name).find(e => !('success' in e));

let sent: AxiosRequestConfig;
const answer = (data: unknown) => {
  apiClient.defaults.adapter = async config => {
    sent = config;
    return { data, status: 200, statusText: 'OK', headers: {}, config };
  };
};
const call = () => `${sent.method?.toUpperCase()} ${sent.url}`;
const body = () => JSON.parse(sent.data);
const blr = { kind: 'branch' as const, id: '1' };

beforeAll(() => {
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  jest.spyOn(TokenStorage, 'getRoleId').mockReturnValue(8);
});

it('home, also with numbers as ids', async () => {
  answer(answerOf('home'));
  const home = await ChatApi.home();
  expect(call()).toBe('GET 8/chat/home');
  expect(home).toMatchObject({ me: '17', defaultBranchId: '1' });
  expect(home.branches[0]).toEqual({ id: '1', name: 'Bengaluru', memberCount: 6, onlineCount: 3, unread: 3, personalUnread: 1 });
  answer({ data: { me: 17, default_branch_id: null, branches: [{ id: 2, name: 'Madurai' }] } });
  expect(await ChatApi.home()).toMatchObject({ me: '17', defaultBranchId: null, branches: [{ id: '2', unread: 0 }] });
});

it('members, people to tag, and pinning a person', async () => {
  answer(answerOf('members'));
  const [priya, arun] = await ChatApi.people('1');
  expect(call()).toBe('GET 8/chat/branches/1/members');
  expect(priya).toMatchObject({ canChat: true, unread: 1, lastMessage: { text: 'Please call me' }, pinnedAt: '2026-12-26T08:00:00Z' });
  expect(arun).toMatchObject({ canChat: false, lastMessage: undefined, pinnedAt: undefined });
  answer(answerOf('taggable'));
  expect(await ChatApi.taggable('1')).toHaveLength(2);
  expect(call()).toBe('GET 8/chat/branches/1/taggable');
  answer(answerOf('pinPerson'));
  await ChatApi.pinPerson('42', true);
  expect(call()).toBe('PUT 8/chat/members/42/pin');
  expect(body()).toEqual(bodyOf('pinPerson'));
});

it('messages: newest page and older ones', async () => {
  answer(answerOf('messages'));
  const page = await ChatApi.messages(blr);
  expect(call()).toBe('GET 8/chat/threads/branch/1/messages');
  expect(sent.params).toEqual({ limit: 20 });
  expect(page).toMatchObject({ hasMore: true, unread: 2, pinned: [{ id: '480' }] });
  const [first, second, third] = page.items;
  expect(first).toMatchObject({ actions: ['pin'], editableUntil: undefined, clientId: undefined, mentions: [{ id: '43', name: 'Arun Kumar' }] });
  expect(second).toMatchObject({ edited: true, actions: ['edit', 'pin', 'delete'], files: [{ kind: 'file', name: 'prices.pdf', uri: expect.stringMatching(/^https/) }] });
  expect(third).toMatchObject({ deleted: true, text: '', actions: [] });
  const older = await ChatApi.messages({ kind: 'all', id: 'all' }, '501');
  expect(call()).toBe('GET 8/chat/threads/all/all/messages');
  expect(sent.params).toEqual({ limit: 20, before: '501' });
  expect(older).toMatchObject({ unread: undefined, pinned: undefined });
});

it('sends text as JSON and files as a form', async () => {
  answer(answerOf('send'));
  const mentions = [{ id: '43', name: 'Arun Kumar' }];
  const message = { clientId: 'c-1798277400000-1', text: '@Arun Kumar please check room 2', files: [], mentions };
  expect(await ChatApi.send(blr, message)).toMatchObject({ id: '504', clientId: message.clientId });
  expect(call()).toBe('POST 8/chat/threads/branch/1/messages');
  expect(body()).toEqual(bodyOf('send'));

  const append = jest.spyOn(FormData.prototype, 'append').mockImplementation(() => undefined);
  await ChatApi.send({ kind: 'person', id: '42' }, { ...message, files: [{ kind: 'image', name: 'a.jpg', mime: 'image/jpeg', size: 9, uri: 'file:///a.jpg' }] });
  expect(call()).toBe('POST 8/chat/threads/person/42/messages');
  expect(append.mock.calls).toEqual([
    ['client_id', message.clientId],
    ['text', message.text],
    ['mentions', JSON.stringify(mentions)],
    ['files[]', { uri: 'file:///a.jpg', name: 'a.jpg', type: 'image/jpeg' }],
  ]);
  append.mockRestore();
});

it('edits, deletes and pins', async () => {
  answer(answerOf('edit'));
  await ChatApi.edit(blr, '504', { text: 'Room 2 is ready now', mentions: [] });
  expect(call()).toBe('PATCH 8/chat/threads/branch/1/messages/504');
  expect(body()).toEqual(bodyOf('edit'));
  answer(answerOf('remove'));
  await ChatApi.remove(blr, '504');
  expect(call()).toBe('DELETE 8/chat/threads/branch/1/messages/504');
  answer(answerOf('pinMessage'));
  await ChatApi.pin(blr, '480', true);
  expect(call()).toBe('PUT 8/chat/threads/branch/1/messages/480/pin');
  expect(body()).toEqual(bodyOf('pinMessage'));
});
