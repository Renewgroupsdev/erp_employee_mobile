/** Inbox tabs. Each maps to a real Gmail category label (see CATEGORY_LABEL). */
export type GmailCategory = 'primary' | 'social' | 'promotions';

export const CATEGORY_LABEL: Record<GmailCategory, string> = {
  primary: 'CATEGORY_PERSONAL',
  social: 'CATEGORY_SOCIAL',
  promotions: 'CATEGORY_PROMOTIONS',
};

export const CATEGORY_TITLE: Record<GmailCategory, string> = {
  primary: 'Primary',
  social: 'Social',
  promotions: 'Promotions',
};

/** A connected Google account. Profile info only: tokens are never stored by the app. */
export interface GmailAccount {
  email: string;
  name: string | null;
  photo: string | null;
}

/** One inbox row, built from users.messages.get (format=metadata) */
export interface GmailMessage {
  id: string;
  threadId: string;
  fromName: string;
  fromEmail: string;
  to: string;
  subject: string;
  snippet: string;
  /** Gmail internalDate (epoch ms) */
  dateMs: number;
  labelIds: string[];
  unread: boolean;
  starred: boolean;
  /** multipart/mixed Content-Type = has attachments. Gmail metadata has no exact flag. */
  hasAttachment: boolean;
}

/** One page of the inbox */
export interface GmailPage {
  messages: GmailMessage[];
  nextPageToken: string | null;
  /** Gmail's estimate for the query (not exact) */
  resultSizeEstimate: number;
}

/** Raw Gmail REST shapes (only the fields we read) */
export interface GmailListResponse {
  messages?: { id: string; threadId: string }[];
  nextPageToken?: string;
  resultSizeEstimate?: number;
}

export interface GmailMessageResponse {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  payload?: GmailPart & { headers?: { name: string; value: string }[] };
}

export interface GmailPart {
  mimeType?: string;
  filename?: string;
  body?: { data?: string };
  parts?: GmailPart[];
}

/** Opened email: the row plus its text body */
export interface GmailMessageDetail extends GmailMessage {
  cc: string;
  body: string;
}
