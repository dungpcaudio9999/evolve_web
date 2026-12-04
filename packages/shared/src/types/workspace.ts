import type { WorkspaceRole } from '../constants';
import type { User } from './user';

export interface Workspace {
  id: string;
  name: string;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
}

/** Phần tử của `GET /workspaces`: workspace kèm role của người đang đăng nhập. */
export interface WorkspaceSummary extends Workspace {
  role: WorkspaceRole;
  memberCount: number;
}

/** Phần tử của `GET /workspaces/:id/members`. */
export interface WorkspaceMember {
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  user: User;
  /** ISO 8601 */
  joinedAt: string;
}
