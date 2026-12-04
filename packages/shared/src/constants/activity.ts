/** Loại đối tượng được ghi lịch sử. Các tuần sau sẽ thêm `comment`, `view`… */
export const ACTIVITY_ENTITY_TYPES = ['issue', 'project', 'workspace'] as const;

export type ActivityEntityType = (typeof ACTIVITY_ENTITY_TYPES)[number];

export const ACTIVITY_ACTIONS = [
  /** Tạo mới */
  'created',
  /** Sửa một hoặc nhiều trường; chi tiết trong `changes` */
  'updated',
  /** Kéo thả trên board: đổi status và/hoặc vị trí */
  'moved',
  'deleted',
  /** Thêm thành viên vào workspace */
  'member_added',
  'member_removed',
  'member_role_changed',
] as const;

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];
