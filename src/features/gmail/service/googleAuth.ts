import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GoogleSignin,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';

import { GMAIL_SCOPES, GOOGLE_WEB_CLIENT_ID } from '../gmailConfig';
import { GmailAccount } from '../model/gmail.types';

/**
 * Google OAuth for Gmail (native Google Sign-In, no passwords handled by the app).
 * Access tokens live inside the Google Sign-In SDK (Android Account Manager / iOS Keychain)
 * and are fetched on demand with getTokens(): the SDK refreshes expired ones.
 * Only profile info (email, name, photo) of connected accounts is kept in AsyncStorage.
 */
const KEYS = { accounts: 'gmail.accounts', active: 'gmail.activeAccount' };

export type GmailAuthErrorCode = 'not_configured' | 'cancelled' | 'reauth' | 'failed';

export class GmailAuthError extends Error {
  constructor(public code: GmailAuthErrorCode, message: string) {
    super(message);
    this.name = 'GmailAuthError';
  }
}

export const isAuthConfigured = () => GOOGLE_WEB_CLIENT_ID.length > 0;

let configuredFor: string | undefined | null = null; // null = not configured yet

const configure = (accountName?: string) => {
  if (!isAuthConfigured()) {
    throw new GmailAuthError(
      'not_configured',
      'Google sign-in is not configured. Set GOOGLE_WEB_CLIENT_ID in src/features/gmail/gmailConfig.ts.',
    );
  }
  if (configuredFor === accountName) {
    return;
  }
  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    scopes: GMAIL_SCOPES,
    accountName,
  });
  configuredFor = accountName;
};

const toAccount = (u: { user: { email: string; name: string | null; photo: string | null } }): GmailAccount => ({
  email: u.user.email,
  name: u.user.name,
  photo: u.user.photo,
});

const readJson = async <T>(key: string, fallback: T): Promise<T> => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const listAccounts = () => readJson<GmailAccount[]>(KEYS.accounts, []);

const saveAccount = async (a: GmailAccount) => {
  const rest = (await listAccounts()).filter(x => x.email !== a.email);
  await AsyncStorage.setItem(KEYS.accounts, JSON.stringify([...rest, a]));
  await AsyncStorage.setItem(KEYS.active, a.email);
};

const interactiveSignIn = async (): Promise<GmailAccount> => {
  cached = null;
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await GoogleSignin.signIn();
    if (res.type !== 'success') {
      throw new GmailAuthError('cancelled', 'Sign-in cancelled');
    }
    const account = toAccount(res.data);
    await saveAccount(account);
    return account;
  } catch (e) {
    if (e instanceof GmailAuthError) {
      throw e;
    }
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) {
      throw new GmailAuthError('cancelled', 'Sign-in cancelled');
    }
    const code = isErrorWithCode(e) ? e.code : 'unknown';
    if (__DEV__) {
      console.warn('[gmail] sign-in failed', code, e);
    }
    throw new GmailAuthError('failed', `Google sign-in failed (${code}). Please try again.`);
  }
};

/** Access tokens last ~1 hour; keep ours for a few minutes */
const TOKEN_TTL_MS = 5 * 60 * 1000;
let cached: { token: string; at: number } | null = null;
let inflight: Promise<string> | null = null;

const fetchToken = async (forceRefresh: boolean): Promise<string> => {
  try {
    if (forceRefresh) {
      const stale = await GoogleSignin.getTokens().catch(() => null);
      if (stale?.accessToken) {
        await GoogleSignin.clearCachedAccessToken(stale.accessToken);
      }
    }
    const { accessToken } = await GoogleSignin.getTokens();
    if (!accessToken) {
      throw new Error('empty token');
    }
    cached = { token: accessToken, at: Date.now() };
    return accessToken;
  } catch (e) {
    if (__DEV__) {
      console.warn('[gmail] getTokens failed', e);
    }
    throw new GmailAuthError('reauth', 'Google session expired. Please reconnect your account.');
  }
};

export const GoogleAuth = {
  isConfigured: isAuthConfigured,
  listAccounts,

  /** App start: re-use the previous sign-in without any popup. null = must sign in. */
  async restore(): Promise<GmailAccount | null> {
    const accounts = await listAccounts();
    const activeEmail = await AsyncStorage.getItem(KEYS.active);
    const wanted = accounts.find(a => a.email === activeEmail) ?? accounts[0];
    if (!wanted) {
      return null;
    }
    configure(wanted.email);
    try {
      const res = await GoogleSignin.signInSilently();
      if (res.type !== 'success' || res.data.user.email !== wanted.email) {
        if (__DEV__) {
          console.warn('[gmail] silent sign-in:', res.type);
        }
        return null;
      }
      const account = toAccount(res.data);
      await saveAccount(account);
      return account;
    } catch (e) {
      if (__DEV__) {
        console.warn('[gmail] silent sign-in failed', e);
      }
      return null;
    }
  },

  /** Opens Google's account chooser + consent screen (read inbox permission) */
  async signIn(): Promise<GmailAccount> {
    configure(undefined);
    await GoogleSignin.signOut().catch(() => undefined); // forces the account chooser
    return interactiveSignIn();
  },

  /** Switch to another already-connected account (Google asks again only if it must) */
  async switchTo(email: string): Promise<GmailAccount> {
    configuredFor = null;
    configure(email);
    await GoogleSignin.signOut().catch(() => undefined);
    return interactiveSignIn();
  },

  /**
   * Valid access token. forceRefresh drops the cached one first (use after a 401).
   * Throws GmailAuthError('reauth') when Google no longer gives a token
   * (expired session, revoked permission).
   */
  async getAccessToken(forceRefresh = false): Promise<string> {
    configure(configuredFor ?? undefined);
    if (forceRefresh) {
      cached = null; // a 401 means the cached token is bad
    } else if (cached && Date.now() - cached.at < TOKEN_TTL_MS) {
      return cached.token;
    }
    // The native module runs ONE getTokens at a time: all callers share one request
    if (!inflight) {
      inflight = fetchToken(forceRefresh).finally(() => {
        inflight = null;
      });
    }
    return inflight;
  },

  /** Disconnect one account from the app (also revokes this app's Google access) */
  async disconnect(email: string, isActive: boolean): Promise<void> {
    cached = null;
    if (isActive) {
      await GoogleSignin.revokeAccess().catch(() => undefined);
      await GoogleSignin.signOut().catch(() => undefined);
      configuredFor = null;
    }
    const rest = (await listAccounts()).filter(a => a.email !== email);
    await AsyncStorage.setItem(KEYS.accounts, JSON.stringify(rest));
    if (isActive) {
      await AsyncStorage.removeItem(KEYS.active);
    }
  },
};
