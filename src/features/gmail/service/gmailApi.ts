import axios, { AxiosError, AxiosRequestConfig } from 'axios';

import { GMAIL_PAGE_SIZE } from '../gmailConfig';
import {
  GmailDraft,
  GmailDraftContent,
  GmailDraftListResponse,
  GmailDraftResponse,
  GmailFile,
  GmailFolder,
  GmailListResponse,
  GmailMessage,
  GmailMessageDetail,
  GmailMessageResponse,
  GmailPart,
  GmailPage,
} from '../model/gmail.types';
import { buildMail } from './gmailMime';
import { GmailAuthError, GoogleAuth } from './googleAuth';

/** Plain axios instance: the app's apiClient would log the user out on a Google 401. */
const http = axios.create({
  baseURL: 'https://gmail.googleapis.com/gmail/v1/users/me',
  timeout: 20000,
});

/** Parallel message fetches per round */
const FETCH_BATCH = 5;

export class GmailApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'GmailApiError';
  }
}

/** Waits before trying again when Gmail says "too many requests" (it did not run the request) */
const BUSY_WAITS_MS = [1500, 4000];

const isBusy = (e: unknown) => {
  const r = axios.isAxiosError(e) ? e.response : undefined;
  return r?.status === 429 || (r?.status === 403 && /rateLimitExceeded|quota/i.test(JSON.stringify(r.data ?? '')));
};

/** Authorized call. Automatic retry: once with a fresh token on 401, and a little later when Gmail is busy. */
const call = async <T>(config: AxiosRequestConfig): Promise<T> => {
  const run = async (forceRefresh: boolean) => {
    const token = await GoogleAuth.getAccessToken(forceRefresh);
    for (let attempt = 0; ; attempt++) {
      try {
        return await http.request<T>({
          ...config,
          headers: { ...config.headers, Authorization: `Bearer ${token}` },
        });
      } catch (e) {
        if (!isBusy(e) || attempt >= BUSY_WAITS_MS.length) {
          throw e;
        }
        await new Promise<void>(resolve => setTimeout(resolve, BUSY_WAITS_MS[attempt]));
      }
    }
  };
  try {
    try {
      return (await run(false)).data;
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 401) {
        return (await run(true)).data;
      }
      throw e;
    }
  } catch (e) {
    if (e instanceof GmailAuthError) {
      throw e;
    }
    if (axios.isAxiosError(e)) {
      const err = e as AxiosError<{ error?: { message?: string } }>;
      const status = err.response?.status;
      if (__DEV__) {
        console.warn('[gmail] api error', status, JSON.stringify(err.response?.data));
      }
      if (status === 401) {
        throw new GmailAuthError('reauth', 'Google session expired. Please reconnect your account.');
      }
      if (isBusy(e)) {
        throw new GmailApiError('Gmail is busy (too many requests). Wait a minute, then refresh.', 429);
      }
      if (status === 403 && /insufficient|scope/i.test(JSON.stringify(err.response?.data ?? ''))) {
        throw new GmailAuthError('reauth', 'Gmail permission was not granted. Please reconnect your account.');
      }
      if (!err.response) {
        throw new GmailApiError('No internet connection. Check your network and retry.');
      }
      throw new GmailApiError(err.response.data?.error?.message ?? `Gmail error (${status})`, status);
    }
    throw new GmailApiError('Something went wrong while loading email.');
  }
};

/** "Jane Doe <jane@x.com>" | "<jane@x.com>" | "jane@x.com" */
export const parseSender = (from: string): { name: string; email: string } => {
  const m = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  if (m) {
    const email = m[2].trim();
    return { name: m[1].trim() || email.split('@')[0], email };
  }
  const email = from.trim();
  return { name: email.split('@')[0] || 'Unknown', email };
};

const toMessage = (r: GmailMessageResponse): GmailMessage => {
  const header = (name: string) =>
    r.payload?.headers?.find(h => h.name.toLowerCase() === name)?.value ?? '';
  const labels = r.labelIds ?? [];
  const sender = parseSender(header('from'));
  const dateHeader = Date.parse(header('date'));
  return {
    id: r.id,
    threadId: r.threadId,
    fromName: sender.name,
    fromEmail: sender.email,
    to: header('to'),
    subject: header('subject').trim() || '(no subject)',
    snippet: decodeEntities(r.snippet ?? ''),
    dateMs: Number(r.internalDate) || (Number.isNaN(dateHeader) ? 0 : dateHeader),
    labelIds: labels,
    unread: labels.includes('UNREAD'),
    starred: labels.includes('STARRED'),
    hasAttachment: /multipart\/mixed/i.test(header('content-type')),
  };
};

