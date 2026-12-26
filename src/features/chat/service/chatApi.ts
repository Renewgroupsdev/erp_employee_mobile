import { Api, apiDelete, apiGet, apiPatch, apiPut, camelizeKeys, ENDPOINTS, rolePath, snakeizeKeys } from '../../../core/api';
import { ChatFile, ChatMessage, ChatPerson, ChatSource, ChatThreadRef, MessageAction, TagPerson } from '../model/chat.types';

/**
 * CHAT API. Contract: docs/CHAT_API.md.
 * The server may send ids as numbers and empty fields as null: here they become text and undefined.
 */
type Raw = Record<string, unknown>;

const PAGE_SIZE = 20;
/** Photos and files need longer than a normal call */
const UPLOAD_TIMEOUT = 120000;
const ACTIONS: readonly MessageAction[] = ['edit', 'pin', 'delete'];

const text = (v: unknown) => (v === null || v === undefined ? '' : String(v));
const optional = (v: unknown) => text(v) || undefined;
const count = (v: unknown) => Number(v) || 0;
const list = (v: unknown) => (Array.isArray(v) ? (v as Raw[]) : []);

const toPerson = (r: Raw): TagPerson => ({ id: text(r.id), name: text(r.name), role: text(r.role) });

const toMember = (r: Raw): ChatPerson => {
  const last = r.lastMessage as Raw | null | undefined;
  return {
    ...toPerson(r),
    online: r.online === true,
    canChat: r.canChat === true,
    unread: count(r.unread),
    lastMessage: last ? { text: text(last.text), createdAt: text(last.createdAt) } : undefined,
    pinnedAt: optional(r.pinnedAt),
  };
};

const toFile = (r: Raw): ChatFile => ({
  kind: r.kind === 'image' ? 'image' : 'file',
  name: text(r.name),
  mime: text(r.mime),
  size: count(r.size),
  uri: text(r.url),
  width: count(r.width) || undefined,
  height: count(r.height) || undefined,
});

const toMessage = (r: Raw): ChatMessage => ({
  id: text(r.id),
  clientId: optional(r.clientId),
  senderId: text(r.senderId),
  senderName: text(r.senderName),
  senderRole: optional(r.senderRole),
  text: text(r.text),
  files: list(r.files).map(toFile),
  mentions: list(r.mentions).map(m => ({ id: text(m.id), name: text(m.name) })),
  toAll: r.toAll === true || undefined,
  actions: ACTIONS.filter(a => Array.isArray(r.actions) && r.actions.includes(a)),
  editableUntil: optional(r.editableUntil),
  edited: r.edited === true || undefined,
  deleted: r.deleted === true || undefined,
  createdAt: text(r.createdAt),
});

const path = (t: ChatThreadRef) => [t.kind, t.id] as const;

export const ChatApi: ChatSource = {
  async home() {
    const r = await apiGet<Raw>(ENDPOINTS.CHAT_HOME);
    return {
      me: text(r.me),
      defaultBranchId: optional(r.defaultBranchId) ?? null,
      branches: list(r.branches).map(b => ({
        id: text(b.id),
        name: text(b.name),
        memberCount: count(b.memberCount),
        onlineCount: count(b.onlineCount),
        unread: count(b.unread),
        personalUnread: count(b.personalUnread),
      })),
    };
  },

  people: async branchId => list((await apiGet<Raw>(ENDPOINTS.chatMembers(branchId))).items).map(toMember),

  taggable: async branchId => list((await apiGet<Raw>(ENDPOINTS.chatTaggable(branchId))).items).map(toPerson),

  async pinPerson(personId, pinned) {
    await apiPut(ENDPOINTS.chatMemberPin(personId), { pinned });
  },

  async messages(thread, before) {
    const r = await apiGet<Raw>(ENDPOINTS.chatMessages(...path(thread)), { params: { before, limit: PAGE_SIZE } });
    return {
      items: list(r.items).map(toMessage),
      hasMore: r.hasMore === true,
      unread: before ? undefined : count(r.unread),
      pinned: before ? undefined : list(r.pinned).map(toMessage),
    };
  },

  async send(thread, { clientId, text: body, files, mentions }) {
    const url = rolePath(ENDPOINTS.chatMessages(...path(thread)));
    let res: { data: unknown };
    if (files.length) {
      const form = new FormData();
      form.append('client_id', clientId);
      form.append('text', body);
      form.append('mentions', JSON.stringify(mentions));
      files.forEach(f => form.append('files[]', { uri: f.uri, name: f.name, type: f.mime }));
      res = await Api.upload(url, form, undefined, { timeout: UPLOAD_TIMEOUT });
    } else {
      res = await Api.post(url, snakeizeKeys({ clientId, text: body, mentions }));
    }
    return toMessage(camelizeKeys<{ item: Raw }>(res.data).item);
  },

  async edit(thread, messageId, change) {
    await apiPatch(ENDPOINTS.chatMessage(...path(thread), messageId), change);
  },

  async pin(thread, messageId, pinned) {
    await apiPut(ENDPOINTS.chatMessagePin(...path(thread), messageId), { pinned });
  },

  async remove(thread, messageId) {
    await apiDelete(ENDPOINTS.chatMessage(...path(thread), messageId));
  },
};
