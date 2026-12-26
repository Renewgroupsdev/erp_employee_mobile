import { ChatMention, TagPerson } from './chat.types';

/** What the user is typing after "@" at the cursor. Null = not tagging anyone. */
export const tagQuery = (text: string, cursor: number): string | null =>
  /(?:^|\s)@([^@\n]{0,40})$/.exec(text.slice(0, cursor))?.[1] ?? null;

/** People whose first, middle or last name starts with the query */
export const findPeople = (people: readonly TagPerson[], query: string): TagPerson[] => {
  const q = query.toLowerCase();
  return people.filter(p => {
    const name = p.name.toLowerCase();
    return name.startsWith(q) || name.includes(` ${q}`);
  });
};

/** Replaces the "@query" at the cursor with "@name " */
export const insertTag = (text: string, cursor: number, name: string): { text: string; at: number } => {
  const start = cursor - (tagQuery(text, cursor)?.length ?? 0);
  const rest = text.slice(cursor);
  const before = `${text.slice(0, start)}${name}`;
  return { text: `${before} ${rest.replace(/^ /, '')}`, at: before.length + 1 };
};

export interface TextPart<T> {
  text: string;
  tag?: T;
}

const isWordChar = (ch: string | undefined) => ch !== undefined && /[\p{L}\p{N}_]/u.test(ch);

/** Splits a text into plain parts and "@name" parts. Longer names win: "@Arun Kumar" is not "@Arun". */
export const splitTags = <T extends ChatMention>(text: string, people: readonly T[]): TextPart<T>[] => {
  const sorted = [...people].sort((a, b) => b.name.length - a.name.length);
  const parts: TextPart<T>[] = [];
  let plain = '';
  let i = 0;
  while (i < text.length) {
    const tag =
      text[i] === '@' && !isWordChar(text[i - 1])
        ? sorted.find(p => text.startsWith(p.name, i + 1) && !isWordChar(text[i + 1 + p.name.length]))
        : undefined;
    if (tag) {
      if (plain) {
        parts.push({ text: plain });
        plain = '';
      }
      parts.push({ text: `@${tag.name}`, tag });
      i += tag.name.length + 1;
    } else {
      plain += text[i++];
    }
  }
  if (plain) {
    parts.push({ text: plain });
  }
  return parts;
};

/** Everyone tagged in the text, each person once */
export const tagsIn = (text: string, people: readonly ChatMention[]): ChatMention[] => {
  const found = new Map<string, ChatMention>();
  splitTags(text, people).forEach(({ tag }) => tag && found.set(tag.id, { id: tag.id, name: tag.name }));
  return [...found.values()];
};
