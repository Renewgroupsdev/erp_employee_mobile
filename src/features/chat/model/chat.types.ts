/**
 * CHAT
 * One group chat per branch, and personal chats between a lead / manager and a member.
 * No role name is checked in the app: `ChatHome` says what the logged-in user sees.
 */

export interface ChatBranch {
  id: string;
  name: string;
  memberCount: number;
  onlineCount: number;
  /** Group messages this user has not read yet (own messages do not count) */
  unread: number;
  /** Unread personal messages from people of this branch */
  personalUnread: number;
}

/** The first call of the Chat screen */
export interface ChatHome {
  /** Id of the logged-in user, the same id as ChatMessage.senderId */
  me: string;
  /** Branches this user may open. Without chat.branch.select: the own branch only. */
  branches: ChatBranch[];
  defaultBranchId: string | null;
}

/** One row of the Members tab */
export interface ChatPerson {
  id: string;
  name: string;
  /** e.g. "Branch Lead" */
  role: string;
  online: boolean;
  /** This user may open a personal chat with them */
  canChat: boolean;
  /** Personal messages of this person that are not read yet */
  unread: number;
  lastMessage?: { text: string; createdAt: string };
  /** Set = this user pinned the person to the top of the list (ISO date-time). Others do not see it. */
  pinnedAt?: string;
}

export type TagPerson = Pick<ChatPerson, 'id' | 'name' | 'role'>;

/**
 * Which chat: the group of a branch, the personal chat with one person, or 'all' = messages to every branch.
 * A message sent to 'all' is also in the group chat of each branch, with `toAll`.
 */
export type ChatThreadRef = { kind: 'branch' | 'person' | 'all'; id: string };

/** The id of the 'all' chat, and its value in the branch list */
export const ALL_BRANCHES = 'all';

export interface ChatFile {
  kind: 'image' | 'file';
  name: string;
  mime: string;
  /** Bytes */
  size: number;
  /** URL from the server, or the file on this phone until it is sent */
  uri: string;
  width?: number;
  height?: number;
}

/** A person tagged with @name in a group message */
export interface ChatMention {
  id: string;
  name: string;
}

/** What this user may do with one message. The server decides. Copy is always possible. */
export type MessageAction = 'edit' | 'pin' | 'delete';

export interface ChatMessage {
  id: string;
  /** Made by the app for every message it sends. The server returns it, so a message is never shown twice. */
  clientId?: string;
  senderId: string;
  senderName: string;
  senderRole?: string;
  /** Can be empty when there are files */
  text: string;
  files?: ChatFile[];
  /** People tagged in the text as "@name" */
  mentions?: ChatMention[];
  /** Sent to all branches at once */
  toAll?: boolean;
  /** Not set = nothing */
  actions?: MessageAction[];
  /** With the action 'edit': possible until then (ISO date-time). The server decides how long. Not set = no limit. */
  editableUntil?: string;
  /** The text was changed after sending */
  edited?: boolean;
  /**
   * Deleted for everyone. The app does not show it. The server still sends it (without text and files),
   * so that a chat that is open on another phone removes it too.
   */
  deleted?: boolean;
  /** ISO date-time */
  createdAt: string;
  /** Only in the app, until the server has the message */
  status?: 'sending' | 'failed';
}

export interface ChatPage {
  /** Oldest first */
  items: ChatMessage[];
  /** There are older messages */
  hasMore: boolean;
  /** Newest page only: messages of others that this user had not read before this call */
  unread?: number;
  /** Newest page only: all pinned messages of the chat, last pinned first */
  pinned?: ChatMessage[];
}

/** What the screens need from the backend */
export interface ChatSource {
  home(): Promise<ChatHome>;
  /** Everyone of the branch. Needs chat.members. */
  people(branchId: string): Promise<ChatPerson[]>;
  /** Pins a person to the top of this user's own list, or takes them off */
  pinPerson(personId: string, pinned: boolean): Promise<void>;
  /** Everyone who can be tagged with @ in the group chat of this branch. For every role. */
  taggable(branchId: string): Promise<TagPerson[]>;
  /** The newest messages, or the ones older than `before` (a message id). Reading the newest marks the chat as read. */
  messages(thread: ChatThreadRef, before?: string): Promise<ChatPage>;
  send(thread: ChatThreadRef, message: { clientId: string; text: string; files: ChatFile[]; mentions: ChatMention[] }): Promise<ChatMessage>;
  /** Changes the text of a message for everyone. Its files stay. */
  edit(thread: ChatThreadRef, messageId: string, change: { text: string; mentions: ChatMention[] }): Promise<void>;
  /** Pins (or unpins) a message for everyone in the chat */
  pin(thread: ChatThreadRef, messageId: string, pinned: boolean): Promise<void>;
  /** Deletes a message for everyone in the chat. A deleted message is no longer pinned. */
  remove(thread: ChatThreadRef, messageId: string): Promise<void>;
}

export const MAX_MESSAGE_CHARS = 2000;
/** In one message */
export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
