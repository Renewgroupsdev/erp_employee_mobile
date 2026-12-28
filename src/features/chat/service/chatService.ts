import { AccessData } from '../../../core/access/accessStore';

/** Chat always uses the server. Contract: docs/CHAT_API.md */
export { ChatApi as ChatService } from './chatApi';

const NONE: readonly string[] = [];

/** The rights in chat: only the permissions of the login. None sent = the group chat only. */
export const chatPermissions = (login: AccessData | null): readonly string[] => login?.permissions ?? NONE;
