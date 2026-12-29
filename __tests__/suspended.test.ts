import { AxiosError, AxiosHeaders, InternalAxiosRequestConfig } from 'axios';

import { apiClient, setUnauthorizedHandler } from '../src/core/api/apiClient';
import { TokenStorage } from '../src/core/api/tokenStorage';

/** The server answers every call with this */
const answer = (status: number, data: object) => {
  apiClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    throw new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, { status, data, statusText: '', headers: new AxiosHeaders(), config });
  };
};
const SUSPENDED = { success: false, code: 'ACCOUNT_SUSPENDED', message: 'Your ID is suspended. Contact HR.' };
const handler = jest.fn();

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  handler.mockReset();
  setUnauthorizedHandler(handler);
  TokenStorage.set('t');
});

test.each([401, 403])('suspended account (%i): session ends, the text of the server comes once', async status => {
  answer(status, SUSPENDED);
  await Promise.all([apiClient.get('a').catch(() => undefined), apiClient.get('b').catch(() => undefined)]);
  expect(TokenStorage.get()).toBeNull();
  expect(handler.mock.calls.filter(c => c[0])).toEqual([[SUSPENDED.message]]);
});

test('login of a suspended account: no extra alert, the login screen shows the text', async () => {
  TokenStorage.clear();
  answer(403, SUSPENDED);
  await expect(apiClient.post('auth/login')).rejects.toMatchObject({ message: SUSPENDED.message });
  expect(handler).toHaveBeenCalledWith(undefined);
});

test('a normal 401 ends the session without the alert, a normal 403 changes nothing', async () => {
  answer(403, { code: 'FORBIDDEN', message: 'No permission' });
  await apiClient.get('a').catch(() => undefined);
  expect(handler).not.toHaveBeenCalled();
  expect(TokenStorage.get()).toBe('t');
  answer(401, { message: 'Expired' });
  await apiClient.get('a').catch(() => undefined);
  expect(handler).toHaveBeenCalledWith(undefined);
});
