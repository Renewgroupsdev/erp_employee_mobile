import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  token: '@auth/token',
  refreshToken: '@auth/refresh_token',
  user: '@auth/user',
  rememberedId: '@auth/remembered_id',
  roleId: '@auth/role_id',
  access: '@auth/access',
} as const;

/** Never crash the app because storage failed */
const safe = async <T>(fn: () => Promise<T>, fallback: T): Promise<T> => {
  try {
    return await fn();
  } catch (error) {
    if (__DEV__) {
      console.log('SessionStorage error:', error);
    }
    return fallback;
  }
};

export const SessionStorage = {
  getToken: () => safe(() => AsyncStorage.getItem(KEYS.token), null),

  saveToken: (token: string) =>
    safe(() => AsyncStorage.setItem(KEYS.token, token), undefined),

  getRefreshToken: () => safe(() => AsyncStorage.getItem(KEYS.refreshToken), null),

  saveRefreshToken: (token: string) =>
    safe(() => AsyncStorage.setItem(KEYS.refreshToken, token), undefined),

  /** Logged-in user (JSON) so the dashboard header works after app restart */
  getUser: <T>() =>
    safe(async () => {
      const raw = await AsyncStorage.getItem(KEYS.user);
      return raw ? (JSON.parse(raw) as T) : null;
    }, null),

  saveUser: (user: unknown) =>
    safe(() => AsyncStorage.setItem(KEYS.user, JSON.stringify(user)), undefined),

  /** Permissions + menu + dashboard widgets the server sent at login (JSON) */
  getAccess: <T>() =>
    safe(async () => {
      const raw = await AsyncStorage.getItem(KEYS.access);
      return raw ? (JSON.parse(raw) as T) : null;
    }, null),

  saveAccess: (access: unknown) =>
    safe(() => AsyncStorage.setItem(KEYS.access, JSON.stringify(access)), undefined),

  clearAccess: () => safe(() => AsyncStorage.removeItem(KEYS.access), undefined),

  clearSession: () =>
    safe(
      () =>
        Promise.all(
          [KEYS.token, KEYS.refreshToken, KEYS.user, KEYS.access].map(key => AsyncStorage.removeItem(key)),
        ).then(() => undefined),
      undefined,
    ),

  /** Role id from login. Not removed by clearSession(): only clearRoleId() on logout. */
  getRoleId: () => safe(() => AsyncStorage.getItem(KEYS.roleId), null),

  saveRoleId: (id: number | string) =>
    safe(() => AsyncStorage.setItem(KEYS.roleId, String(id)), undefined),

  clearRoleId: () => safe(() => AsyncStorage.removeItem(KEYS.roleId), undefined),

  getRememberedId: () =>
    safe(() => AsyncStorage.getItem(KEYS.rememberedId), null),

  saveRememberedId: (id: string) =>
    safe(() => AsyncStorage.setItem(KEYS.rememberedId, id), undefined),

  clearRememberedId: () =>
    safe(() => AsyncStorage.removeItem(KEYS.rememberedId), undefined),
};