const { test } = require('node:test');
const assert = require('node:assert');
const shared = require('../dist');

test('có đủ 5 trạng thái và 5 độ ưu tiên', () => {
  assert.strictEqual(shared.STATUSES.length, 5);
  assert.strictEqual(shared.PRIORITIES.length, 5);
});

test('createIssueSchema điền mặc định status/priority/labelIds', () => {
  const r = shared.createIssueSchema.parse({ title: '  Fix login ', projectId: 'p1' });
  assert.deepStrictEqual(r, {
    title: 'Fix login',
    projectId: 'p1',
    status: 'BACKLOG',
    priority: 'NO_PRIORITY',
    labelIds: [],
  });
});

test('createIssueSchema từ chối tiêu đề rỗng và status sai', () => {
  assert.ok(!shared.createIssueSchema.safeParse({ title: ' ', projectId: 'p1' }).success);
  assert.ok(
    !shared.createIssueSchema.safeParse({ title: 'a', projectId: 'p1', status: 'X' }).success,
  );
});

test('registerSchema chuẩn hóa email, yêu cầu mật khẩu ≥ 8 ký tự', () => {
  const r = shared.registerSchema.parse({ name: 'An', email: ' A@B.COM ', password: '12345678' });
  assert.strictEqual(r.email, 'a@b.com');
  assert.ok(
    !shared.registerSchema.safeParse({ name: 'An', email: 'a@b.com', password: '123' }).success,
  );
});

test('createProjectSchema chuẩn hóa key viết hoa, updateProjectSchema không nhận key', () => {
  const r = shared.createProjectSchema.parse({ name: 'Evolve', key: ' evo ' });
  assert.strictEqual(r.key, 'EVO');
  assert.ok(!shared.createProjectSchema.safeParse({ name: 'X', key: '1AB' }).success);
  assert.ok(!shared.createProjectSchema.safeParse({ name: 'X', key: 'TOOLONG' }).success);
  assert.ok(!('key' in shared.updateProjectSchema.parse({ key: 'NEW', name: 'Y' })));
});

test('workspace: 3 role, chỉ OWNER quản lý được, VIEWER không sửa được', () => {
  assert.deepStrictEqual(shared.WORKSPACE_ROLE_IDS, ['OWNER', 'MEMBER', 'VIEWER']);
  assert.ok(shared.WORKSPACE_ROLE_BY_ID.OWNER.canManage);
  assert.ok(!shared.WORKSPACE_ROLE_BY_ID.MEMBER.canManage);
  assert.ok(!shared.WORKSPACE_ROLE_BY_ID.VIEWER.canEdit);
  assert.strictEqual(shared.WORKSPACE_HEADER, 'x-workspace-id');
});

test('inviteMemberSchema chuẩn hóa email, mặc định MEMBER, không cho mời OWNER', () => {
  const r = shared.inviteMemberSchema.parse({ email: ' Bob@X.COM ' });
  assert.deepStrictEqual(r, { email: 'bob@x.com', role: 'MEMBER' });
  assert.ok(!shared.inviteMemberSchema.safeParse({ email: 'b@x.com', role: 'OWNER' }).success);
  assert.ok(!shared.updateMemberRoleSchema.safeParse({ role: 'OWNER' }).success);
  assert.ok(shared.updateMemberRoleSchema.safeParse({ role: 'VIEWER' }).success);
});

test('createWorkspaceSchema yêu cầu tên không rỗng', () => {
  assert.strictEqual(shared.createWorkspaceSchema.parse({ name: '  Team A ' }).name, 'Team A');
  assert.ok(!shared.createWorkspaceSchema.safeParse({ name: '   ' }).success);
});

test('activity: có đủ action cho issue và thành viên', () => {
  for (const a of ['created', 'updated', 'moved', 'deleted', 'member_added']) {
    assert.ok(shared.ACTIVITY_ACTIONS.includes(a));
  }
});
