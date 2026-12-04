import { z } from 'zod';
import { WORKSPACE_ROLE_IDS } from '../constants';

export const workspaceRoleSchema = z.enum(WORKSPACE_ROLE_IDS);

/** Role có thể gán khi mời hoặc đổi role. Mỗi workspace chỉ có một OWNER (người tạo). */
export const assignableRoleSchema = workspaceRoleSchema.exclude(['OWNER']);

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên workspace').max(80),
});

export const updateWorkspaceSchema = createWorkspaceSchema.partial();

/**
 * `POST /workspaces/:id/members`. Chỉ thêm được người đã có tài khoản;
 * API trả 404 nếu email chưa đăng ký, 409 nếu đã là thành viên. Không gửi email mời.
 */
export const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ'),
  role: assignableRoleSchema.default('MEMBER'),
});

/** `PATCH /workspaces/:id/members/:userId` */
export const updateMemberRoleSchema = z.object({
  role: assignableRoleSchema,
});

export type CreateWorkspaceInput = z.input<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.input<typeof updateWorkspaceSchema>;
export type InviteMemberInput = z.input<typeof inviteMemberSchema>;
export type UpdateMemberRoleInput = z.input<typeof updateMemberRoleSchema>;
