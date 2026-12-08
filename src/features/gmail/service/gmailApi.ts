import axios, { AxiosError, AxiosRequestConfig } from 'axios';

import { GMAIL_PAGE_SIZE } from '../gmailConfig';
import {
  GmailListResponse,
  GmailMessage,
  GmailMessageDetail,
  GmailMessageResponse,
  GmailPart,
  GmailPage,
} from '../model/gmail.types';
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

/** Authorized call. One automatic retry with a fresh token on 401. */
const call = async <T>(config: AxiosRequestConfig): Promise<T> => {
  const run = async (forceRefresh: boolean) => {
    const token = await GoogleAuth.getAccessToken(forceRefresh);
    return http.request<T>({
      ...config,
      headers: { ...config.headers, Authorization: `Bearer ${token}` },
    });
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
      const raw = JSON.stringify(err.response?.data ?? '');
      if (status === 429 || (status === 403 && /rateLimitExceeded|quota/i.test(raw))) {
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

// params object can't repeat keys with the default serializer, so build explicitly
const metadataParams = new URLSearchParams();
metadataParams.append('format', 'metadata');
['From', 'To', 'Subject', 'Date', 'Content-Type'].forEach(h => metadataParams.append('metadataHeaders', h));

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

const getMessage = (id: string) =>
  call<GmailMessageResponse>({
    method: 'GET',
    url: `/messages/${id}`,
    params: metadataParams,
  }).then(toMessage);

export const GmailApi = {
  /**
   * One inbox page: list ids (q=in:inbox) then fetch each message's metadata.
   * category = Gmail category label id (CATEGORY_PERSONAL ...). search = Gmail query syntax.
   */
  async listInbox(opts: {
    pageToken?: string | null;
    categoryLabel?: string;
    search?: string;
    /** Rows we already have: reused as they are, so only NEW ids cost a request */
    known?: Map<string, GmailMessage>;
  }): Promise<GmailPage> {
    const search = opts.search?.trim();
    const params = new URLSearchParams();
    // A search with its own "in:" term is sent as typed; otherwise it stays inside the inbox
    params.append('q', search ? (/\bin:/i.test(search) ? search : `in:inbox ${search}`) : 'in:inbox');
    params.append('maxResults', String(GMAIL_PAGE_SIZE));
    if (opts.categoryLabel && !search) {
      params.append('labelIds', opts.categoryLabel);
    }
    if (opts.pageToken) {
      params.append('pageToken', opts.pageToken);
    }

    const list = await call<GmailListResponse>({ method: 'GET', url: '/messages', params });
    const ids = list.messages ?? [];
    const missing = ids.filter(m => !opts.known?.has(m.id));
    // few at a time: a burst of 20 requests hits Gmail's per-minute limit
    const fetched = new Map<string, GmailMessage>();
    for (let i = 0; i < missing.length; i += FETCH_BATCH) {
      const batch = await Promise.all(missing.slice(i, i + FETCH_BATCH).map(m => getMessage(m.id)));
      batch.forEach(msg => fetched.set(msg.id, msg));
    }
    const messages = ids.map(m => (opts.known?.get(m.id) ?? fetched.get(m.id)) as GmailMessage);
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
};
