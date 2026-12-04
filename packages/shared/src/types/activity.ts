import type { ActivityAction, ActivityEntityType } from '../constants';
import type { User } from './user';

/** Giá trị trước/sau của một trường. Dùng id thô (statusId, userId, labelId…); giao diện tự tra tên. */
export type ActivityValue = string | number | boolean | null | string[];

export interface ActivityChange {
  /** Tên trường theo type tương ứng, ví dụ `status`, `assigneeId`, `labelIds`, `role` */
  field: string;
  from: ActivityValue;
  to: ActivityValue;
}

/** Phần tử của `GET /issues/:id/activity` (mới nhất trước). */
export interface Activity {
  id: string;
  workspaceId: string;
  /** null nếu người thực hiện đã bị xóa */
  actor: User | null;
  entityType: ActivityEntityType;
  entityId: string;
  action: ActivityAction;
  /** Có giá trị với `updated`, `moved`, `member_role_changed`; còn lại là mảng rỗng */
  changes: ActivityChange[];
  /** ISO 8601 */
  createdAt: string;
}
