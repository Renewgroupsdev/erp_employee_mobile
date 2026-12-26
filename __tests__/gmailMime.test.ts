import { buildMail, findBadAddress, namesOf, splitAddresses } from '../src/features/gmail/service/gmailMime';

// Node's Buffer: the RN TypeScript config has no Node typings
declare const Buffer: { from(data: string, encoding: string): { toString(encoding: string): string } };

const base = { to: 'a@x.com', cc: '', bcc: '', subject: 'Hi', body: 'Hello', files: [] };
const bodyOf = (mail: string) => Buffer.from(mail.split('\r\n\r\n')[1], 'base64').toString('utf8');
const subjectOf = (mail: string) =>
  [...mail.matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)].map(m => Buffer.from(m[1], 'base64').toString('utf8')).join('');

describe('gmail message builder', () => {
  test('plain mail', () => {
    const mail = buildMail(base);
    expect(mail).toContain('To: a@x.com\r\nSubject: Hi\r\n');
    expect(mail).not.toMatch(/Cc:|Bcc:|References:/);
    expect(bodyOf(mail)).toBe('Hello');
  });

  test('Tamil, emoji and long text survive, and lines stay short', () => {
    const subject = 'விடுமுறை கோரிக்கை 😀 please check this one today';
    const body = 'வணக்கம் 😀\n'.repeat(40);
    const mail = (buildMail({ ...base, subject, body }));
    expect(subjectOf(mail)).toBe(subject);
    expect(bodyOf(mail)).toBe(body.replace(/\n/g, '\r\n'));
    mail.split('\r\n').forEach(line => expect(line.length).toBeLessThanOrEqual(78));
  });

  test('a line break in the subject or address cannot add a header', () => {
    const mail = (buildMail({ ...base, to: 'a@x.com\r\nBcc: evil@x.com', subject: 'Hi\r\nBcc: evil@x.com' }));
    expect(mail).not.toMatch(/^Bcc:/m);
  });

  test('a broken emoji does not crash', () => {
    expect(bodyOf((buildMail({ ...base, body: 'x\uD83D' })))).toBe('x?');
  });

  test('files: content, Tamil name, no header tricks in the name', () => {
    const data = Buffer.from('x'.repeat(200), 'utf8').toString('base64');
    const file = (name: string) => ({ key: name, name, mime: 'application/pdf', size: 200, data });
    const mail = buildMail({ ...base, files: [file('bill.pdf'), file('பில்.pdf'), file('a"\r\nX-Evil: 1.pdf')] });
    const parts = mail.split('--=_employee_app');
    expect(parts).toHaveLength(6); // headers, text, 3 files, end
    expect(bodyOf(parts[1].trimStart())).toBe('Hello');
    expect(parts[2]).toContain('Content-Type: application/pdf\r\nContent-Disposition: attachment; filename="bill.pdf"\r\n');
    expect(bodyOf(parts[2].trimStart())).toBe('x'.repeat(200));
    expect(decodeURIComponent(parts[3].match(/filename\*=UTF-8''(\S+)/)?.[1] ?? '')).toBe('பில்.pdf');
    expect(mail).not.toMatch(/^X-Evil/m);
    expect(mail).toMatch(/^[\x00-\x7F]*$/);
  });

  test('a reply draft keeps its conversation headers', () => {
    const mail = (buildMail({ ...base, inReplyTo: '<1@x>', references: '<0@x> <1@x>' }));
    expect(mail).toContain('In-Reply-To: <1@x>\r\nReferences: <0@x> <1@x>\r\n');
  });
});

describe('addresses', () => {
  test('split on comma and semicolon, not inside quotes', () => {
    expect(splitAddresses('a@x.com, "Doe, Jane" <j@x.com>; b@x.com,')).toEqual(['a@x.com', '"Doe, Jane" <j@x.com>', 'b@x.com']);
    expect(splitAddresses('  ')).toEqual([]);
  });

  test('names for the draft row', () => {
    expect(namesOf('"Raja S" <r@x.com>, b@x.com, <c@x.com>')).toBe('Raja S, b@x.com, c@x.com');
    expect(namesOf('')).toBe('');
  });

  test('first bad address is found', () => {
    expect(findBadAddress('a@x.com, "Doe, Jane" <j@x.co.in>')).toBeNull();
    expect(findBadAddress('a@x.com, hello')).toBe('hello');
    expect(findBadAddress('a@x.com b@x.com')).toBe('a@x.com b@x.com');
    expect(findBadAddress('')).toBeNull();
  });
});
