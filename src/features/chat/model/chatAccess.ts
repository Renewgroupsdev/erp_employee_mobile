import { permissionGranted } from '../../../core/access/accessStore';

/** What the chat screen shows. Only the `permissions` of the login response decide, never a role name. */
export interface ChatAccess {
  /** chat.branch.select: the branch list */
  selectBranch: boolean;
  /** chat.all_branches: "All branches" in that list, to write to everyone */
  allBranches: boolean;
  /** chat.members: the Members tab with everyone of the branch, and personal chats. Without it: the group chat only. */
  viewMembers: boolean;
}

/** Not in the list = not shown. The server must check the same rights on every call. */
export const chatAccessOf = (permissions: readonly string[]): ChatAccess => {
  const can = (p: string) => permissionGranted(permissions, p);
  const selectBranch = can('chat.branch.select');
  return { selectBranch, allBranches: selectBranch && can('chat.all_branches'), viewMembers: can('chat.members') };
};
