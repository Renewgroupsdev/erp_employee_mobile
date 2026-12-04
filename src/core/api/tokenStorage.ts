/**
 * Keeps the auth token in memory (fast, no async).
 * To keep the user logged in after app restart, also save it with
 * react-native-keychain (secure) or AsyncStorage, and call
 * TokenStorage.set(savedToken) when the app starts.
 */
let accessToken: string | null = null;
let refreshToken: string | null = null;
/** Role id from login (data.role_id). Cleared only on logout, never on 401. */
let roleId: number | string | null = null;

export const TokenStorage = {
  /** Used by apiClient as "Authorization: Bearer <token>" */
  get: () => accessToken,
  set: (token: string | null) => {
    accessToken = token;
  },
  getRefresh: () => refreshToken,
  setRefresh: (token: string | null) => {
    refreshToken = token;
  },
  /** Used by apiClient as "X-Role-Id: <role_id>" on every API call */
  getRoleId: () => roleId,
  setRoleId: (id: number | string | null) => {
    roleId = id;
  },
  /** Only called by logout */
  clearRoleId: () => {
    roleId = null;
  },
  /** Clears tokens only. Role id stays until logout (see clearRoleId). */
  clear: () => {
    accessToken = null;
    refreshToken = null;
  },
};