/** Gmail snippets arrive HTML-escaped */
const decodeEntities = (s: string) =>
  s
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/**
 * "?a=1&b=2". Built by hand: axios does not recognise React Native's URLSearchParams and sends nothing of it,
 * so Gmail answered with 100 full mails of every folder.
 */
type Query = [name: string, value: string][];
const query = (params: Query) => `?${params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;

const METADATA_QUERY = query([
  ['format', 'metadata'],
  ...['From', 'To', 'Subject', 'Date', 'Content-Type'].map((h): [string, string] => ['metadataHeaders', h]),
]);

// Hermes provides atob; the RN TypeScript config has no DOM typings for it
declare const atob: (data: string) => string;

/** base64url (Gmail body data) -> UTF-8 text */
const decodeBase64Url = (data: string) => {
  let b = data.replace(/-/g, '+').replace(/_/g, '/');
  while (b.length % 4) {
    b += '=';
  }
  const bin = atob(b);
  try {
    return decodeURIComponent(
      bin
        .split('')
        .map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
  } catch {
    return bin;
  }
};

const findBody = (part: GmailPart | undefined, mime: string): string | null => {
  if (!part) {
    return null;
  }
  if (part.mimeType === mime && part.body?.data && !part.filename) {
    return decodeBase64Url(part.body.data);
  }
  for (const child of part.parts ?? []) {
    const found = findBody(child, mime);
    if (found !== null) {
      return found;
    }
  }
  return null;
};

/** Plain text of an HTML email (this app has no HTML viewer) */
const htmlToText = (html: string) =>
  decodeEntities(
    html
      .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>|<\/(p|div|tr|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/** null = the mail no longer exists (e.g. the draft was sent after the list was read) */
const getMessage = (id: string) =>
  call<GmailMessageResponse>({
    method: 'GET',
    url: `/messages/${id}${METADATA_QUERY}`,
  }).then(toMessage, e => {
    if (e instanceof GmailApiError && e.status === 404) {
      return null;
    }
    throw e;
  });

/** Every part of an email that is not only a container */
const leaves = (part: GmailPart | undefined): GmailPart[] =>
  !part ? [] : part.parts?.length ? part.parts.flatMap(leaves) : [part];

const UPLOAD_URL = 'https://gmail.googleapis.com/upload/gmail/v1/users/me';
const UPLOAD_TIMEOUT_MS = 3 * 60 * 1000;
const UPLOAD_BOUNDARY = '=_employee_upload';

/** Sends an email as text in Gmail's upload format. The normal format would make files a third bigger again. */
const upload = <T>(method: 'POST' | 'PUT', path: string, meta: object, draft: GmailDraftContent) =>
  call<T>({
    method,
    url: `${UPLOAD_URL}${path}?uploadType=multipart`,
    timeout: UPLOAD_TIMEOUT_MS,
    headers: { 'Content-Type': `multipart/related; boundary="${UPLOAD_BOUNDARY}"` },
    data: [
      `--${UPLOAD_BOUNDARY}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(meta),
      `--${UPLOAD_BOUNDARY}`,
      'Content-Type: message/rfc822',
      '',
      buildMail(draft),
      `--${UPLOAD_BOUNDARY}--`,
      '',
    ].join('\r\n'),
  });

/** Gmail query of each folder. Drafts have their own endpoint, so theirs is only the search text. */
const FOLDER_QUERY: Record<GmailFolder, string> = {
  primary: 'in:inbox category:primary',
  starred: 'is:starred',
  drafts: '',
  trash: 'in:trash',
};

/** Gmail can still list a mail for a moment after it was moved: its own labels are always right */
const belongsTo = (folder: GmailFolder, m: GmailMessage) =>
  folder === 'drafts' ? m.labelIds.includes('DRAFT') : m.labelIds.includes('TRASH') === (folder === 'trash');

