import { GmailDraftContent, GmailFile } from '../model/gmail.types';

/** Builds the email Gmail needs for drafts and sending. Pure functions, no network. */

// Hermes provides btoa; the RN TypeScript config has no DOM typings for it
declare const btoa: (data: string) => string;

/** Half of an emoji makes encodeURIComponent throw: it becomes "?" */
const withoutBrokenEmoji = (text: string) => Array.from(text, c => (/^[\uD800-\uDFFF]$/.test(c) ? '?' : c)).join('');

/** Text -> UTF-8 -> base64 */
const base64Utf8 = (text: string) =>
  btoa(
    encodeURIComponent(withoutBrokenEmoji(text)).replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))),
  );

/** Line breaks inside a header would add headers of their own */
const oneLine = (text: string) => text.replace(/[\r\n]+/g, ' ').trim();

/** RFC 2047: headers are ASCII only. Long text is split, because one encoded word may have 75 characters at most. */
const encodeHeader = (text: string) => {
  const clean = oneLine(text);
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  const chars = Array.from(clean);
  const words: string[] = [];
  for (let i = 0; i < chars.length; i += 10) {
    words.push(`=?UTF-8?B?${base64Utf8(chars.slice(i, i + 10).join(''))}?=`);
  }
  return words.join('\r\n ');
};

/** "a@x.com, "Doe, Jane" <jane@x.com>; b@x.com" -> one entry per person (a comma inside quotes does not split) */
export const splitAddresses = (text: string): string[] =>
  (oneLine(text).match(/(?:"(?:\\.|[^"\\])*"|[^,;"]|")+/g) ?? []).map(a => a.trim()).filter(Boolean);

const emailOf = (address: string) => address.match(/<([^<>]*)>\s*$/)?.[1].trim() ?? address;

/** The first address that is not a valid email, or null when all are fine */
export const findBadAddress = (text: string): string | null =>
  splitAddresses(text).find(a => !/^[^\s@<>"(),:;]+@[^\s@<>"(),:;]+\.[^\s@<>"(),:;.]+$/.test(emailOf(a))) ?? null;

/** "Jane <j@x.com>, b@x.com" -> "Jane, b@x.com" */
export const namesOf = (text: string) =>
  splitAddresses(text).map(a => a.match(/^"?(.+?)"?\s*<[^<>]*>$/)?.[1] ?? emailOf(a)).join(', ');

const encodeAddresses = (text: string) =>
  splitAddresses(text)
    .map(a => {
      const m = a.match(/^"?(.*?)"?\s*<([^<>]*)>$/);
      return m && !/^[\x20-\x7E]*$/.test(m[1]) ? `${encodeHeader(m[1])} <${m[2].trim()}>` : a;
    })
    .join(',\r\n ');

/** Base64 in lines of 76 characters, as email needs it */
const wrap = (base64: string) => {
  const lines: string[] = [];
  for (let i = 0; i < base64.length; i += 76) {
    lines.push(base64.slice(i, i + 76));
  }
  return lines.join('\r\n');
};

// Base64 never contains "_", so no file can contain this line
const BOUNDARY = '=_employee_app';

const filePart = (f: GmailFile) => {
  const name = oneLine(f.name).replace(/["\\]/g, '_');
  const ascii = name.replace(/[^\x20-\x7E]/g, '_');
  const utf8 = encodeURIComponent(withoutBrokenEmoji(name)).replace(/['()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  const mime = /^[\w.+-]+\/[\w.+-]+$/.test(f.mime) ? f.mime : 'application/octet-stream';
  return [
    `--${BOUNDARY}`,
    `Content-Type: ${mime}`,
    `Content-Disposition: attachment; filename="${ascii}"${ascii === name ? '' : `; filename*=UTF-8''${utf8}`}`,
    'Content-Transfer-Encoding: base64',
    '',
    wrap(f.data ?? ''),
  ];
};

/** The whole email as text (ASCII only): plain text, and the files if there are any */
export const buildMail = (d: GmailDraftContent): string => {
  const header = (name: string, value: string) => (value ? [`${name}: ${value}`] : []);
  const text = [
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(base64Utf8(d.body.replace(/\r?\n/g, '\r\n'))),
  ];
  return [
    ...header('To', encodeAddresses(d.to)),
    ...header('Cc', encodeAddresses(d.cc)),
    ...header('Bcc', encodeAddresses(d.bcc)),
    ...header('Subject', encodeHeader(d.subject)),
    ...header('In-Reply-To', oneLine(d.inReplyTo ?? '')),
    ...header('References', oneLine(d.references ?? '')),
    'MIME-Version: 1.0',
    ...(d.files.length === 0
      ? text
      : [
          `Content-Type: multipart/mixed; boundary="${BOUNDARY}"`,
          '',
          `--${BOUNDARY}`,
          ...text,
          ...d.files.flatMap(filePart),
          `--${BOUNDARY}--`,
          '',
        ]),
  ].join('\r\n');
};
