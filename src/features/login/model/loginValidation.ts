import { IdentifierType, LoginFormErrors } from './auth.types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Indian mobile: optional +91, then 10 digits starting 6-9
const MOBILE_REGEX = /^(\+91)?[6-9]\d{9}$/;
// Username / employee ID: letters, numbers, dot, dash, underscore
const USERNAME_REGEX = /^[A-Za-z0-9._-]{3,30}$/;
const NUMBERS_ONLY_REGEX = /^\+?[\d\s-]+$/;

export const PASSWORD_MIN_LENGTH = 6;
export const IDENTIFIER_MAX_LENGTH = 50;
export const PASSWORD_MAX_LENGTH = 64;

/** Detects what the user typed: email, mobile or username/employee ID */
export const getIdentifierType = (value: string): IdentifierType | null => {
  const text = value.trim();

  if (EMAIL_REGEX.test(text)) {
    return 'email';
  }

  if (MOBILE_REGEX.test(text.replace(/[\s-]/g, ''))) {
    return 'mobile';
  }

  if (USERNAME_REGEX.test(text) && !NUMBERS_ONLY_REGEX.test(text)) {
    return 'username';
  }

  return null;
};

export const validateIdentifier = (value: string): string | undefined => {
  const text = value.trim();

  if (!text) {
    return 'Enter your username, employee ID or mobile number.';
  }

  if (getIdentifierType(text)) {
    return undefined;
  }

  if (text.includes('@')) {
    return 'Enter a valid email address.';
  }

  if (NUMBERS_ONLY_REGEX.test(text)) {
    return 'Enter a valid 10-digit mobile number.';
  }

  if (text.length < 3) {
    return 'Must be at least 3 characters.';
  }

  return 'Use only letters, numbers, dot, dash or underscore.';
};

export const validatePassword = (value: string): string | undefined => {
  if (!value) {
    return 'Enter your password.';
  }

  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }

  return undefined;
};

export const validateLoginForm = (
  identifier: string,
  password: string,
): LoginFormErrors => ({
  identifier: validateIdentifier(identifier),
  password: validatePassword(password),
});

export const hasErrors = (errors: LoginFormErrors) =>
  Boolean(errors.identifier || errors.password);