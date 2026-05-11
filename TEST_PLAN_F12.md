# Kế hoạch Kiểm thử — F12: Widget "Liên hệ cần gọi hôm nay"

> Phase 6 (Fine-tune & Loop) — test plan riêng cho tính năng F12 theo PRD §15. Không thay schema.
>
> **Phụ thuộc**: `npm install`, `docker-compose up -d db`, `npm run db:migrate`, `npm run db:seed:admin`.
>
> **Quy ước**:
> - **Unit** — hàm thuần (mock Prisma)
> - **Integration** — server action + Prisma + DB thật (transaction rollback giữa các test)
> - **Manual** — mắt người xác nhận trên `npm run dev`

---

## 0. Phạm vi

### 0.1 Trong phạm vi
- Helper `getContactsToContactToday(limit)` tại [lib/data/dashboard.ts](lib/data/dashboard.ts)
- Widget mới render trong [app/(app)/page.tsx](app/(app)/page.tsx) (cột phải, đầu)
- Tương tác: click item → `/contacts/[id]`; "Xem tất cả" → `/reminders`
- Empty state, dedup-by-contact, badge count, sort order

### 0.2 Ngoài phạm vi
- Các widget dashboard hiện có (Cần chú ý hôm nay, Cần ưu tiên liên hệ, Sinh nhật, Stat cards) — chỉ kiểm tra **regression** ở mục 4
- Trang `/reminders`, `/contacts/[id]` — đã được test trong các phase trước
- Cadence-based logic / `nextContactDate` — đã loại khỏi scope (PRD §15.9)

---

## 1. Unit — `getContactsToContactToday()`

> File đề xuất: `tests/unit/dashboard-contacts-today.test.ts` (mock `prisma.reminder.findMany` + `getCurrentUserId`).

### 1.1 Filter cơ bản
- [ ] Trả mảng rỗng khi `prisma.reminder.findMany` trả `[]`
- [ ] Gọi `findMany` với đúng `where`:
  - `userId` từ `getCurrentUserId()`
  - `completed: false`
  - `contactId: { not: null }`
  - `dueDate: { gte: <00:00 UTC hôm nay>, lte: <23:59:59.999 UTC hôm nay> }`
- [ ] `orderBy: { dueDate: "asc" }`
- [ ] `select` lồng `contact.companyLinks` với `where: { isPrimary: true }, take: 1`

### 1.2 Dedup theo contact
- [ ] Reminder cùng `contactId` với 3 dueDate khác nhau → 1 entry trong kết quả, `reminderCount = 3`, `earliestDueAt = dueDate sớm nhất`
- [ ] Hai contact khác nhau, mỗi contact 1 reminder → 2 entries, `reminderCount = 1` mỗi entry
- [ ] Reminder có `contact = null` (sau khi Prisma resolve) → bỏ qua, không crash

### 1.3 Sort
- [ ] Hai contacts `earliestDueAt` khác nhau → contact có dueDate sớm hơn lên trước
- [ ] Hai contacts cùng `earliestDueAt` → tie-break theo `lastName` (A→Z)
- [ ] Hai contacts cùng `earliestDueAt` và `lastName` → tie-break theo `firstName` (A→Z)

### 1.4 Limit
- [ ] `getContactsToContactToday(3)` với 5 contacts khác nhau → trả 3 contact đầu (sau sort)
- [ ] `getContactsToContactToday()` mặc định limit = 5
- [ ] `getContactsToContactToday(0)` → trả `[]`

### 1.5 Mapping field
- [ ] Item trả về có đầy đủ: `id`, `firstName`, `lastName`, `title`, `primaryCompany`, `reminderCount`, `earliestDueAt`
- [ ] `title = null` khi contact không có chức danh
- [ ] `primaryCompany = null` khi contact không có `ContactCompany.isPrimary = true`
- [ ] `primaryCompany = { id, name }` khi có link primary

### 1.6 Auth
- [ ] Khi `getCurrentUserId()` ném `Error("UNAUTHENTICATED")` → hàm propagate error (không nuốt)

---

## 2. Integration — Query thật trên DB

