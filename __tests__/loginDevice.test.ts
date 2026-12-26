jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(async () => null), setItem: jest.fn(async () => undefined), removeItem: jest.fn(async () => undefined) },
}));
jest.mock('../src/core/location', () => ({ LocationService: {}, reverseGeocode: jest.fn() }));
jest.mock('../src/navigation/dynamic/navConfigStore', () => ({ NavConfigService: {} }));
jest.mock('../src/core/push/pushService', () => ({ PushService: { getDeviceToken: jest.fn() } }));
jest.mock('../src/core/security/deviceSecurity', () => ({ DeviceSecurity: { getDeviceId: jest.fn(() => 'device-1') } }));
jest.mock('../src/core/api', () => ({ Api: { post: jest.fn(async () => ({ success: true })) }, ENDPOINTS: { LOGIN: 'auth/login' }, TokenStorage: {} }));

import { Api } from '../src/core/api';
import { PushService } from '../src/core/push/pushService';
import { AuthService } from '../src/features/login/service/authService';

const getToken = PushService.getDeviceToken as jest.Mock;
const form = { emp_code: 'E1', password: 'x', device_name: 'mobile', device_type: 'android', latitude: 0, longitude: 0, server: 'test' };
const sent = () => (Api.post as jest.Mock).mock.calls[0];

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.useRealTimers());

it('sends the device id and the push token with the login', async () => {
  getToken.mockResolvedValue('fcm-1');
  await AuthService.login(undefined, form);
  expect(sent()[0]).toBe('auth/login');
  expect(sent()[1]).toEqual({ ...form, device_id: 'device-1', fcm_token: 'fcm-1' });
});

it('still logs in when Firebase fails', async () => {
  getToken.mockRejectedValue(new Error('SERVICE_NOT_AVAILABLE'));
  await AuthService.login(undefined, form);
  expect(sent()[1].fcm_token).toBeNull();
});

it('still logs in when Firebase does not answer', async () => {
  jest.useFakeTimers();
  getToken.mockReturnValue(new Promise(() => undefined));
  const login = AuthService.login(undefined, form);
  await jest.advanceTimersByTimeAsync(5000);
  await login;
  expect(sent()[1].fcm_token).toBeNull();
});
