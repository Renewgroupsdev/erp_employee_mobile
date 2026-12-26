import { AccessData } from '../../../core/access/accessStore';
import type { ChatSource } from '../model/chat.types';
import { ChatApi } from './chatApi';
import { ChatMock } from './chatMock';

/**
 * THE ONLY LINE TO CHANGE when the backend has the chat API (docs/CHAT_API.md): set it to false.
 * Then chat uses the server instead of the test data.
 */
export const CHAT_USES_MOCK: boolean = true;

export const ChatService: ChatSource = CHAT_USES_MOCK ? ChatMock : ChatApi;

const NONE: readonly string[] = [];

/** The rights in chat: only the permissions of the login. None sent = the group chat only. */
export const chatPermissions = (login: AccessData | null): readonly string[] => login?.permissions ?? NONE;

/** Test data must never reach real users: with it, chat exists only in debug builds */
export const CHAT_AVAILABLE = !CHAT_USES_MOCK || __DEV__;