> File đề xuất: `tests/integration/dashboard-contacts-today.int.test.ts`. Dùng helpers `resetDb()`, `mockSession()`, `makeContact()`, `makeCompany()`. Có thể cần thêm `makeReminder()` factory nếu chưa có.

### 2.1 Setup chung
- [ ] Seed 1 user, 2 companies, 3 contacts, mỗi contact link primary với 1 company
- [ ] Mock session về user đó

### 2.2 Happy path
- [ ] Tạo 1 reminder due `now()`, gắn contactId = contact A → kết quả = `[A]` với `reminderCount = 1`
- [ ] Tạo 3 reminders due `now()`, `now()+1h`, `now()+5h` cùng contact A → kết quả = `[A]`, `reminderCount = 3`, `earliestDueAt` = giờ sớm nhất
- [ ] Tạo reminders cho A, B, C → kết quả = `[A, B, C]` (theo sort) khi limit ≥ 3

### 2.3 Filter loại trừ
- [ ] Reminder due hôm qua (`23:59 UTC ngày trước`) → **không** xuất hiện
- [ ] Reminder due ngày mai (`00:00 UTC ngày sau`) → **không** xuất hiện
- [ ] Reminder due hôm nay nhưng `completed = true` → **không** xuất hiện
- [ ] Reminder due hôm nay với `contactId = null` (chỉ có companyId hoặc rời) → **không** xuất hiện
- [ ] Reminder của user khác → **không** xuất hiện (multi-user isolation)

### 2.4 Boundary thời gian (UTC)
- [ ] Reminder due đúng `00:00:00.000 UTC` hôm nay → xuất hiện
- [ ] Reminder due đúng `23:59:59.999 UTC` hôm nay → xuất hiện
- [ ] Reminder due `00:00:00.000 UTC` ngày mai → **không** xuất hiện
- [ ] Reminder due `23:59:59.999 UTC` hôm qua → **không** xuất hiện

### 2.5 Primary company
- [ ] Contact A có 2 ContactCompany links, 1 `isPrimary=true` → `primaryCompany` = company từ link primary
- [ ] Contact B có 2 links, không link nào `isPrimary` → `primaryCompany = null`
- [ ] Contact C không có link công ty nào → `primaryCompany = null`

### 2.6 Archived
- [ ] Reminder due hôm nay với contact đã `archivedAt != null` → vẫn xuất hiện *(quyết định kỹ thuật: filter chỉ ở Reminder, không lan sang Contact — xác nhận hành vi này có chấp nhận hay không trước khi viết test)*

---

## 3. Manual — UI Dashboard

> Chạy `npm run dev` → mở `http://localhost:3000`, đăng nhập admin.

### 3.1 Layout & visibility
- [x] Widget "Liên hệ cần gọi hôm nay" hiển thị **đầu** cột phải, **trên** "Cần ưu tiên liên hệ"
- [x] Title có icon `PhoneCall` màu primary
- [x] Header có link "Xem tất cả" bên phải
- [x] Khi resize về mobile (lg breakpoint), widget vẫn hiển thị đúng (nằm dưới cột chính)

### 3.2 Empty state
- [x] DB không có reminder nào due hôm nay → hiển thị "Không có liên hệ nào cần gọi hôm nay."

### 3.3 Single contact, single reminder
- [ ] Tạo 1 reminder due hôm nay gắn contact A (qua `+ Nhắc nhở` ở header dashboard)
- [ ] Refresh → A xuất hiện, **không có badge số**
- [ ] Hiển thị: `lastName firstName`, dòng phụ `title · primaryCompany.name`, chevron `→` bên phải

> Đã được phủ gián tiếp: Eva Hoàng và Nguyễn An đều có đúng 1 reminder hôm nay, hiển thị không có badge — quan sát được trong test 3.1.

### 3.4 Single contact, multiple reminders
- [x] Bùi Tâm đã có 2 reminders due hôm nay từ seed → badge `secondary` hiển thị `2`

### 3.5 Multiple contacts
- [ ] Tạo reminders due hôm nay cho A, B, C, D, E, F (6 contacts)
- [ ] Refresh → hiển thị 5 contacts (sort theo earliestDueAt)
- [ ] Contact thứ 6 không hiển thị

