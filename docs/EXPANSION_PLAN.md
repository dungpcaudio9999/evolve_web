# Kế hoạch mở rộng Evolve: tham khảo Notion và Monday

> Trạng thái: **bản nháp, chờ review**
> Liên quan: [../PLAN.md](../PLAN.md) · [TIMELINE.md](./TIMELINE.md) · [ROLES.md](./ROLES.md)

## 1. Bối cảnh

Evolve đã có đủ MVP F1–F7: list, board kéo thả, CRUD issue, chi tiết issue, lọc/tìm kiếm, projects và đăng nhập. Ứng dụng chạy trên web (Next.js) và mobile (Expo), dùng chung API NestJS + Prisma.

Bước tiếp theo là mở rộng Evolve bằng cách lấy ý tưởng từ Notion và Monday. Mục tiêu là học cách hai sản phẩm này giải quyết vấn đề, **không sao chép nguyên giao diện hay toàn bộ tính năng**.

| Lấy từ | Ý tưởng cốt lõi | Áp dụng vào Evolve |
|---|---|---|
| **Monday** | Một bộ dữ liệu xem theo nhiều cách, có cột tùy chỉnh, có automation | Thêm view Table, Calendar, Timeline. Thêm custom fields. Thêm rule "khi… thì…" |
| **Notion** | Trang tài liệu dạng block, liên kết với database | Mô tả issue dùng editor dạng block. Mỗi project có trang Docs. Có comment và @mention |

**Cần quyết định trước:** mục "Không làm" trong `PLAN.md` hiện loại trừ inbox, timeline, insights và đa tổ chức. Nếu nhóm duyệt kế hoạch này, cần cập nhật mục đó.

## 2. Giai đoạn 0: sửa nền tảng (bắt buộc)

Hai điểm trong `apps/api/prisma/schema.prisma` đang cản mọi tính năng cộng tác.

| Vấn đề | Hậu quả | Cách sửa |
|---|---|---|
| `Project` chỉ có `ownerId`, chưa có khái niệm thành viên | Không thể làm việc nhóm, điều mà cả Notion lẫn Monday đều xoay quanh | Thêm `Workspace` và `WorkspaceMember` (role: `OWNER` / `MEMBER` / `VIEWER`). Project thuộc về Workspace thay vì thuộc về User |
| `Label.name` có ràng buộc `@unique` trên toàn hệ thống | Hai người dùng khác nhau không thể cùng tạo label "Bug" | Thêm `workspaceId` vào Label, đổi ràng buộc thành `@@unique([workspaceId, name])` |

Thêm bảng **`Activity`** ghi lại ai làm gì, lúc nào. Bảng này là nguồn dữ liệu cho lịch sử issue, thông báo, automation và dashboard ở các giai đoạn sau.

Phác thảo schema:

```prisma
enum WorkspaceRole { OWNER MEMBER VIEWER }

model Workspace {
  id        String   @id @default(cuid())
  name      String
  createdAt DateTime @default(now())
  members   WorkspaceMember[]
  projects  Project[]
  labels    Label[]
}

model WorkspaceMember {
  workspaceId String
  userId      String
  role        WorkspaceRole @default(MEMBER)
  @@id([workspaceId, userId])
}

model Activity {
  id          String   @id @default(cuid())
  workspaceId String
  actorId     String
  entityType  String   // "issue" | "project" | "page" ...
  entityId    String
  action      String   // "created" | "updated" | "moved" ...
  payload     Json     // ví dụ { field, from, to }
  createdAt   DateTime @default(now())
  @@index([entityType, entityId])
}
```

**Phải làm thêm:**
- Viết migration chuyển dữ liệu cũ: mỗi user hiện có được tạo một workspace cá nhân, và project của user đó chuyển sang workspace này.
- Viết lại phần kiểm tra quyền theo membership, cập nhật `isolation.e2e-spec.ts`.
- Web và mobile cần thêm bộ chọn workspace và trang mời thành viên.

## 3. Lộ trình tính năng

### Giai đoạn 1: nhiều view (kiểu Monday)

Đây là giai đoạn ưu tiên cao nhất: dùng lại được nhiều code có sẵn và nhìn thấy kết quả rõ khi demo.

- Thêm `startDate` và `dueDate` vào Issue.
- **View Table:** sửa trực tiếp trong ô, sắp xếp theo cột. Dùng TanStack Table.
- **View Calendar:** hiển thị issue theo `dueDate`.
- **View Timeline (Gantt):** thanh ngang từ `startDate` đến `dueDate`, kéo để đổi ngày.
- **Saved views:** thêm model `View { projectId, name, type, config Json }`, trong đó `config` lưu filter, cách nhóm và cách sắp xếp.

