/** The folders of the Gmail screen */
export type GmailFolder = 'primary' | 'starred' | 'drafts' | 'trash';

export const FOLDERS: GmailFolder[] = ['primary', 'starred', 'drafts', 'trash'];

export const FOLDER_TITLE: Record<GmailFolder, string> = {
  primary: 'Primary',
  starred: 'Starred',
  drafts: 'Drafts',
  trash: 'Trash',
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
  /** Set on rows of the Drafts folder only: the id Gmail needs to change or send the draft */
  draftId?: string;
}

/** A file attached to an email that is being written */
export interface GmailFile {
  key: string;
  name: string;
  mime: string;
  size: number;
  /** base64. Missing for a file of a saved draft until it is needed (GmailApi.loadFiles). */
  data?: string;
  /** Where Gmail keeps the file of a saved draft */
  remote?: { messageId: string; attachmentId: string };
}

/** What the compose screen edits */
export interface GmailDraftContent {
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  body: string;
  files: GmailFile[];
  /** Draft of a reply (started in Gmail): kept, so the reply stays in its conversation */
  threadId?: string;
  inReplyTo?: string;
  references?: string;
}

/** A saved draft, opened */
export interface GmailDraft extends GmailDraftContent {
  /**
   * Has links (a Drive file is a link) or pictures in the text. The app saves plain text and would lose them,
   * so such a draft is never edited here, only sent as it is.
   */
  locked: boolean;
}

/** One page of a folder */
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

export interface GmailDraftListResponse {
  drafts?: { id: string; message: { id: string; threadId: string } }[];
  nextPageToken?: string;
  resultSizeEstimate?: number;
}

export interface GmailDraftResponse {
  id: string;
  message: GmailMessageResponse;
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
  body?: { data?: string; attachmentId?: string; size?: number };
  parts?: GmailPart[];
}

/** Opened email: the row plus its text body */
export interface GmailMessageDetail extends GmailMessage {
  cc: string;
  body: string;
}
