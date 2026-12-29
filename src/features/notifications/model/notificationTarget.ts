import { AccessData, accessAllows, hasServerPermissions, permissionGranted } from '../../../core/access/accessStore';
import { snakeizeKeys } from '../../../core/api/caseMap';
import { Routes } from '../../../navigation/routes';
import type { ApprovalType } from '../../approvals/model/approvalsStore';
import type { ManagerNotification } from '../../dashboard/model/dashboard.types';
import type { ChatThreadRef } from '../../chat/model/chat.types';
import { chatAccessOf } from '../../chat/model/chatAccess';

/**
 * WHERE A NOTIFICATION OPENS: the only place that decides it, for push messages and for rows of the Notifications screen.
 *
 * The flag is `type`:
 *   notification -> Notifications screen (also for a missing or unknown flag)
 *   approval     -> Approvals screen, on the tab of `approval_type` (leave | bill | product)
 *                   The server also sends the event as the type ("permission_request") with `approval_type`: the same.
 *   manpower_*   -> HR Management, Recruitment tab
 *   chat         -> `chat_type` personal: the chat with `sender_id`. Otherwise: the group chat of `branch_id`.
 *                   For every role: the server sends it only to people who may read the message.
 *
 * New flag: add it to NotificationFlag, flagOf() and targetOf().
 */
export type NotificationFlag = 'notification' | 'approval' | 'recruitment' | 'chat';

export interface ChatInfo {
  thread: ChatThreadRef;
  /** Only for a personal chat */
  senderName: string;
  senderRole: string;
}

export interface NotificationInfo {
  flag: NotificationFlag;
  approvalType?: ApprovalType;
  /** Not set = the message did not say which chat */
  chat?: ChatInfo;
  /** Id of the row in GET notifications: marked as read when opened */
  notificationId?: string;
}

export type NotificationTarget =
  | { route: typeof Routes.Notifications; params?: undefined }
  | { route: typeof Routes.Approvals; params: { type?: ApprovalType } }
  | { route: typeof Routes.HRManagement; params: { tab: string } }
  | { route: typeof Routes.Chat; params: { branchId?: string } }
  | { route: typeof Routes.ChatPerson; params: { person: { id: string; name: string; role: string } } };

const APPROVAL_TYPES: readonly ApprovalType[] = ['leave', 'bill', 'product'];

/** Push messages have text only; a row of GET notifications may have numbers as ids */
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');

const flagOf = (type: string, approvalType?: ApprovalType): NotificationFlag =>
  type === 'chat' ? 'chat' : type === 'approval' || approvalType ? 'approval' : type.startsWith('manpower_') ? 'recruitment' : 'notification';

const chatOf = (data?: Record<string, unknown> | null): ChatInfo | undefined => {
  const personal = text(data?.chat_type).toLowerCase() === 'personal';
  const id = text(personal ? data?.sender_id : data?.branch_id);
  return id
    ? { thread: { kind: personal ? 'person' : 'branch', id }, senderName: text(data?.sender_name) || 'Chat', senderRole: text(data?.sender_role) }
    : undefined;
};

/** `data` of a push message (Firebase sends every value as text) */
export const parsePushData = (data?: Record<string, unknown> | null): NotificationInfo => {
  const wanted = text(data?.approval_type).toLowerCase();
  const approvalType = APPROVAL_TYPES.find(t => t === wanted);
  const flag = flagOf(text(data?.type).toLowerCase(), approvalType);
  return {
    flag,
    approvalType,
    chat: flag === 'chat' ? chatOf(data) : undefined,
    notificationId: text(data?.notification_id) || undefined,
  };
};

/** A row of the Notifications screen: the same fields as `data` of a push message */
export const parseRow = (row: ManagerNotification): NotificationInfo => ({
  ...parsePushData(snakeizeKeys<Record<string, unknown>>(row)),
  notificationId: row.id,
});

const canApprove = (access: AccessData | null, type?: ApprovalType) => {
  if (!access || !hasServerPermissions(access)) {
    return true; // no permission list from the server: the API decides
  }
  const types = type ? [type] : APPROVAL_TYPES;
  return ['approvals.approve', ...types.map(t => `approvals.approve.${t}`)].some(p => permissionGranted(access.permissions, p));
};

/** Without the right to personal chats: the group chat */
const chatTarget = (chat: ChatInfo | undefined, permissions: readonly string[]): NotificationTarget =>
  chat?.thread.kind === 'person' && !chatAccessOf(permissions).viewMembers
    ? { route: Routes.Chat, params: {} }
    : chat?.thread.kind === 'person'
    ? { route: Routes.ChatPerson, params: { person: { id: chat.thread.id, name: chat.senderName, role: chat.senderRole } } }
    : { route: Routes.Chat, params: { branchId: chat?.thread.id } };

/** chatRights = chatPermissions(access). A user who may not open the screen gets the Notifications screen instead */
export const targetOf = (info: NotificationInfo, access: AccessData | null, chatRights: readonly string[]): NotificationTarget =>
  info.flag === 'chat'
    ? chatTarget(info.chat, chatRights)
    : info.flag === 'approval' && canApprove(access, info.approvalType)
    ? { route: Routes.Approvals, params: { type: info.approvalType } }
    : info.flag === 'recruitment' && accessAllows(access, 'hr.manpower_requests.list')
    ? { route: Routes.HRManagement, params: { tab: 'recruitment' } }
    : { route: Routes.Notifications };