### Giai đoạn 2: custom fields (kiểu Monday)

- Thêm model `FieldDefinition { projectId, name, type, options Json }`. Các loại field: `text`, `number`, `date`, `select`, `person`.
- Thêm cột `customFields Json` (Postgres JSONB) vào Issue, lưu dạng `{ [fieldId]: value }`.
- Chọn JSONB thay vì mô hình EAV vì truy vấn và lọc đơn giản hơn, dễ bảo trì hơn với nhóm 3 người.
- Zod schema trong `packages/shared` kiểm tra giá trị theo loại của từng field.
- Custom fields hiện thành cột trong view Table và có thể dùng để lọc.

### Giai đoạn 3: tài liệu và cộng tác (kiểu Notion)

- **Editor dạng block** cho mô tả issue, dùng Tiptap hoặc BlockNote (đều hỗ trợ React 19). Nội dung lưu dạng JSON. Cần chuyển các mô tả dạng text hiện có sang định dạng mới.
- **Trang Docs:** model `Page { workspaceId, projectId?, parentId?, title, content Json }`, có trang cha và trang con. Trong trang có thể nhúng link tới issue.
- **Comment** trên issue, hỗ trợ @mention.
- **Inbox:** model `Notification`, sinh ra khi có mention, khi được giao issue, hoặc khi automation gửi thông báo.

### Giai đoạn 4: automation (đặc trưng của Monday)

- Model `AutomationRule { projectId, name, enabled, trigger Json, conditions Json, actions Json }`.
- Trigger ban đầu: tạo issue, đổi trạng thái, đổi người được giao, đến hạn.
- Action ban đầu: gán label, đổi người được giao, gửi thông báo, đổi trạng thái.
- Cách chạy: service phát sự kiện (ví dụ `issue.updated`) bằng `@nestjs/event-emitter`. Rule engine lấy các rule khớp với sự kiện và thực thi action. Mỗi lần chạy được ghi vào `Activity`.
- **Chống vòng lặp:** một action có thể kích hoạt lại rule khác, nên cần giới hạn độ sâu (ví dụ tối đa 3 tầng).
- Giao diện tạo rule theo câu mẫu: "Khi **[trigger]** và **[điều kiện]** thì **[action]**".

### Giai đoạn 5: dashboard

- Dashboard cho mỗi project: số issue theo trạng thái, theo người được giao, theo độ ưu tiên; issue quá hạn; biểu đồ burndown.
- Dữ liệu lấy từ bảng Issue và `Activity`.

### Ngoài phạm vi (chỉ làm nếu còn thời gian)

- Realtime qua WebSocket.
- Nhiều người cùng chỉnh sửa một trang (CRDT/Yjs).
- Template project và import/export CSV.

## 4. Quy trình cho mỗi tính năng

Giữ nguyên cách làm **contract trước** như ở MVP:

1. Thêm type, zod schema và hằng số vào `packages/shared`.
2. Sửa Prisma và viết migration. Chỉ B làm phần này.
3. Viết API, cập nhật Swagger, viết e2e test.
4. Làm store Zustand và giao diện trên web.
5. Nếu cần, làm thêm trên mobile.

Mỗi giai đoạn chia task theo format mã `W<tuần>-<người><số>` của `TIMELINE.md`.

## 5. Phạm vi trong 4 tuần

Thời hạn là 4 tuần, nên không làm hết các giai đoạn 0–5. Phạm vi được chốt như sau:

| Làm | Làm nếu còn thời gian | Không làm trong đợt này |
|---|---|---|
| Giai đoạn 0: Workspace, thành viên, Activity | Automation đơn giản (giai đoạn 4, bản rút gọn) | Editor dạng block và trang Docs |
| Giai đoạn 1: view Table, Calendar, Timeline; saved views | | Dashboard (giai đoạn 5) |
| Giai đoạn 2: custom fields | | Realtime, nhiều người cùng chỉnh sửa |
| Một phần giai đoạn 3: comment, @mention, inbox | | |

## 6. Phân công

### Nguyên tắc chia việc

- **Chia theo vai trò, giống MVP.** A là nhóm trưởng, phụ trách contract, một phần giao diện, kiểm thử và deploy. B làm backend. C làm frontend. Mỗi người chỉ sửa phần mình phụ trách nên ít conflict.
- **Mỗi tuần có một chủ đề và một milestone.** Cuối tuần demo milestone. Chưa đạt milestone thì chưa sang chủ đề mới.
- **Contract đi trước.** Trong 1–2 ngày đầu mỗi tuần, A merge PR contract của tuần đó vào `packages/shared`. B và C chỉ bắt đầu sau khi PR này được merge.
- **Frontend không chờ backend.** Trong lúc API chưa xong, C và A dùng dữ liệu mẫu đúng theo contract.
- **Chỉ B sửa `schema.prisma` và tạo migration,** giống quy định hiện tại.
- **Mã task có dạng `E<tuần>-<người><số>`,** ví dụ `E2-C1`. Chữ E (Expansion) giúp phân biệt với mã `W…` của MVP. Dùng mã này để đặt tên issue và branch.