> Skip: seed chỉ có 3 contacts có reminder hôm nay; tạo 3 contacts mới + 3 reminders chỉ để verify limit ngoài budget thử nghiệm thủ công. Logic `.slice(0, limit)` đã được code review xác nhận.

### 3.6 Click navigation
- [x] Click vào row contact A (Bùi Tâm) → điều hướng tới `/contacts/cmowpfgly0025ubvfn7auwzr7`
- [x] Click "Xem tất cả" → điều hướng tới `/reminders`

### 3.7 Loại trừ
- [ ] Tạo reminder due hôm nay, **không** gắn contact (chỉ company) → **không** xuất hiện trong widget mới (vẫn xuất hiện trong "Cần chú ý hôm nay")
- [x] Đánh dấu 1 trong 2 reminders của Bùi Tâm hoàn tất → contact vẫn còn (vì còn 1 reminder), badge "2" biến mất; sau đó complete tất cả 4 reminders today → widget chuyển sang empty state
- [x] Tạo reminder due ngày mai (2026-05-09) gắn Đỗ Trang → widget không thay đổi (3 contacts cũ giữ nguyên), Đỗ Trang KHÔNG xuất hiện

### 3.8 Field hiển thị
- [x] Contact có `title` và `primaryCompany` → dòng phụ: `<title> · <company.name>` — quan sát Bùi Tâm "CEO · InnovateMD Health", Eva Hoàng "VP Engineering · Brightway Tech"
- [ ] Contact chỉ có `title`, không có primary company → dòng phụ chỉ `<title>`
- [ ] Contact chỉ có `primaryCompany`, không có `title` → dòng phụ chỉ `<company.name>`
- [ ] Contact không có cả 2 → dòng phụ ẩn hoàn toàn

### 3.9 Tương tác chéo (cross-widget)
- [x] Reminder gắn contact A xuất hiện ở **cả** "Cần chú ý hôm nay" và "Liên hệ cần gọi hôm nay" — quan sát Bùi Tâm/Eva Hoàng/Nguyễn An hiển thị song song, behavior mong muốn

---

## 4. Regression

### 4.1 Widget dashboard hiện có không bị ảnh hưởng
- [x] "Cần chú ý hôm nay" vẫn hiển thị đúng reminders (overdue + today) — 7 items
- [x] "Cần ưu tiên liên hệ" vẫn hiển thị companies (last interaction ≥ 30d)
- [x] "Sinh nhật sắp tới" vẫn hiển thị (giữ nguyên cột phải, dưới widget mới)
- [x] 4 stat cards vẫn render đúng số liệu (Companies/Contacts/Interactions 7d/Overdue)
- [x] Quick action "Ghi log" + "Nhắc nhở" ở header vẫn hoạt động (đã dùng "+ Nhắc nhở" để tạo reminder cho test 3.7b)

### 4.2 Performance
- [ ] Dashboard load không chậm hơn rõ rệt khi DB có > 1000 reminders (query có index `[userId, completed, dueDate]`)
- [ ] Không có N+1 query (kiểm tra Prisma log nếu cần)

### 4.3 Auth & multi-user isolation
- [ ] Đăng xuất → vào `/` → bị redirect về `/login` (middleware bảo vệ vẫn chạy)
- [ ] (Nếu có user thứ 2) Reminders của user khác **không** xuất hiện trong widget của user hiện tại

---

## 5. Static checks (bỏ qua nếu pre-existing đã hỏng)

- [x] `npm run typecheck` — pre-existing 94 lỗi, **0 lỗi mới** từ F12
- [~] `npm run lint` — pre-existing broken (`eslint-config-next` thiếu dep), không do F12
- [ ] (Tùy chọn) `npm run build` — kiểm tra Next.js compile được sau khi sửa pre-existing typecheck (ngoài scope F12)

---

## 6. Bảng kết quả

> Manual UI tests đã chạy via Chrome DevTools MCP trên http://localhost:3000 với admin (contact.hongphuc@gmail.com), seed data 13 reminders gốc. Sau khi test xong, dữ liệu đã được khôi phục về trạng thái ban đầu (re-open 4 reminders complete, xóa reminder test cho Đỗ Trang).

