/**
 * Keeps the auth token in memory (fast, no async).
 * To keep the user logged in after app restart, also save it with
 * react-native-keychain (secure) or AsyncStorage, and call
 * TokenStorage.set(savedToken) when the app starts.
 */
let accessToken: string | null = null;
let refreshToken: string | null = null;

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
  clear: () => {
    accessToken = null;
    refreshToken = null;
  },
};