### Tổng quan 4 tuần

| Tuần | Chủ đề | Milestone |
|---|---|---|
| 1 | Workspace và thành viên | **E-M1:** Mời được người khác vào workspace; cả hai cùng thấy và sửa được issue; lịch sử thay đổi hiện trong chi tiết issue |
| 2 | Nhiều view | **E-M2:** Chuyển qua lại được giữa List, Board, Table và Calendar; lưu và mở lại được saved view |
| 3 | Custom fields, Timeline, API comment | **E-M3:** Tạo được custom field và sửa giá trị trong Table; view Timeline chạy được; API comment xong |
| 4 | Cộng tác, kiểm thử, nộp | **E-M4:** Comment, @mention và inbox chạy end-to-end; đã deploy; sẵn sàng demo |

### Tuần 1: Workspace và thành viên

| Mã | Người | Task | Phụ thuộc | Tiêu chí xong |
|---|---|---|---|---|
| E1-A1 | A | Cập nhật mục "Không làm" trong `PLAN.md`; tạo issue cho mọi task trong kế hoạch này trên board | – | Board có đủ issue `E1`–`E4` |
| E1-A2 | A | Contract: type và zod schema cho `Workspace`, `WorkspaceMember`, `WorkspaceRole`, `Activity`; mời thành viên | – | PR contract được B và C duyệt, đã merge |
| E1-A3 | A | Giao diện: bộ chọn workspace trong sidebar; trang Settings → Members (danh sách, mời theo email, xóa thành viên) | E1-A2 | Đổi workspace thì danh sách project đổi theo |
| E1-B1 | B | Prisma: `Workspace`, `WorkspaceMember`, `Activity`; chuyển `Project` và `Label` sang thuộc về workspace | E1-A2 | `prisma migrate dev` chạy được |
| E1-B2 | B | Script chuyển dữ liệu cũ: mỗi user có một workspace cá nhân chứa các project hiện có | E1-B1 | Chạy trên dữ liệu seed, không mất issue nào |
| E1-B3 | B | Guard kiểm tra quyền theo membership; API workspace và members; viết lại `isolation.e2e-spec.ts` | E1-B1 | Người ngoài workspace bị chặn (test xanh) |
| E1-B4 | B | Ghi `Activity` khi tạo, sửa, chuyển trạng thái issue; API `GET /issues/:id/activity` | E1-B1 | Mỗi thay đổi issue sinh một dòng activity |
| E1-C1 | C | Store và `api-client` (web và mobile) dùng workspace đang chọn | E1-A2 | Mọi request đi kèm workspace đúng |
| E1-C2 | C | Mục lịch sử thay đổi trong trang chi tiết issue | E1-B4 | Hiện dạng "A đổi trạng thái từ Todo sang Done" |
| E1-C3 | C | Mobile: màn hình chọn workspace | E1-C1 | Đổi workspace trên mobile được |

### Tuần 2: Nhiều view

| Mã | Người | Task | Phụ thuộc | Tiêu chí xong |
|---|---|---|---|---|
| E2-A1 | A | Contract: `startDate`, `dueDate` cho Issue; type `View` (`type`, `config` gồm filter, nhóm, sắp xếp) | – | PR contract đã merge |
| E2-A2 | A | Thanh chuyển view (List / Board / Table / Calendar) và menu saved views (lưu, đổi tên, xóa) | E2-A1 | Mở lại saved view thì đúng filter đã lưu |
| E2-A3 | A | View Calendar: issue theo `dueDate`, kéo issue sang ngày khác để đổi hạn | E2-A1 | Đổi hạn bằng kéo thả, reload vẫn giữ |
| E2-B1 | B | Prisma: thêm `startDate`, `dueDate` vào Issue; model `View` | E2-A1 | Migration chạy được, seed có ngày |
| E2-B2 | B | API: lọc issue theo khoảng ngày; CRUD `View`; cập nhật Swagger | E2-B1 | e2e test cho View và lọc theo ngày xanh |
| E2-C1 | C | View Table (TanStack Table): sửa trực tiếp trong ô, sắp xếp theo cột | E2-A1 | Sửa tiêu đề, trạng thái, ngày ngay trong bảng |
| E2-C2 | C | Chọn `startDate` và `dueDate` trong modal tạo issue và trang chi tiết | E2-A1 | Lưu được ngày trên web |

