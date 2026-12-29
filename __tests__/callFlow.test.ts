const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k: string) => mockStore.get(k) ?? null),
    setItem: jest.fn(async (k: string, v: string) => void mockStore.set(k, v)),
    removeItem: jest.fn(async (k: string) => void mockStore.delete(k)),
  },
}));
jest.mock('../src/core/api', () => ({
  Api: { upload: jest.fn() },
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  rolePath: (p: string) => p,
  toApiError: (e: unknown) => e,
  ENDPOINTS: { CALL_OUTCOMES: 'calls/outcomes', CALL_RECORDINGS: 'calls/recordings' },
}));
const mockFiles: { current: unknown[] | null } = { current: [] };
jest.mock('../src/features/callOutcome/service/recordingAccess', () => ({
  RecordingAccess: { supported: true, ask: jest.fn(async () => true), list: jest.fn(async () => mockFiles.current) },
}));
jest.mock('../src/navigation/navigationRef', () => ({ NavigationService: { navigate: jest.fn(), goBack: jest.fn() } }));

import { Linking } from 'react-native';

import { Api, apiPost } from '../src/core/api';
import { DEFAULT_OUTCOMES, missingIn, toAnswer } from '../src/features/callOutcome/model/callOutcome.utils';
import { hasNumber, inWindow } from '../src/features/callOutcome/model/recording.utils';
import { CallFlow } from '../src/features/callOutcome/service/callFlow';
import { setSessionUser } from '../src/features/login/model/sessionUser';
import { NavigationService } from '../src/navigation/navigationRef';

const post = apiPost as jest.Mock;
const upload = Api.upload as jest.Mock;
const file = (id: string, name: string, addedAt = Date.now()) => ({ id, uri: `content://${id}`, name, mimeType: 'audio/mp4', size: 9, durationMs: 0, addedAt });
const settle = () => new Promise<void>(r => setTimeout(() => r(), 20));
const jobs = () => JSON.parse(mockStore.get('@calls/recordings/1') ?? '[]');
const target = { leadId: '21', name: 'Meena', phone: '98765 01234' };
const option = (key: string) => DEFAULT_OUTCOMES.find(o => o.key === key)!;
const answer = () => toAnswer(CallFlow.current()!, option('not_interested'));
let dial: jest.SpyInstance;

beforeEach(async () => {
  setSessionUser({ id: 1 });
  if (CallFlow.current()) {
    await CallFlow.finish(answer());
  }
  mockFiles.current = [];
  mockStore.clear();
  jest.clearAllMocks();
  post.mockResolvedValue({});
  upload.mockResolvedValue({});
  dial = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
});

it('stores the call before the dialer opens, and shows the screen', async () => {
  dial.mockImplementation(async () => {
    expect(mockStore.get('@calls/open/1')).toContain('Meena');
  });
  await CallFlow.start(target);
  expect(dial).toHaveBeenCalledWith('tel:9876501234');
  expect(NavigationService.navigate).toHaveBeenCalledWith('CallOutcome');
});

it('does not start a second call while one has no answer', async () => {
  await CallFlow.start(target);
  await CallFlow.start({ ...target, leadId: '22' });
  expect(dial).toHaveBeenCalledTimes(1);
  expect(CallFlow.current()?.target.leadId).toBe('21');
});

it('asks nothing when the phone has no dialer', async () => {
  dial.mockRejectedValue(new Error('no dialer'));
  await CallFlow.start(target);
  expect(CallFlow.current()).toBeNull();
  expect(mockStore.size).toBe(0);
  expect(NavigationService.goBack).toHaveBeenCalled();
});

it('restores the call with its draft after a restart, only for the same user', async () => {
  await CallFlow.start(target);
  CallFlow.saveDraft({ outcome: 'complaint', notes: 'half', date: '', time: '' });
  setSessionUser({ id: 2 });
  expect(await CallFlow.restore()).toBeNull(); // also drops it from memory, like a restart
  setSessionUser({ id: 1 });
  expect((await CallFlow.restore())?.draft.notes).toBe('half');
});

it('keeps the call open when the answer was not saved', async () => {
  await CallFlow.start(target);
  post.mockRejectedValue(new Error('404'));
  await expect(CallFlow.submit(answer())).rejects.toThrow('404');
  expect(CallFlow.current()).not.toBeNull();
});

it('a kept answer closes the call and is sent later, once', async () => {
  await CallFlow.start(target);
  const kept = answer();
  await CallFlow.keep(kept);
  expect(CallFlow.current()).toBeNull();
  post.mockRejectedValueOnce(new Error('offline'));
  await CallFlow.sendUnsent();
  await CallFlow.sendUnsent();
  await CallFlow.sendUnsent();
  expect(post).toHaveBeenCalledTimes(2);
  expect(post).toHaveBeenLastCalledWith('calls/outcomes', kept);
});