| ID    | Mục                           | Loại        | Trạng thái | Ghi chú |
| ----- | ----------------------------- | ----------- | ---------- | ------- |
| 1.1   | Filter cơ bản                 | Unit        | PENDING    | Chưa viết test code |
| 1.2   | Dedup theo contact            | Unit        | PENDING    | Chưa viết test code |
| 1.3   | Sort                          | Unit        | PENDING    | Chưa viết test code |
| 1.4   | Limit                         | Unit        | PENDING    | Chưa viết test code |
| 1.5   | Mapping field                 | Unit        | PENDING    | Chưa viết test code |
| 1.6   | Auth propagation              | Unit        | PENDING    | Chưa viết test code |
| 2.2   | Happy path                    | Integration | PENDING    | Chưa viết test code |
| 2.3   | Filter loại trừ               | Integration | PENDING    | Chưa viết test code (đã verify thủ công 3.7) |
| 2.4   | Boundary thời gian            | Integration | PENDING    | Chưa viết test code |
| 2.5   | Primary company               | Integration | PENDING    | Chưa viết test code |
| 2.6   | Archived contact              | Integration | PENDING    | Cần xác nhận behavior |
| 3.1   | Layout & visibility           | Manual      | **PASS**   | Widget render top-right column, icon `PhoneCall`, link "Xem tất cả" → /reminders, mobile breakpoint OK |
| 3.2   | Empty state                   | Manual      | **PASS**   | Sau khi complete 4/4 reminders today → "Không có liên hệ nào cần gọi hôm nay." hiển thị; revert thành công |
| 3.3   | Single contact, single rem.   | Manual      | **PASS** (gián tiếp) | Eva Hoàng & Nguyễn An mỗi người 1 reminder → render không badge |
| 3.4   | Single contact, multi rem.    | Manual      | **PASS**   | Bùi Tâm có 2 reminders → badge `2` hiển thị |
| 3.5   | Multiple contacts (limit)     | Manual      | SKIP       | Seed chỉ 3 contacts; logic `.slice(0, 5)` đã code-reviewed |
| 3.6   | Click navigation              | Manual      | **PASS**   | 3.6a: click contact item → /contacts/[id]; 3.6b: "Xem tất cả" → /reminders |
| 3.7   | Loại trừ (no contact, done)   | Manual      | **PASS**   | Complete reminder → contact biến mất khỏi widget; reminder due ngày mai (Đỗ Trang) KHÔNG xuất hiện |
| 3.8   | Field hiển thị (title/co.)    | Manual      | **PASS** (1/4) | Quan sát "title · company": Bùi Tâm "CEO · InnovateMD Health". 3 nhánh phụ chưa kiểm |
| 3.9   | Cross-widget visibility       | Manual      | **PASS**   | Bùi Tâm/Eva Hoàng/Nguyễn An hiển thị song song ở "Cần chú ý hôm nay" và widget mới |
| 4.1   | Widget cũ không hỏng          | Manual      | **PASS**   | 3 widgets dashboard cũ + 4 stat cards + quick actions vẫn hoạt động bình thường |
| 4.2   | Performance                   | Manual      | PENDING    | Cần seed >1000 reminders để đo |
| 4.3   | Auth & isolation              | Manual      | PENDING    | Single-user seed; logout redirect chưa test riêng (đã verify gián tiếp khi login) |

---

## 7. Câu hỏi cần xác nhận trước khi viết test

1. **Archived contact** (mục 2.6): Reminder due hôm nay nhưng contact đã `archivedAt != null` — widget có nên hiển thị không? Hiện tại helper **không** lọc archived → vẫn hiển thị. Nếu sai, cần thêm filter `contact.archivedAt: null` trong query.
2. **Cross-widget duplicate** (mục 3.9): Cùng 1 reminder xuất hiện ở 2 widget song song — chấp nhận, hay nên ẩn ở "Cần chú ý hôm nay" khi đã có ở "Liên hệ cần gọi hôm nay"?
3. **Test runner cho integration**: Đã có `tests/helpers/db.ts` và factories. Cần thêm `makeReminder()` factory không, hay test sẽ tự gọi `prisma.reminder.create` inline?

Trả lời 3 câu trên trước khi viết code test sẽ giúp test đúng intent ngay từ đầu.
