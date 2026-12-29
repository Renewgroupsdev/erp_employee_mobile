import { AccessData } from '../src/core/access/accessStore';
import { ChatEvents } from '../src/features/chat/service/chatEvents';
import { parsePushData, parseRow, targetOf } from '../src/features/notifications/model/notificationTarget';

const access = (...permissions: string[]): AccessData => ({ nav: [], permissions, menu: [], widgets: [], quickActions: [] });
const open = (data: Record<string, unknown> | undefined, a: AccessData | null = null) => targetOf(parsePushData(data), a, a?.permissions ?? []);

it('opens the screen of the flag', () => {
  expect(open({ type: 'notification' })).toEqual({ route: 'Notifications' });
  expect(open({ type: 'approval', approval_type: 'leave' })).toEqual({ route: 'Approvals', params: { type: 'leave' } });
  expect(open({ type: 'approval', approval_type: 'other' })).toEqual({ route: 'Approvals', params: { type: undefined } });
  expect(open({ approval_type: 'bill' })).toEqual({ route: 'Approvals', params: { type: 'bill' } });
});

it('opens the screen of the event names the server sends as type', () => {
  expect(open({ type: 'permission_request', approval_type: 'leave' }, access('approvals.approve'))).toEqual({ route: 'Approvals', params: { type: 'leave' } });
  expect(open({ type: 'permission_request', approval_type: 'leave' }, access('leads.list')).route).toBe('Notifications');
  for (const type of ['manpower_request', 'manpower_approved']) {
    expect(open({ type, approval_type: null }, access('hr.manpower_requests.list'))).toEqual({ route: 'HRManagement', params: { tab: 'recruitment' } });
    expect(open({ type, approval_type: null }, access('leads.list')).route).toBe('Notifications');
  }
  expect(open({ type: 'task_logged', approval_type: null }).route).toBe('Notifications');
});

it('falls back to Notifications for a missing or unknown flag', () => {
  expect(open(undefined)).toEqual({ route: 'Notifications' });
  expect(open({ type: 'something' })).toEqual({ route: 'Notifications' });
});

it('opens Approvals only for users who may approve', () => {
  const leave = { type: 'approval', approval_type: 'leave' };
  expect(open(leave, access('approvals.approve')).route).toBe('Approvals');
  expect(open(leave, access('approvals.approve.leave')).route).toBe('Approvals');
  expect(open(leave, access('*')).route).toBe('Approvals');
  expect(open(leave, access('approvals.approve.bill')).route).toBe('Notifications');
  expect(open({ type: 'approval' }, access('leads.list')).route).toBe('Notifications');
});

it('opens the chat of the message for every role', () => {
  const group = { type: 'chat', chat_type: 'branch', branch_id: 'b1', sender_id: 'u2' };
  const personal = { type: 'chat', chat_type: 'personal', sender_id: 'u2', sender_name: 'Priya', sender_role: 'Lead' };
  for (const a of [access('*'), access('chat.members')]) {
    expect(open(group, a)).toEqual({ route: 'Chat', params: { branchId: 'b1' } });
    expect(open(personal, a)).toEqual({ route: 'ChatPerson', params: { person: { id: 'u2', name: 'Priya', role: 'Lead' } } });
  }
  // No right to personal chats (employee): the group chat
  expect(open(group, access('chat.view'))).toEqual({ route: 'Chat', params: { branchId: 'b1' } });
  expect(open(personal)).toEqual({ route: 'Chat', params: {} });
  expect(open(personal, access('chat.view'))).toEqual({ route: 'Chat', params: {} });
  expect(open({ type: 'chat' })).toEqual({ route: 'Chat', params: { branchId: undefined } });
  expect(open({ type: 'chat', chat_type: 'personal' }).route).toBe('Chat');
});

it('knows which chat is open', () => {
  const close = ChatEvents.opened({ kind: 'person', id: 'u2' });
  expect(ChatEvents.isOpen({ kind: 'person', id: 'u2' })).toBe(true);
  expect(ChatEvents.isOpen({ kind: 'branch', id: 'u2' })).toBe(false);
  const closeNext = ChatEvents.opened({ kind: 'branch', id: 'b1' });
  close(); // the old screen ends after the new one started
  expect(ChatEvents.isOpen({ kind: 'branch', id: 'b1' })).toBe(true);
  closeNext();
  expect(ChatEvents.isOpen({ kind: 'branch', id: 'b1' })).toBe(false);
});

it('reads the notification id', () => {
  expect(parsePushData({ notification_id: ' nt-5 ' }).notificationId).toBe('nt-5');
  expect(parsePushData({}).notificationId).toBeUndefined();
});

it('a row of the Notifications screen opens the same screens', () => {
  const row = { id: 'nt-1', title: '', body: '', time: '', read: false };
  const openRow = (extra: object) => targetOf(parseRow({ ...row, ...extra }), null, ['chat.members']);
  expect(openRow({ approvalType: 'leave' })).toEqual({ route: 'Approvals', params: { type: 'leave' } });
  expect(openRow({ type: 'chat', chatType: 'branch', branchId: 2 })).toEqual({ route: 'Chat', params: { branchId: '2' } });
  expect(openRow({ type: 'chat', chatType: 'personal', senderId: 42, senderName: 'Priya', senderRole: 'Lead' })).toEqual({ route: 'ChatPerson', params: { person: { id: '42', name: 'Priya', role: 'Lead' } } });
  expect(parseRow(row).flag).toBe('notification');
});