### Tuần 3: Custom fields, Timeline, API comment

| Mã | Người | Task | Phụ thuộc | Tiêu chí xong |
|---|---|---|---|---|
| E3-A1 | A | Contract: `FieldDefinition` (5 loại field), `customFields`; `Comment`, `Notification` | – | PR contract đã merge |
| E3-A2 | A | Trang quản lý custom field của project (thêm, sửa, xóa, sắp xếp) | E3-A1 | Tạo được field loại select có các lựa chọn |
| E3-A3 | A | Custom field hiện thành cột trong Table và thành thuộc tính trong chi tiết issue; lọc được theo custom field | E3-A2, E2-C1 | Sửa giá trị trong ô, reload vẫn giữ |
| E3-B1 | B | Prisma: `FieldDefinition`, `customFields Json` (kèm GIN index); `Comment`, `Notification` | E3-A1 | Migration chạy được |
| E3-B2 | B | API custom field; kiểm tra giá trị theo loại field; lọc issue theo custom field | E3-B1 | Gửi sai loại giá trị thì trả 400 |
| E3-B3 | B | API comment; khi có @mention hoặc khi được giao issue thì tạo `Notification`; API inbox (danh sách, đánh dấu đã đọc) | E3-B1 | e2e test: mention thì người được nhắc có thông báo |
| E3-C1 | C | View Timeline: thanh từ `startDate` đến `dueDate`, kéo để dời hoặc kéo dài | E2-C2 | Kéo thanh, reload vẫn giữ ngày mới |

### Tuần 4: Cộng tác, kiểm thử, nộp

| Mã | Người | Task | Phụ thuộc | Tiêu chí xong |
|---|---|---|---|---|
| E4-C1 | C | Comment trong chi tiết issue, có gợi ý @mention khi gõ `@` | E3-B3 | Gửi, sửa, xóa comment được |
| E4-C2 | C | Trang Inbox và số thông báo chưa đọc trên sidebar | E3-B3 | Bấm vào thông báo thì mở đúng issue |
| E4-B1 | B | Sửa bug từ kiểm thử; seed dữ liệu demo đầy đủ (nhiều thành viên, có ngày, custom field, comment) | – | Seed đủ dữ liệu để demo mọi tính năng |
| E4-B2 | B | *(Nếu còn thời gian)* Automation đơn giản: các rule cố định bật/tắt được, ví dụ "chuyển sang Done thì thông báo người tạo" | E3-B3 | Bật rule thì thông báo được tạo |
| E4-A1 | A | E2E Playwright: mời thành viên, chuyển view, custom field, comment | E4-C1 | Test chạy xanh trong CI |
| E4-A2 | A | Deploy migration lên Neon và bản mới lên Vercel và Render; kiểm tra responsive | E4-B1 | Bản online chạy đủ tính năng |
| E4-A3 | A | README, báo cáo, slide và kịch bản demo | – | Đã duyệt trong buổi họp cuối |

### Họp và theo dõi

- **Đầu tuần:** A chốt danh sách task và PR contract của tuần.
- **Giữa tuần:** cả nhóm báo nhanh tiến độ trên board, nêu việc đang bị chặn.
- **Cuối tuần:** demo milestone. Task chưa xong chuyển sang tuần sau, hoặc bỏ nếu thuộc nhóm "Làm nếu còn thời gian".

## 7. Rủi ro

| Rủi ro | Cách giảm thiểu |
|---|---|
| Migration sang Workspace làm hỏng dữ liệu hoặc quyền truy cập hiện có | Viết script migration có test; chạy thử trên bản sao dữ liệu trước khi deploy |
| Không kịp 4 tuần | Mỗi giai đoạn chốt danh sách tính năng trước khi bắt đầu; tính năng mới vào backlog |
| Truy vấn JSONB chậm khi lọc theo custom field | Thêm GIN index; giới hạn số field mỗi project |
| Automation tạo vòng lặp vô hạn | Giới hạn độ sâu và ghi log mỗi lần rule chạy |
| Mobile không theo kịp web | Mobile chỉ làm các view chính (list, board); view Table và Timeline chỉ có trên web |

## 8. Câu hỏi cần nhóm trả lời khi review

1. Có đồng ý cập nhật mục "Không làm" trong `PLAN.md` không?
2. Có làm giai đoạn 0 (Workspace) hay vẫn giữ mô hình mỗi người một không gian riêng?
3. Có đồng ý bỏ editor dạng block, trang Docs và dashboard khỏi đợt 4 tuần này không?
4. Mobile cần hỗ trợ những tính năng nào trong các giai đoạn trên?
5. Ai trong 2 thành viên còn lại nhận vai B (backend), ai nhận vai C (frontend)?