export const GmailApi = {
  /**
   * One page of a folder: list the ids, then fetch each message's metadata.
   * search = Gmail query syntax, inside the folder.
   *
   * Gmail allows 6000 units per minute and user. A list costs 5, one message 20: a page of new rows is 405.
   * So `known` rows are not fetched again; two more lists tell which of them are unread / starred now.
   */
  async list(opts: {
    folder: GmailFolder;
    pageToken?: string | null;
    search?: string;
    /** Rows we already have: reused as they are, so only NEW ids cost a request */
    known?: Map<string, GmailMessage>;
    /** true = nobody waits for this page any more (other folder opened): stops fetching rows */
    isStale?: () => boolean;
  }): Promise<GmailPage> {
    const { folder } = opts;
    const params: Query = [
      ['q', `${FOLDER_QUERY[folder]} ${opts.search?.trim() ?? ''}`.trim()],
      ['maxResults', String(GMAIL_PAGE_SIZE)],
    ];
    if (folder === 'trash') {
      params.push(['includeSpamTrash', 'true']);
    }
    if (opts.pageToken) {
      params.push(['pageToken', opts.pageToken]);
    }

    let ids: { id: string; draftId?: string }[];
    let list: GmailListResponse | GmailDraftListResponse;
    if (folder === 'drafts') {
      const res = await call<GmailDraftListResponse>({ method: 'GET', url: `/drafts${query(params)}` });
      ids = (res.drafts ?? []).map(d => ({ id: d.message.id, draftId: d.id }));
      list = res;
    } else {
      const res = await call<GmailListResponse>({ method: 'GET', url: `/messages${query(params)}` });
      ids = res.messages ?? [];
      list = res;
    }
    const missing = ids.filter(m => !opts.known?.has(m.id));
    // few at a time: a burst of 20 requests hits Gmail's per-minute limit
    const fetched = new Map<string, GmailMessage>();
    for (let i = 0; i < missing.length && !opts.isStale?.(); i += FETCH_BATCH) {
      const batch = await Promise.all(missing.slice(i, i + FETCH_BATCH).map(m => getMessage(m.id)));
      batch.forEach(msg => msg && fetched.set(msg.id, msg));
    }
    // First page only: its rows are the newest, so the unread / starred ones are on the first page of these lists too
    const sync = folder !== 'drafts' && !opts.pageToken && missing.length < ids.length && !opts.isStale?.();
    const idsWith = async (label: string) => {
      const res = await call<GmailListResponse>({ method: 'GET', url: `/messages${query([...params, ['labelIds', label]])}` });
      return new Set((res.messages ?? []).map(m => m.id));
    };
    const [unread, starred] = sync ? await Promise.all([idsWith('UNREAD'), idsWith('STARRED')]) : [];
    const upToDate = (m: GmailMessage | undefined): GmailMessage | undefined => {
      if (!m || !unread || !starred || (m.unread === unread.has(m.id) && m.starred === starred.has(m.id))) {
        return m;
      }
      const now = { unread: unread.has(m.id), starred: starred.has(m.id) };
      const labels = m.labelIds.filter(l => l !== 'UNREAD' && l !== 'STARRED');
      return {
        ...m,
        ...now,
        labelIds: [...labels, ...(now.unread ? ['UNREAD'] : []), ...(now.starred ? ['STARRED'] : [])],
      };
    };

    const messages = ids.flatMap(({ id, draftId }) => {
      const m = fetched.get(id) ?? upToDate(opts.known?.get(id));
      return m && belongsTo(folder, m) ? [draftId ? { ...m, draftId } : m] : [];
    });
    return {
      messages,
      nextPageToken: list.nextPageToken ?? null,
      resultSizeEstimate: list.resultSizeEstimate ?? messages.length,
    };
  },

  /** Full message for the detail screen: plain-text part, else the HTML part turned into text */
  async getDetail(id: string): Promise<GmailMessageDetail> {
    const r = await call<GmailMessageResponse>({
      method: 'GET',
      url: `/messages/${id}`,
      params: { format: 'full' },
    });
    const plain = findBody(r.payload, 'text/plain');
    const html = plain === null ? findBody(r.payload, 'text/html') : null;
    const cc = r.payload?.headers?.find(h => h.name.toLowerCase() === 'cc')?.value ?? '';
    return {
      ...toMessage(r),
      cc,
      body: (plain ?? (html ? htmlToText(html) : decodeEntities(r.snippet ?? ''))).trim(),
    };
  },

  /** Opening a mail marks it read (removes UNREAD) */
  async markRead(id: string): Promise<void> {
    await call({
      method: 'POST',
      url: `/messages/${id}/modify`,
      data: { removeLabelIds: ['UNREAD'] },
    });
  },

  /** Star / unstar through messages.modify (addLabelIds / removeLabelIds) */
  async setStarred(id: string, starred: boolean): Promise<void> {
    await call({
      method: 'POST',
      url: `/messages/${id}/modify`,
      data: starred ? { addLabelIds: ['STARRED'] } : { removeLabelIds: ['STARRED'] },
    });
  },

  /** Moves a mail to Trash (Gmail deletes it forever after 30 days) */
  async trash(id: string): Promise<void> {
    await call({ method: 'POST', url: `/messages/${id}/trash` });
  },

  /** Takes a mail out of Trash. A received mail goes to the inbox; a sent one only back to Sent. */
  async restore(id: string): Promise<void> {
    const r = await call<GmailMessageResponse>({ method: 'POST', url: `/messages/${id}/untrash` });
    const labels = r.labelIds ?? [];
    if (!['INBOX', 'SENT', 'DRAFT'].some(l => labels.includes(l))) {
      await call({ method: 'POST', url: `/messages/${id}/modify`, data: { addLabelIds: ['INBOX'] } });
    }
  },

  async getDraft(draftId: string): Promise<GmailDraft> {
    const { message: r } = await call<GmailDraftResponse>({
      method: 'GET',
      url: `/drafts/${draftId}`,
      params: { format: 'full' },
    });
    const header = (name: string) => r.payload?.headers?.find(h => h.name.toLowerCase() === name)?.value ?? '';
    const plain = findBody(r.payload, 'text/plain');
    const html = findBody(r.payload, 'text/html') ?? '';
    const parts = leaves(r.payload);
    const files = parts.flatMap(({ filename, mimeType, body }, i): GmailFile[] =>
      filename && body?.attachmentId
        ? [
            {
              key: `saved-${i}`,
              name: filename,
              mime: mimeType ?? '',
              size: body.size ?? 0,
              remote: { messageId: r.id, attachmentId: body.attachmentId },
            },
          ]
        : [],
    );
    // Anything that is neither text nor a file we can download again would be lost by saving
    const unknown = parts.filter(p => p.filename || !/^text\/(plain|html)$/.test(p.mimeType ?? '')).length > files.length;
    return {
      to: header('to'),
      cc: header('cc'),
      bcc: header('bcc'),
      subject: header('subject'),
      body: (plain ?? htmlToText(html)).replace(/\r\n/g, '\n'),
      threadId: r.threadId,
      inReplyTo: header('in-reply-to'),
      references: header('references'),
      files,
      locked: unknown || /<(a|img)\s/i.test(html),
    };
  },

  /** The same files, with the content of the ones that are only at Gmail. Needed before saveDraft / send. */
  async loadFiles(files: GmailFile[]): Promise<GmailFile[]> {
    const loaded: GmailFile[] = [];
    for (const f of files) {
      if (f.data !== undefined || !f.remote) {
        loaded.push(f);
        continue;
      }
      const { data } = await call<{ data: string }>({
        method: 'GET',
        url: `/messages/${f.remote.messageId}/attachments/${f.remote.attachmentId}`,
        timeout: UPLOAD_TIMEOUT_MS,
      });
      const base64 = data.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
      loaded.push({ ...f, data: base64 + '='.repeat((4 - (base64.length % 4)) % 4) });
    }
    return loaded;
  },

  /** Creates the draft, or replaces the saved one */
  async saveDraft(draft: GmailDraftContent, draftId?: string | null): Promise<void> {
    const meta = { message: { threadId: draft.threadId } };
    await (draftId ? upload('PUT', `/drafts/${draftId}`, meta, draft) : upload('POST', '/drafts', meta, draft));
  },

  /** Deletes a draft forever: Gmail does not move drafts to Trash */
  async deleteDraft(draftId: string): Promise<void> {
    await call({ method: 'DELETE', url: `/drafts/${draftId}` });
  },

  /** Sends a new mail */
  async send(draft: GmailDraftContent): Promise<void> {
    await upload('POST', '/messages/send', { threadId: draft.threadId }, draft);
  },

  /** Sends a saved draft as it is on the server. Gmail then removes it from Drafts. */
  async sendDraft(draftId: string): Promise<void> {
    await call({ method: 'POST', url: '/drafts/send', data: { id: draftId } });
  },
};
