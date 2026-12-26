const mockRequest = jest.fn();
jest.mock('axios', () => ({
  __esModule: true,
  default: {
    create: () => ({ request: (c: unknown) => mockRequest(c) }),
    isAxiosError: (e: { response?: unknown }) => !!e?.response,
  },
}));
jest.mock('../src/features/gmail/service/googleAuth', () => ({
  GoogleAuth: { getAccessToken: async () => 'token' },
  GmailAuthError: class extends Error {},
}));

import { GmailMessage } from '../src/features/gmail/model/gmail.types';
import { GmailApi } from '../src/features/gmail/service/gmailApi';

declare const btoa: (text: string) => string;
type Config = { method: string; url: string; data?: unknown };
const raw = (id: string, labelIds: string[]) => ({ id, threadId: id, labelIds, internalDate: '5', payload: { headers: [] } });
const row = (id: string, over: Partial<GmailMessage> = {}) =>
  ({ id, labelIds: [], unread: false, starred: false, ...over } as GmailMessage);
/** Answers each request from `answers`; a missing one fails with 404 */
const serve = (answers: (c: Config) => unknown) =>
  mockRequest.mockImplementation(async (c: Config) => {
    const data = answers(c);
    if (data === undefined) {
      throw { response: { status: 404, data: {} } };
    }
    return { data };
  });
const calls = () => mockRequest.mock.calls.map(([c]: [Config]) => `${c.method} ${c.url}`);

beforeEach(() => {
  mockRequest.mockReset();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('GmailApi.list', () => {
  test('fetches only unknown rows and updates unread / star of the known ones', async () => {
    serve(c => {
      if (c.url.startsWith('/messages?')) {
        const ids = c.url.includes('labelIds=UNREAD') ? ['a'] : c.url.includes('labelIds=STARRED') ? [] : ['new', 'a', 'b'];
        return { messages: ids.map(id => ({ id, threadId: id })) };
      }
      return raw('new', ['INBOX', 'UNREAD']);
    });
    const known = new Map([['a', row('a')], ['b', row('b', { starred: true, labelIds: ['STARRED'] })]]);
    const page = await GmailApi.list({ folder: 'primary', known });
    expect(page.messages.map(m => [m.id, m.unread, m.starred])).toEqual([['new', true, false], ['a', true, false], ['b', false, false]]);
    expect(page.messages[2].labelIds).toEqual([]);
    expect(calls()[0]).toBe('GET /messages?q=in%3Ainbox%20category%3Aprimary&maxResults=20');
    expect(calls().filter(c => c.startsWith('GET /messages/'))).toEqual([
      'GET /messages/new?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date&metadataHeaders=Content-Type',
    ]);
  });

  test('drafts carry their draft id; a draft that was just sent is skipped', async () => {
    serve(c => {
      if (c.url.startsWith('/drafts?')) {
        return { drafts: [{ id: 'd1', message: { id: 'm1' } }, { id: 'd2', message: { id: 'gone' } }, { id: 'd3', message: { id: 'sent' } }] };
      }
      return c.url.startsWith('/messages/m1?') ? raw('m1', ['DRAFT']) : c.url.startsWith('/messages/sent?') ? raw('sent', ['SENT']) : undefined;
    });
    const page = await GmailApi.list({ folder: 'drafts' });
    expect(page.messages.map(m => [m.id, m.draftId])).toEqual([['m1', 'd1']]);
  });

  test('stops fetching when the folder was left', async () => {
    serve(() => ({ messages: [{ id: 'a' }, { id: 'b' }] }));
    await GmailApi.list({ folder: 'trash', isStale: () => true });
    expect(calls()).toEqual(['GET /messages?q=in%3Atrash&maxResults=20&includeSpamTrash=true']);
  });
});

describe('getDraft', () => {
  const part = (mimeType: string, text: string) => ({ mimeType, body: { data: btoa(text) } });
  const open = async (parts: object[]) => {
    serve(() => ({ id: 'd', message: { ...raw('m', ['DRAFT']), payload: { headers: [{ name: 'Subject', value: 'Hi' }], parts } } }));
    return GmailApi.getDraft('d');
  };
  test('simple text can be edited', async () => {
    const d = await open([part('text/plain', 'a\r\nb'), part('text/html', '<div>a</div><div>b</div>')]);
    expect(d).toMatchObject({ subject: 'Hi', body: 'a\nb', locked: false });
  });
  test('a link in the text locks it', async () => {
    const d = await open([part('text/plain', 'x.apk'), part('text/html', '<a href="https://drive">x.apk</a>')]);
    expect(d.locked).toBe(true);
  });
  test('a file is listed, downloaded when needed, and saved again', async () => {
    const d = await open([part('text/plain', 'x'), { mimeType: 'application/pdf', filename: 'x.pdf', body: { attachmentId: 'at1', size: 2 } }]);
    expect(d).toMatchObject({ locked: false, files: [{ name: 'x.pdf', size: 2, remote: { messageId: 'm', attachmentId: 'at1' } }] });
    mockRequest.mockClear();
    serve(c => (c.method === 'GET' ? { data: '-_8' } : { id: 'd' }));
    const files = await GmailApi.loadFiles(d.files);
    expect(files[0].data).toBe('+/8=');
    await GmailApi.saveDraft({ ...d, files }, 'd');
    expect(calls()).toEqual([
      'GET /messages/m/attachments/at1',
      'PUT https://gmail.googleapis.com/upload/gmail/v1/users/me/drafts/d?uploadType=multipart',
    ]);
    expect(mockRequest.mock.calls[1][0].data).toContain('+/8=');
  });
  test('a part the app does not know locks it', async () => {
    expect((await open([part('text/plain', 'x'), { mimeType: 'message/rfc822' }])).locked).toBe(true);
  });
});

describe('restore', () => {
  const restore = async (labelIds: string[]) => {
    serve(() => raw('x', labelIds));
    await GmailApi.restore('x');
    return calls();
  };
  test('received mail goes back to the inbox', async () => {
    expect(await restore([])).toEqual(['POST /messages/x/untrash', 'POST /messages/x/modify']);
  });
  test('sent mail is not put in the inbox', async () => {
    expect(await restore(['SENT'])).toEqual(['POST /messages/x/untrash']);
  });
});

test('a busy answer is tried again', async () => {
  jest.useFakeTimers();
  mockRequest
    .mockRejectedValueOnce({ response: { status: 403, data: { reason: 'rateLimitExceeded' } } })
    .mockResolvedValueOnce({ data: {} });
  const done = GmailApi.trash('x');
  await jest.advanceTimersByTimeAsync(1500);
  await done;
  expect(mockRequest).toHaveBeenCalledTimes(2);
  jest.useRealTimers();
});
