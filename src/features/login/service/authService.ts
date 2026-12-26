import { clearAccess, normalizeAccess, setAccess } from '../../../core/access/accessStore';
import { Api, ENDPOINTS, TokenStorage } from '../../../core/api';
import { clearSources } from '../../dashboard/model/sourceStore';
import { PushService } from '../../../core/push/pushService';
import { DeviceSecurity } from '../../../core/security/deviceSecurity';
import { SessionStorage } from '../../../core/storage/sessionStorage';
import { NavConfigService } from '../../../navigation/dynamic/navConfigStore';
import { AttendanceService } from '../../attendance/service/attendanceService';
import { AttendanceStore } from '../../attendance/service/attendanceStore';
import { AuthUser, LoginForm, LoginRequest, LoginResponse, LoginSession } from '../model/auth.types';
import { setSessionUser } from '../model/sessionUser';

const isFalse = (value: unknown) =>
  value === false || value === 0 || value === 'false' || value === '0';

/** Login must work without push: gives up after this time (no Google services, slow network) */
const PUSH_TOKEN_WAIT_MS = 5000;

const pushToken = (): Promise<string | null> =>
  new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), PUSH_TOKEN_WAIT_MS);
    PushService.getDeviceToken()
      .catch(() => null)
      .then(token => {
        clearTimeout(timer);
        resolve(token);
      });
  });

export const AuthService = {
  /** signal first, so it works directly with useApi() */
  login: async (signal: AbortSignal | undefined, form: LoginForm) => {
    const body: LoginRequest = {
      ...form,
      device_id: DeviceSecurity.getDeviceId(),
      fcm_token: await pushToken(),
    };
    return Api.post<LoginResponse, LoginRequest>(ENDPOINTS.LOGIN, body, { signal });
  },

  /**
   * Reads token, role and navConfig from your login response.
   * If your API uses different field names, change them ONLY here.
   */
  parseLoginResponse(response: LoginResponse | null | undefined): LoginSession {
    if (!response) {
      return { ok: false, message: 'Something went wrong. Try again.' };
    }

    if (isFalse(response.success)) {
      return {
        ok: false,
        message: response.message || 'Login failed. Check your details and try again.',
      };
    }

    const data = response.data;

    return {
      ok: true,
      message: response.message,
      token: response.token ?? response.access_token ?? data?.token ?? data?.access_token,
      refreshToken: response.refresh_token ?? data?.refresh_token,
      user: response.user ?? data?.user,
      role:
        response.role ??
        data?.role ??
        (response.user ?? data?.user)?.role_name ??
        (response.user ?? data?.user)?.role,
      roleId: response.role_id ?? data?.role_id,
      roleKey: response.role_key ?? data?.role_key,
      roles: response.roles ?? data?.roles,
      navConfig: response.navConfig ?? data?.navConfig,
      // permissions + menu + dashboard widgets + quick actions (top level or inside data)
      access: normalizeAccess(data ?? response) ?? normalizeAccess(response),
    };
  },

  /** Saves the session after a successful login. The token is then sent as a Bearer token on every API call. */
  async startSession(
    token: string | undefined,
    identifier: string,
    remember: boolean,
    refreshToken?: string,
    user?: AuthUser,
    roleId?: number | string,
    access?: LoginSession['access'],
  ) {
    TokenStorage.set(token ?? null);
    TokenStorage.setRefresh(refreshToken ?? null);
    // Role id: kept in memory + storage, removed only on logout
    TokenStorage.setRoleId(roleId ?? null);
    await (roleId !== undefined && roleId !== null
      ? SessionStorage.saveRoleId(roleId)
      : SessionStorage.clearRoleId());
    clearSources(); // ...or their dashboard numbers
    setSessionUser(user ?? null);
    setAccess(access ?? null);

    if (remember) {
      // Stay logged in after app restart (needs a token) + prefill the ID next time
      await Promise.all([
        token ? SessionStorage.saveToken(token) : SessionStorage.clearSession(),
        token && refreshToken ? SessionStorage.saveRefreshToken(refreshToken) : undefined,
        token && user ? SessionStorage.saveUser(user) : undefined,
        token && access ? SessionStorage.saveAccess(access) : SessionStorage.clearAccess(),
        SessionStorage.saveRememberedId(identifier),
      ]);
    } else {
      // Token only in memory: closing the app logs the user out
      await Promise.all([
        SessionStorage.clearSession(),
        SessionStorage.clearRememberedId(),
      ]);
    }
  },

  /**
   * Called by Splash after restoreSession: refreshes user, permissions, menu, widgets and tabs
   * from the server so a role change shows without a new login.
   * Fails quietly (offline / endpoint missing): the saved copy stays. Returns the fresh access or null.
   */
  async bootstrap(): Promise<LoginSession['access']> {
    try {
      const res = await Api.get<LoginResponse>(ENDPOINTS.BOOTSTRAP);
      const data = res?.data ?? res;
      const access = normalizeAccess(data) ?? normalizeAccess(res);
      const user = (data as { user?: AuthUser } | null)?.user ?? res?.user;
      if (user) {
        setSessionUser(user);
        await SessionStorage.saveUser(user);
      }
      if (access) {
        setAccess(access);
        await SessionStorage.saveAccess(access);
      }
      return access;
    } catch {
      return null;
    }
  },

  /** Called by Splash. Returns true if a saved session exists. */
  async restoreSession(): Promise<boolean> {
    const [token, refreshToken, user, roleId, access] = await Promise.all([
      SessionStorage.getToken(),
      SessionStorage.getRefreshToken(),
      SessionStorage.getUser<AuthUser>(),
      SessionStorage.getRoleId(),
      SessionStorage.getAccess<LoginSession['access']>(),
    ]);
    // Role id survives 401 / app restart; only logout removes it
    if (roleId) {
      TokenStorage.setRoleId(roleId);
    }
    if (token) {
      TokenStorage.set(token);
      TokenStorage.setRefresh(refreshToken);
      setSessionUser(user);
      setAccess(access ?? null);
    }
    return Boolean(token);
  },

  /**
   * Checks out first (when attendance is open), then logs out.
   * mustCheckOut: throws and stays logged in when the check-out fails. Otherwise (auto logout) a failure never blocks logout.
   */
  async logout({ mustCheckOut = false }: { mustCheckOut?: boolean } = {}) {
    // Must finish before auth/logout: after that the token is no longer valid
    try {
      await AttendanceService.checkOutForLogout();
    } catch (e) {
      // 401 = the session is already over, so staying logged in would not help
      if (mustCheckOut && (e as { type?: string })?.type !== 'unauthorized') {
        throw e;
      }
    }

    // Tell the server (ignore failure, user is logging out anyway)
    await Api.post(ENDPOINTS.LOGOUT).catch(() => undefined);
    TokenStorage.clear();
    TokenStorage.clearRoleId(); // role id is cleared ONLY here
    clearSources(); // dashboard numbers of this user
    await AttendanceStore.reset(); // attendance of this user
    setSessionUser(null);
    clearAccess();
    // Remembered ID is kept so the field stays prefilled
    await Promise.all([
      SessionStorage.clearSession(),
      SessionStorage.clearRoleId(),
      NavConfigService.reset(),
    ]);
  },
};
