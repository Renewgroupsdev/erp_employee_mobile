import type { AccessData } from '../../../core/access/accessStore';
import type { AppNavConfig } from '../../../navigation/dynamic/navConfig.types';

/** Body sent to ENDPOINTS.LOGIN */
export interface LoginRequest {
  emp_code: string;
  password: string;
  device_name: string;
  device_type : string;
  latitude: number;
  longitude: number;
  server: string;
  /** Id of this phone. Null when it can't be read. */
  device_id: string | null;
  /** Firebase token of this phone: the address for push notifications. Null on iOS or when Firebase gives none. */
  fcm_token: string | null;
}

/** What the Login screen fills in. AuthService.login adds the device id and the push token. */
export type LoginForm = Omit<LoginRequest, 'device_id' | 'fcm_token'>;

export interface AuthBranch {
  id: number;
  type?: string;
  key?: string;
  name: string;
}

/**
 * One role in a list of roles (e.g. `roles: [{ id: 3, role_name: "Telecaller" }]`).
 * The role text is read from role_name, then name, then role.
 * A plain string ("Telecaller") is accepted too.
 * Field names are tolerant until the real response is confirmed.
 */
export interface AuthRole {
  id?: number | string;
  role_id?: number | string;
  role_name?: string;
  name?: string;
  role?: string;
}

export interface AuthUser {
  id?: number | string;
  emp_code?: string;
  name?: string;
  /** e.g. "Branch Manager" */
  role_name?: string;
  role?: string;
  /** All roles of the user, when the server sends a list */
  roles?: (AuthRole | string)[];
  branch?: AuthBranch;
  /** YYYY-MM-DD */
  join_date?: string;
}

/** The "data" object of the login response */
export interface LoginResponseData {
  token?: string;
  access_token?: string;
  refresh_token?: string;
  /** e.g. "Doctor" */
  role?: string;
  /** e.g. 8. Stored and sent as "X-Role-Id" header on every API call */
  role_id?: number | string;
  /** e.g. "Doctor" */
  role_name?: string;
  /** e.g. "staff" */
  role_key?: string;
  roles?: (AuthRole | string)[];
  user?: AuthUser;
  /** Optional: tabs + dashboard sent by the server */
  navConfig?: Partial<AppNavConfig>;
  [key: string]: unknown;
}

/**
 * Login response. Every field is optional because APIs differ:
 * AuthService.parseLoginResponse() reads whichever fields exist.
 */
export interface LoginResponse {
  success?: boolean | string | number;
  message?: string;
  token?: string;
  access_token?: string;
  refresh_token?: string;
  role?: string;
  role_id?: number | string;
  role_name?: string;
  role_key?: string;
  roles?: (AuthRole | string)[];
  user?: AuthUser;
  navConfig?: Partial<AppNavConfig>;
  data?: LoginResponseData;
}

/** What the app needs after login, read from LoginResponse */
export interface LoginSession {
  ok: boolean;
  message?: string;
  /** Sent as "Authorization: Bearer <token>" on every other API call */
  token?: string;
  refreshToken?: string;
  user?: AuthUser;
  role?: string;
  /** From data.role_id. Sent as "X-Role-Id" header on every API call */
  roleId?: number | string;
  roleKey?: string;
  roles?: (AuthRole | string)[];
  navConfig?: Partial<AppNavConfig>;
  /** Permissions + menu + dashboard widgets + quick actions sent by the server (null = none sent) */
  access?: AccessData | null;
}

export type IdentifierType = 'email' | 'mobile' | 'username';

export interface LoginFormErrors {
  identifier?: string;
  password?: string;
}