it('a saved answer closes the call and tells the lists', async () => {
  const reload = jest.fn();
  const stop = CallFlow.onAnswered(reload);
  await CallFlow.start(target);
  await CallFlow.submit(answer());
  stop();
  expect(CallFlow.current()).toBeNull();
  expect(mockStore.has('@calls/open/1')).toBe(false);
  expect(reload).toHaveBeenCalledTimes(1);
});

it('needs an outcome, notes, and a date in the future for some', () => {
  const now = new Date(2026, 11, 26, 12);
  const draft = { outcome: '', notes: 'Asked for the price', date: '', time: '' };
  expect(missingIn({ ...draft, notes: ' \n' }, option('complaint'), now)).toMatch('notes');
  expect(missingIn({ ...draft, notes: '', date: '26-12-2026', time: '15:00' }, option('busy_call_back'), now)).toMatch('notes');
  expect(missingIn(draft, undefined, now)).toMatch('Choose what happened');
  expect(missingIn(draft, option('complaint'), now)).toBeNull();
  expect(missingIn(draft, option('busy_call_back'), now)).toMatch('Choose the next');
  expect(missingIn({ ...draft, date: '26-12-2026', time: '11:00' }, option('busy_call_back'), now)).toMatch('future');
  expect(missingIn({ ...draft, date: '26-12-2026', time: '15:00' }, option('busy_call_back'), now)).toBeNull();
});

it('sends General, Cool or Hot together with the next date only', async () => {
  await CallFlow.start(target);
  const draft = { outcome: 'price_enquiry', notes: '', date: '30-12-2026', time: '10:00' };
  const body = (key: string, temperature?: 'hot') => toAnswer({ ...CallFlow.current()!, draft: { ...draft, temperature } }, option(key)).leadTemperature;
  expect(body('price_enquiry')).toBe('general');
  expect(body('price_enquiry', 'hot')).toBe('hot');
  expect(body('not_interested', 'hot')).toBeNull();
});

describe('call recordings', () => {
  it('finds the number in the file names of different phones', () => {
    const phone = '98765 01234';
    ['+919876501234 2026-12-26 17-31-01.m4a', 'Call recording 9876501234_261226_173101.m4a', 'Meena(00919876501234)_20261226173101.mp3', '98765 01234 2026.m4a', '09876501234.amr'].forEach(n =>
      expect([n, hasNumber(n, phone)]).toEqual([n, true]),
    );
    ['Meena 2026-12-26 17-31-01.m4a', '+919876501235 2026.m4a', '98765012345 2026.m4a', '20261226173101.m4a'].forEach(n => expect([n, hasNumber(n, phone)]).toEqual([n, false]));
    expect(hasNumber('Call 2026.m4a', '')).toBe(false);
  });

  it('takes only calls between the Call tap and the answer', () => {
    const at = '2026-12-26T12:00:00.000Z';
    const t = Date.parse(at);
    const f = (addedAt: number, durationMs: number) => ({ ...file('1', ''), addedAt, durationMs });
    expect(inWindow(f(t + 60000, 50000), at, t + 90000)).toBe(true);
    expect(inWindow(f(t + 600000, 580000), at, t + 90000)).toBe(true); // still talking while answering
    expect(inWindow(f(t - 60000, 50000), at, t + 90000)).toBe(false); // the call before
    expect(inWindow(f(t + 600000, 50000), at, t + 90000)).toBe(false); // a later call
  });

  it('uploads the matching file once, after the answer, and nothing else', async () => {
    await CallFlow.start(target);
    mockFiles.current = [file('7', '+919876501234 2026.m4a'), file('8', 'Private person 2026.m4a')];
    await CallFlow.submit(answer());
    await settle(); // the upload runs in the background
    await CallFlow.sendUnsent();
    await CallFlow.sendUnsent();
    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload.mock.calls[0][0]).toBe('calls/recordings');
    expect(jobs()[0].sent).toEqual(['7']);
  });

  it('respects the choice of the user', async () => {
    await CallFlow.start(target);
    CallFlow.saveDraft({ outcome: '', notes: '', date: '', time: '', picked: ['8'], removed: ['7'] });
    mockFiles.current = [file('7', '+919876501234 2026.m4a'), file('8', 'Meena 2026.m4a')];
    await CallFlow.submit(answer());
    await settle(); // the upload runs in the background
    await CallFlow.sendUnsent();
    expect(jobs()[0].sent).toEqual(['8']);
  });

  it('waits until the server has the answer, and repeats a failed upload', async () => {
    await CallFlow.start(target);
    mockFiles.current = [file('7', '+919876501234 2026.m4a')];
    await CallFlow.keep(answer());
    post.mockRejectedValueOnce({ status: 404 });
    await CallFlow.sendUnsent();
    expect(upload).not.toHaveBeenCalled();
    upload.mockRejectedValueOnce({ status: 500 });
    await CallFlow.sendUnsent();
    expect(jobs()[0].sent).toEqual([]);
    await CallFlow.sendUnsent();
    expect(jobs()[0].sent).toEqual(['7']);
  });
});
