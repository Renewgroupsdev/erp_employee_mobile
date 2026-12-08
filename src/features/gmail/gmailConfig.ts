/**
 * Google OAuth configuration for the Gmail inbox.
 *
 * WEB_CLIENT_ID: the "Web application" OAuth client ID from Google Cloud Console
 * (APIs & Services -> Credentials). It is a public identifier, not a secret.
 * Never put a client SECRET in the app. The Android client (package com.employee +
 * SHA-1) must also exist in the same project, but its ID is not used in code.
 * Leave empty until configured: the inbox shows a setup message instead of crashing.
 */
export const GOOGLE_WEB_CLIENT_ID = '952162833305-8i9ug1jigap6g8ddu4jku220c1fo98mo.apps.googleusercontent.com';

/**
 * gmail.readonly = read inbox. gmail.modify is also requested because Google rejects
 * the star/unstar call (messages.modify) with gmail.readonly alone.
 */
export const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.modify',
];

export const GMAIL_PAGE_SIZE = 20;
