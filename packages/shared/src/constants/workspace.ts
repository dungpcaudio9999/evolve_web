export const WORKSPACE_ROLE_IDS = ['OWNER', 'MEMBER', 'VIEWER'] as const;

export type WorkspaceRole = (typeof WORKSPACE_ROLE_IDS)[number];

export interface WorkspaceRoleMeta {
  id: WorkspaceRole;
  name: string;
  /** Được tạo, sửa, xóa issue và project */
  canEdit: boolean;
  /** Được mời, đổi role, xóa thành viên và đổi tên workspace */
  canManage: boolean;
}

export const WORKSPACE_ROLES: readonly WorkspaceRoleMeta[] = [
  { id: 'OWNER', name: 'Owner', canEdit: true, canManage: true },
  { id: 'MEMBER', name: 'Member', canEdit: true, canManage: false },
  { id: 'VIEWER', name: 'Viewer', canEdit: false, canManage: false },
];

export const WORKSPACE_ROLE_BY_ID = Object.fromEntries(
  WORKSPACE_ROLES.map((r) => [r.id, r]),
) as Record<WorkspaceRole, WorkspaceRoleMeta>;

export const DEFAULT_WORKSPACE_ROLE: WorkspaceRole = 'MEMBER';

/**
 * Header HTTP chứa id workspace đang chọn. Mọi request tới API dữ liệu
 * (projects, issues, labels, activity) phải gửi kèm header này.
 * API trả 403 nếu người dùng không phải thành viên của workspace đó.
 */
export const WORKSPACE_HEADER = 'x-workspace-id';
