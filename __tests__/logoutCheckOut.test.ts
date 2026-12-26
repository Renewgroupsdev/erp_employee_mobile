jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(async () => null), setItem: jest.fn(async () => undefined), removeItem: jest.fn(async () => undefined) },
}));
jest.mock('../src/core/location', () => ({ LocationService: { getCurrentPosition: jest.fn(async () => null) }, reverseGeocode: jest.fn(async () => null) }));
jest.mock('../src/core/push/pushService', () => ({ PushService: { getDeviceToken: jest.fn() } }));
jest.mock('../src/core/storage/sessionStorage', () => ({ SessionStorage: { clearSession: jest.fn(async () => undefined), clearRoleId: jest.fn(async () => undefined) } }));
jest.mock('../src/navigation/dynamic/navConfigStore', () => ({ NavConfigService: { reset: jest.fn(async () => undefined) } }));
jest.mock('../src/core/api', () => ({
  Api: { post: jest.fn() },
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiList: jest.fn(),
  rolePath: (p: string) => p,
  ENDPOINTS: { LOGOUT: 'auth/logout', ATTENDANCE_TODAY: 'today', ATTENDANCE_CHECK_OUT: 'check-out' },
  TokenStorage: { clear: jest.fn(), clearRoleId: jest.fn() },
}));

import { Api, apiGet, apiPost, TokenStorage } from '../src/core/api';
import { AttendanceService } from '../src/features/attendance/service/attendanceService';
import { AttendanceStore } from '../src/features/attendance/service/attendanceStore';
import { AuthService } from '../src/features/login/service/authService';

const calls: string[] = [];
const get = apiGet as jest.Mock;
const post = apiPost as jest.Mock;
const at = (msAgo: number) => new Date(Date.now() - msAgo).toISOString();
const checkIn = () =>
  AttendanceStore.setActive({ id: '1', type: 'check_in', at: Date.now(), latitude: 9.9, longitude: 78.1, accuracy: 10, mocked: false, place: null });

beforeAll(() => {
  // Noon: "minutes ago" always stays on the same day
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12), doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
});
afterAll(() => jest.useRealTimers());

beforeEach(async () => {
  await AttendanceStore.reset();
  jest.clearAllMocks();
  calls.length = 0;
  get.mockResolvedValue(null);
  post.mockImplementation(async () => {
    calls.push('check-out sent');
    await Promise.resolve();
    calls.push('check-out done');
  });
  (Api.post as jest.Mock).mockImplementation(async (p: string) => calls.push(p));
});

it('finishes the check-out before auth/logout, then forgets the attendance', async () => {
  await checkIn();
  await AuthService.logout({ mustCheckOut: true });
  expect(calls).toEqual(['check-out sent', 'check-out done', 'auth/logout']);
  expect(post).toHaveBeenCalledWith('check-out', { latitude: 9.9, longitude: 78.1, accuracy: 10, mocked: false });
  expect(AttendanceStore.get().active).toBeNull();
});

it('sends no check-out when not checked in or already checked out', async () => {
  await AuthService.logout({ mustCheckOut: true });
  get.mockResolvedValue({ marked: true, checkIn: at(60000), checkOut: at(30000) });
  await AuthService.logout({ mustCheckOut: true });
  expect(calls).toEqual(['auth/logout', 'auth/logout']);
});

it('checks out when only the server knows the attendance is open', async () => {
  get.mockResolvedValue({ marked: true, checkIn: at(60000), checkOut: null });
  await AuthService.logout({ mustCheckOut: true });
  expect(calls).toEqual(['check-out sent', 'check-out done', 'auth/logout']);
});

it('stays logged in and checked in when a required check-out fails', async () => {
  await checkIn();
  post.mockRejectedValue(new Error('offline'));
  await expect(AuthService.logout({ mustCheckOut: true })).rejects.toThrow('offline');
  expect(calls).toEqual([]);
  expect(TokenStorage.clear).not.toHaveBeenCalled();
  expect(AttendanceStore.get().active).not.toBeNull();
});

it('auto logout and an ended session log out even when the check-out fails', async () => {
  await checkIn();
  post.mockRejectedValue(new Error('offline'));
  await AuthService.logout();
  await checkIn();
  post.mockRejectedValue({ type: 'unauthorized' });
  await AuthService.logout({ mustCheckOut: true });
  expect(calls).toEqual(['auth/logout', 'auth/logout']);
});

it('shows a second check-in of the day as open', async () => {
  AttendanceStore.setGeofence({ lastFix: { latitude: 9.9, longitude: 78.1, accuracy: 10 } as never, lastFixAt: Date.now() });
  get.mockResolvedValue({ marked: true, checkIn: at(10000), checkOut: at(60000) });
  await AttendanceService.fetchToday();
  expect(AttendanceStore.get().active).not.toBeNull();
  get.mockResolvedValue({ marked: true, checkIn: at(60000), checkOut: at(10000) });
  await AttendanceService.fetchToday();
  expect(AttendanceStore.get().active).toBeNull();
});
