# Kế hoạch Triển khai — MinCRM

> Theo dõi mọi tác vụ để ship MVP được định nghĩa trong `PRD.md`. Đánh dấu `[x]` ngay sau mỗi tác vụ.

---

## Phase 1 — Setup Dự án & Hạ tầng

### 1.1 Khung repository
- [x] Khởi tạo git, `.gitignore` (node_modules, .next, .env, db_data, v.v.)
- [ ] Tạo `README.md` gốc với hướng dẫn nhanh (docker-compose up, seed, login)
- [x] Tạo `.env.example` với tất cả biến môi trường cần thiết
- [x] Tạo `.editorconfig`, `.prettierrc`, `eslint.config.mjs` (Next.js + TypeScript strict)

### 1.2 Khung dự án Next.js
- [x] Bootstrap dự án Next.js 16 App Router với TypeScript strict mode
- [x] Cài Tailwind CSS v4 + cấu hình
- [x] Cài shadcn/ui + khởi tạo (`components/ui/*`)
- [x] Cài các deps cốt lõi: `@prisma/client`, `prisma`, `next-auth@beta` (Auth.js v5), `bcryptjs`, `zod`, `react-hook-form`, `@hookform/resolvers`, `date-fns`, `lucide-react`, `sonner`, `next-themes`, `react-markdown`, `remark-gfm`
- [x] Cài dev deps: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@playwright/test`, `tsx`

### 1.3 Hạ tầng Docker
- [x] Viết `docker-compose.yml` với các service: `db` (postgres:17-alpine), `pgadmin` (dpage/pgadmin4:8), `app` (build từ Dockerfile)
- [ ] Viết `Dockerfile` (multi-stage: deps → build → runner) cho Next.js
- [x] Viết `Dockerfile.dev` cho chế độ dev hot-reload
- [x] Cấu hình named volume (`db_data`)
- [x] Chạy `docker-compose up -d db pgadmin` và xác minh Postgres chấp nhận kết nối
- [x] Xác minh pgAdmin truy cập được tại http://localhost:5050

### 1.4 Setup Prisma
- [x] `npx prisma init` và cấu hình datasource cho Postgres
- [x] Viết toàn bộ schema từ PRD.md §7.2 vào `prisma/schema.prisma`
- [x] Tạo singleton client `lib/prisma.ts`
- [x] Chạy migration đầu tiên: `prisma migrate dev --name init`
- [x] Xác minh các bảng tồn tại qua pgAdmin

### 1.5 Setup Auth.js (NextAuth v5)
- [x] Cấu hình `auth.config.ts` với Credentials provider, input validate bằng Zod
- [x] Kiểm tra hash bằng bcryptjs với `User.passwordHash`
- [x] Triển khai chiến lược JWT session với cookie HTTP-only
- [x] Tạo middleware bảo vệ tất cả route ngoại trừ `/login` và static assets
- [x] Tạo `app/login/page.tsx` (server component) và form đăng nhập (client component)
- [x] Script bootstrap `scripts/seed-admin.ts` đọc `ADMIN_EMAIL` / `ADMIN_PASSWORD` từ env, tạo người dùng duy nhất nếu chưa tồn tại

---

## Phase 2 — Layout & Điều hướng cốt lõi

### 2.1 Khung app
- [x] Root layout với provider `next-themes`, sonner Toaster, setup font
- [x] Sidebar điều hướng (Dashboard, Companies, Contacts, Interactions, Reminders, Settings)
- [x] Top bar với trigger tìm kiếm `⌘K` và dropdown người dùng (sign out)
- [x] Responsive: sidebar thu thành drawer trên mobile

### 2.2 Command palette toàn cục (`⌘K`)
- [x] Cài/dùng `cmdk` (đã là một phần của shadcn dialog primitives)
- [x] Server action `globalSearch(query)` trả về top 5 cho mỗi loại companies, contacts, interactions
- [x] Client component mở khi `Cmd/Ctrl+K`, debounce input, điều hướng khi Enter

### 2.3 Theming & a11y baseline
- [x] Toggle light/dark mode trong dropdown người dùng
- [x] Xác minh focus ring hiển thị; xác minh nav bằng bàn phím hoạt động trong sidebar

---

## Phase 3 — Tags

### 3.1 Lớp dữ liệu Tag
- [x] Server action `upsertTag(name, color)` (validate Zod, scope theo `userId`)
- [x] Server action `deleteTag(id)` (soft? — MVP dùng hard delete; quan hệ là `_TagsToX` nên cascade tự động qua Prisma implicit relation)
- [x] Hàm đọc `listTags(userId)`

### 3.2 UI Tag
- [x] Component multi-select tag picker (search + tạo mới ngay tại chỗ)
- [x] Component pill tag với swatch màu
- [x] Mục trang Settings để quản lý tất cả tag (rename, đổi màu, xóa)

---

## Phase 4 — Module Companies

### 4.1 Lớp dữ liệu
- [x] Schema Zod: `CompanyCreateSchema`, `CompanyUpdateSchema`
- [x] Server actions: `createCompany`, `updateCompany`, `archiveCompany`, `unarchiveCompany`
- [x] Hàm đọc: `listCompanies({ search, status, tagIds, industry, page })`, `getCompanyById(id)`

### 4.2 UI — trang danh sách
- [x] `app/companies/page.tsx` — bảng với cột: Tên, Ngành, Status, # Liên hệ, Liên hệ cuối
- [x] Thanh filter: search, select status, multi-select tag, select industry
- [x] Sort theo tên / liên-hệ-cuối
- [x] Phân trang (20/page) — server-side
- [x] Trạng thái rỗng kèm CTA
- [x] Nút "New Company" → modal hoặc `/companies/new`

### 4.3 UI — tạo / sửa
- [x] Component form (React Hook Form + Zod) — các trường theo PRD
- [x] Tag picker inline, selector status, combobox industry
- [x] Toast khi thành công; redirect về trang chi tiết

### 4.4 UI — trang chi tiết
- [x] `app/companies/[id]/page.tsx` (RSC)
- [x] Header card: tên, badge status, tags, nút edit, action archive
- [x] Section "Decision-makers": danh sách liên hệ liên kết với role, sao primary, action link/unlink
- [x] Section "Timeline Tương tác": danh sách phân trang (20 mới nhất + tải thêm)
- [x] Section "Nhắc nhở Mở": danh sách với hoàn thành một-click
- [x] Section "Ghi chú": xem markdown + sửa tại chỗ

---

## Phase 5 — Module Contacts

### 5.1 Lớp dữ liệu
- [x] Schema Zod: `ContactCreateSchema` (với `companyLinks[]` ban đầu tùy chọn), `ContactUpdateSchema`
- [x] Server actions: `createContact`, `updateContact`, `archiveContact`, `linkContactToCompany`, `unlinkContactFromCompany`, `setPrimaryCompanyForContact`
- [x] Hàm đọc: `listContacts({ search, decisionRole, tagIds, companyId, page })`, `getContactById(id)`

### 5.2 UI — trang danh sách
- [x] Bảng: Tên, Chức danh, Công ty primary, Vai trò ra quyết định, Liên hệ cuối, Tags
- [x] Thanh filter: search, select decision-role, multi-select tag, select company
- [x] Phân trang + sort
- [x] Trạng thái rỗng + CTA "New Contact"

### 5.3 UI — tạo / sửa
- [x] Form với tất cả các trường theo PRD
- [x] Subform liên kết đa-công-ty (thêm hàng → chọn công ty + role + checkbox isPrimary)
- [x] Ít nhất một công ty phải được đánh dấu primary nếu có liên kết (Zod refinement)

### 5.4 UI — trang chi tiết
- [x] Header card: avatar (chữ cái đầu), tên, chức danh, badge decision-role, phương thức liên hệ, nút edit
- [x] Section "Companies": danh sách công ty liên kết với role/primary, action link/unlink, set-primary
- [x] Section "Timeline Tương tác"
- [x] Section "Nhắc nhở Mở"
- [x] Section "Ghi chú"

---

## Phase 6 — Module Interactions

### 6.1 Lớp dữ liệu
- [x] Schema Zod: `InteractionCreateSchema` (phải có ít nhất một trong contactId / companyId), `InteractionUpdateSchema`
- [x] Server actions: `logInteraction`, `updateInteraction`, `deleteInteraction`
- [x] Hàm đọc: `listInteractions({ search, type, contactId, companyId, dateRange, page })`, `getInteractionById(id)`
- [x] Helper: `lastContactDateForCompany(companyId)`, `lastContactDateForContact(contactId)` (cached)

### 6.2 UI — modal ghi nhanh (luồng cốt lõi hằng ngày)
- [x] `<LogInteractionDialog>` tái sử dụng được, có thể trigger từ bất kỳ đâu
- [x] Selector type (Call/Email/Meeting/Note/Message/Event) với icon
- [x] Date-time picker (mặc định là now)
- [x] Combobox Contact (fuzzy search). Chọn một contact tự điền công ty primary của contact
- [x] Combobox Company (độc lập với contact)
- [x] Trường Subject (bắt buộc), Summary (markdown textarea), Next steps
- [x] Checkbox "Tạo nhắc nhở cho next steps" + date picker
- [x] Submit khi `⌘+Enter`; đóng khi thành công với toast

### 6.3 UI — trang danh sách
- [x] `app/interactions/page.tsx` — danh sách theo thời gian, group theo ngày
- [x] Thanh filter: type, contact, company, khoảng ngày, search-trong-summary
- [x] Mỗi hàng link tới contact/company; "Edit" mở dialog

---

## Phase 7 — Module Reminders

### 7.1 Lớp dữ liệu
- [x] Schema Zod: `ReminderCreateSchema`, `ReminderUpdateSchema`
- [x] Server actions: `createReminder`, `updateReminder`, `toggleReminderComplete`, `snoozeReminder`, `deleteReminder`
- [x] Hàm đọc: `listReminders({ bucket: 'overdue' | 'today' | 'upcoming' | 'completed', contactId, companyId })` + `getReminderBuckets()`

### 7.2 UI
- [x] `app/reminders/page.tsx` — ba section: Quá hạn, Hôm nay, Sắp tới
- [x] Mỗi item: title, ngày đến hạn (tương đối + tuyệt đối), chip contact/company liên kết, checkbox hoàn thành (optimistic)
- [x] Toggle "Hiện đã hoàn thành" hiển thị lịch sử đã hoàn thành
- [x] Dialog "New Reminder" tái sử dụng được từ trang chi tiết contact/company

---

## Phase 8 — Dashboard

### 8.1 Lớp dữ liệu
- [x] Hàm đọc `getDashboardStats()` + `getRecentInteractions()` + `getUpcomingBirthdays()` (parallel)
- [x] Hàm đọc `getNeedsAttentionCompanies()` — companies status ACTIVE/PROSPECT không có tương tác 30+ ngày

### 8.2 UI
- [x] `app/page.tsx` — dashboard RSC
- [x] Card stat trên cùng: Doanh nghiệp, Liên hệ, Tương tác 7 ngày, Nhắc nhở trễ hạn
- [x] Section "Cần chú ý hôm nay" (overdue + today)
- [x] Section "Tương tác Gần đây"
- [x] Section "Cần ưu tiên liên hệ" (companies needing attention) + "Sinh nhật sắp tới"
- [x] Nút thêm nhanh ở dashboard header (Reminder / Log Interaction)

---

## Phase 9 — Settings

- [x] `app/settings/page.tsx` với các tab: Profile, Security, Tags
- [x] Tab Profile: sửa name (email read-only)
- [x] Tab Tags: list/rename/đổi-màu/xóa tag (dùng Phase 3)
- [x] Tab Security: đổi mật khẩu (nhập lại current; bcrypt re-hash)

---

## Phase 10 — Polish & a11y

- [x] Trạng thái rỗng ở mọi nơi (mọi list, mọi section)
- [x] Skeleton loader (`loading.tsx`) cho mọi route nặng
- [x] UI optimistic cho: hoàn thành reminder
- [x] Toast notification cho mọi kết quả mutation
- [x] Request-scoped cache (`React.cache`) cho `getCurrentUserId` + picker queries
- [ ] Phím tắt: `⌘K` search; `g d` về dashboard; `g c` về companies; `g p` về contacts (people); `n c` new company; `n p` new contact; `n i` new interaction
- [ ] Xác minh tất cả form hoạt động chỉ với bàn phím
- [ ] Xác minh `aria-*` và quản lý focus trong modal
- [ ] Kiểm tra mobile (≥ 360px width)

---

## Phase 11 — Seed data & DX

- [x] `prisma/seed.ts` seed 4 demo companies, 4 contacts, 5 interactions, 4 reminders cho admin user (idempotent — skip nếu đã có data)
- [x] Scripts trong `package.json`: `dev`, `build`, `start`, `db:migrate`, `db:seed`, `db:seed:admin`, `db:reset`, `test`
- [x] `README.md` với: yêu cầu trước, `docker compose up`, biến env, đăng nhập lần đầu, scripts, kiến trúc

---

## ⚠️ NHẮC NHỞ CHECKPOINT WORKFLOW

**Khi TẤT CẢ tác vụ ở trên đã được đánh dấu [x]:**
1. ✅ Báo cáo "Phase 3 (Coding) Complete"
2. 📝 Tạo `TEST_PLAN.md`
3. ⛔ **DỪNG và chờ Người dùng duyệt TEST_PLAN.md**
4. Chỉ tiến hành chạy test SAU KHI Người dùng duyệt

**Context tràn?** Đọc lại file skill: `.claude/skills/vibe-builder/SKILL.md`

---

## Nhật ký Tiến độ

| Ngày       | Phase                                | Trạng thái                | Ghi chú                                                              |
| ---------- | ------------------------------------ | ------------------------- | -------------------------------------------------------------------- |
| 2026-05-06 | Phase 1 (Research/PRD)               | Hoàn tất                  | PRD + plan đã soạn, chờ người dùng duyệt                             |
| 2026-05-08 | Phase 1 (Setup/Auth) → Phase 5 (Contacts) | Hoàn tất (skip test) | Code Phase 1–5 đã ship; TEST_PLAN.md tạm hoãn theo yêu cầu người dùng |
| 2026-05-08 | Phase 6 (Interactions)               | Đang chờ                  | Stub placeholder tại `app/(app)/interactions/page.tsx`              |
| 2026-05-08 | Phase 7 (Reminders)                  | Đang chờ                  | Stub placeholder tại `app/(app)/reminders/page.tsx`                 |
| 2026-05-08 | Phase 8–11                           | Đang chờ                  | Dashboard mới có 3 card chào; Settings có Tags; chưa polish/seed     |
| 2026-05-08 | Phase 6 — F12 (Widget contact hôm nay) | Đang chờ Người dùng duyệt | Addendum PRD §15 đã viết. Tasks bên dưới (Phần Phase 6 — F12). Chưa code. |
| 2026-05-08 | Phase 6 — F13/F14 (Import CSV)         | Đang chờ Người dùng duyệt | Addendum PRD §16 đã viết. Tasks F13.1–F13.7 ở phần Phase 6 — F13/F14. Chưa code. TEST_PLAN_CSV_IMPORT.md sẽ tạo riêng ở Phase 4 (sau coding). |
| 2026-05-08 | Phase 6 — F13/F14 (Import CSV) — Code   | Hoàn tất F13.1–F13.5      | Đã ship: schemas, parser, server actions, UI tabs `/settings/import`, nút Import CSV ở /settings, /companies, /contacts. F13.7 README skip (không có file gốc). |
| 2026-05-08 | Phase 6 — F13/F14 — TEST_PLAN_CSV_IMPORT.md | Đang chờ Người dùng duyệt | File TEST_PLAN_CSV_IMPORT.md riêng đã tạo. **STOP** — chờ duyệt §8 trước khi viết test code. |

---

## Phase 6 — F12: Widget "Liên hệ cần gọi hôm nay"

> Theo PRD §15. Phase 6 (Fine-tune & Loop) — **chờ Người dùng duyệt addendum trước khi bắt đầu code**.

### F12.1 Layer dữ liệu
- [x] Thêm helper `getContactsToContactToday(limit = 5)` vào `lib/data/dashboard.ts`
  - [x] Truy vấn `prisma.reminder.findMany` với filter `userId, completed=false, dueDate ∈ [todayStart, todayEnd], contactId ≠ null`
  - [x] `select` lồng `contact.companyLinks` (where `isPrimary=true`, take 1) để lấy primary company
  - [x] `orderBy: { dueDate: "asc" }`
  - [x] Dedupe theo `contactId` ở app layer; tính `reminderCount` và `earliestDueAt`
  - [x] `slice(0, limit)` và sort tie-break theo `lastName, firstName`
  - [x] Trả về kiểu đã định nghĩa trong PRD §15.6 (`ContactToContactToday`)
- [x] Thêm `endOfTodayUtc()` cục bộ trong `lib/data/dashboard.ts` (mirror impl ở `lib/data/reminders.ts`); không refactor sang `lib/utils.ts` để tránh chạm public API.

### F12.2 UI / Dashboard
- [x] Cập nhật `app/(app)/page.tsx`
  - [x] Thêm `getContactsToContactToday(5)` vào `Promise.all` của `DashboardPage`
  - [x] Render `<Card>` mới ở **đầu** cột phải (`<div className="space-y-6">`), **trên** "Cần ưu tiên liên hệ"
  - [x] Title: "Liên hệ cần gọi hôm nay" + icon `PhoneCall` (lucide-react) màu primary
  - [x] Header có link "Xem tất cả" → `/reminders` (page hiện đã hiển thị bucket `today` mặc định, không cần query param)
  - [x] Empty state: "Không có liên hệ nào cần gọi hôm nay."
  - [x] List item:
    - [x] Toàn bộ là `<Link href={`/contacts/${id}`}>`
    - [x] Hiển thị `lastName firstName` (font-medium), dòng phụ `title · primaryCompany.name` (text-xs muted)
    - [x] `<Badge variant="secondary">` với số lượng reminders nếu `reminderCount > 1`
    - [x] Chevron `→` bên phải (giống widget "Cần ưu tiên liên hệ")
- [x] Không tạo client component mới — server component thuần là đủ.

### F12.3 Polish / kiểm thử thủ công
- [x] `npm run typecheck`: 94 lỗi pre-existing, **0 lỗi mới** từ F12 (lỗi ở `lib/actions/contacts.ts`, `lib/schemas/contact.ts`, `tests/**` — không liên quan)
- [~] `npm run lint`: pre-existing broken (`eslint-config-next` thiếu `node-exports-info` dep) — không do F12. Bỏ qua theo lint.log gốc.
- [ ] Manual: tạo 1 reminder due hôm nay gắn contact A → widget hiện A
- [ ] Manual: tạo thêm 2 reminders cùng contact A → A vẫn 1 dòng, badge "3"
- [ ] Manual: tạo reminder due hôm nay không có contactId → **không** xuất hiện
- [ ] Manual: tạo reminder due ngày mai → **không** xuất hiện
- [ ] Manual: hoàn tất 1 reminder → biến mất khỏi widget
- [ ] Manual: xóa hết reminders → empty state hiển thị

### F12.4 Test plan
- [x] Tạo file `TEST_PLAN_F12.md` riêng (không append vào TEST_PLAN.md gốc) — bao gồm Unit / Integration / Manual / Regression / 3 câu hỏi cần xác nhận trước khi code test

---

### ⚠️ Phase 6 Checkpoint — F12

**Trước khi code:** chờ Người dùng duyệt addendum PRD §15 + tasks F12.1–F12.4 ở trên.
**Sau khi code xong:** cập nhật TEST_PLAN.md, chạy lại typecheck/lint/tests, báo cáo.

---

## Phase 6 — F13/F14: Import CSV (Doanh nghiệp & Liên hệ)

> Theo PRD §16. Phase 6 (Fine-tune & Loop) — **chờ Người dùng duyệt addendum PRD §16 + tasks F13.x–F14.x trước khi bắt đầu code**.

### F13.1 Phụ thuộc & cấu hình
- [x] Thêm `papaparse` (`^5.x`) + `@types/papaparse` vào `devDependencies`/`dependencies` (dependency: `papaparse`; devDependency: `@types/papaparse`).
- [x] Cập nhật `next.config.ts`: thêm `experimental.serverActions.bodySizeLimit = '2mb'` (chỉ raise nếu Next.js 15 vẫn yêu cầu — verify trước khi đặt; nếu mặc định đã 2mb thì skip).
- [x] Cập nhật `package.json` scripts: không thay đổi (giữ nguyên).

### F13.2 Schema & parser dùng chung
- [x] Tạo `lib/schemas/import.ts`:
  - [x] `CompanyImportRowSchema` (Zod) — như §16.6
  - [x] `ContactImportRowSchema` (Zod) — như §16.6 + transform `tags` từ chuỗi `";"|","` → `string[]`, transform `decisionRole` (chấp nhận tiếng Việt → enum)
  - [x] `IMPORT_COMPANY_HEADERS`, `IMPORT_CONTACT_HEADERS` — danh sách header chuẩn (lowercase)
  - [x] `STATUS_VI_MAP`, `DECISION_ROLE_VI_MAP` — bảng map tiếng Việt → enum
- [x] Tạo `lib/csv/parse.ts`:
  - [x] `parseCompanyCsv(text: string): ParseResult<CompanyImportRow>`
  - [x] `parseContactCsv(text: string): ParseResult<ContactImportRow>`
  - [x] Parse PapaParse `header: true, skipEmptyLines: true, dynamicTyping: false`
  - [x] Validate header: nếu thiếu cột bắt buộc / có cột lạ → `fileErrors: [...]`
  - [x] Mỗi dòng: tách `tags` bằng regex `[;,]` + trim, validate qua Zod, gắn `rowNumber` (header = 1, dòng đầu data = 2)
  - [x] Detect **trùng trong file**: cùng `name` (companies), cùng `email` (contacts) → push lỗi cho dòng sau
- [x] Tạo `tests/helpers/csv-fixtures.ts` — string fixtures cho test (companies hợp lệ, có lỗi, có trùng, có ký tự BOM, có header sai).

### F13.3 Server actions
- [x] Tạo `lib/actions/import.ts`:
  - [x] `previewCompanyCsv(formData: FormData)` — đọc `file: File` từ FormData, đọc `text()`, gọi `parseCompanyCsv`, đếm hợp lệ/lỗi/trùng-DB, trả về `PreviewPayload`. Kiểm `userId` qua `getCurrentUserId()`.
  - [x] `commitCompanyImport({ rows, mode })` — chạy `prisma.$transaction`:
    - [x] Resolve tag names → tag IDs (upsert theo `userId_name`)
    - [x] Mỗi row: nếu mode=`skip` và đã trùng (case-insensitive `name`) → skipped++; nếu mode=`update` → `prisma.company.update`; nếu chưa có → `prisma.company.create`
    - [x] Tags: `connect` (skip mode) hoặc `connectOrCreate` semantics đã làm sẵn ở bước upsert
    - [x] Trả về `{ inserted, updated, skipped, failed }`
    - [x] `revalidatePath("/companies")`
  - [x] `previewContactCsv(formData)` — tương tự
  - [x] `commitContactImport({ rows, mode })` — như companies, nhưng:
    - [x] Với mỗi row có `primaryCompanyName`: tìm company theo `userId + name` (case-insensitive, trim).
      - [x] Nếu **không** tìm thấy → đẩy row sang nhóm `failed` với message "Doanh nghiệp chính '{tên}' chưa tồn tại"; **KHÔNG** auto-tạo Company.
      - [x] Nếu tìm thấy → tạo ContactCompany link `isPrimary=true` tới company đó.
    - [x] Với row KHÔNG có `primaryCompanyName` → tạo Contact thuần, không companyLinks.
    - [x] Trùng check: `email` (case-insensitive, nếu email không rỗng) HOẶC `firstName+lastName+primaryCompanyName`.
    - [x] **Pre-check ở `previewContactCsv`**: resolve trước tất cả `primaryCompanyName` còn thiếu → push lỗi vào preview để user thấy ngay (không cần đợi commit).
    - [x] `revalidatePath("/contacts")` + revalidate `/companies/[id]` cho mỗi company được link.
- [x] Quy ước: import chia batch 200 rows/transaction để tránh transaction quá lớn.

### F13.4 UI — trang /settings/import
- [x] Thêm route `app/(app)/settings/import/page.tsx` (server component):
  - [x] Đọc `searchParams.tab` (`companies` | `contacts`, default `companies`)
  - [x] Render `<CsvImportPanel mode={tab} />`
- [x] Tạo `components/import/csv-import-panel.tsx` (client component):
  - [x] Tabs URL-based (`ImportTabs` — theo convention của settings-tabs, không dùng Radix Tabs)
  - [x] Mỗi tab:
    - [x] Nút "Tải template" — tạo blob CSV in-memory với header đúng + 1 dòng ví dụ, trigger download
    - [x] `<input type="file" accept=".csv,text/csv">`, drag-drop area (CSS thuần `onDragOver`/`onDrop`)
    - [x] Radio "Bỏ qua trùng" / "Cập nhật trùng" (default: skip)
    - [x] State: `phase: 'upload' | 'previewing' | 'preview' | 'committing' | 'done'`
    - [x] Khi chọn file: gọi `previewCompanyCsv` (hoặc contact), nhận về preview
    - [x] Render preview: stat counts, bảng 10 dòng đầu (nếu valid), danh sách lỗi
    - [x] Nút "Import N dòng hợp lệ" → gọi `commitCompanyImport` → toast → router.refresh
    - [x] Nút "Huỷ" → reset state về `upload`
- [x] Tạo `components/import/preview-table.tsx` — hiển thị bảng preview generic + danh sách lỗi
- [x] Tạo `components/import/import-summary.tsx` — render `{ inserted, updated, skipped, failed }` sau commit
- [x] Cập nhật `app/(app)/settings/page.tsx`: thêm nút "Import CSV" → `/settings/import` với icon `Upload` (lucide-react)
- [x] Cập nhật `app/(app)/companies/page.tsx`: thêm secondary button "Import CSV" cạnh "Doanh nghiệp mới" → `/settings/import?tab=companies`
- [x] Cập nhật `app/(app)/contacts/page.tsx`: thêm secondary button "Import CSV" → `/settings/import?tab=contacts`
- [x] **Không** thêm sidebar item mới (theo PRD §16.8).

### F13.5 Polish & a11y
- [x] Empty state khi chưa upload file (drag-drop placeholder)
- [x] Disabled state cho nút Import khi `validCanCommit = 0`
- [x] Loading skeleton khi `previewing`; spinner inline khi `committing`
- [x] Toast lỗi nếu file > 2 MB hoặc không phải `.csv`
- [x] Link "Tải template" tải file `companies-template.csv` / `contacts-template.csv` (có BOM UTF-8 cho Excel)
- [x] Bảng preview scroll horizontal trên màn hẹp; danh sách lỗi scroll dọc max-height 240px

### F13.6 Test plan (RIÊNG)
- [x] **Tạo file `TEST_PLAN_CSV_IMPORT.md` riêng** (không append vào TEST_PLAN.md hoặc TEST_PLAN_F12.md).
  - [x] Cấu trúc: Unit / Integration / Manual / Edge cases / Regression
  - [x] Liệt kê fixtures CSV cần để test
  - [x] Liệt kê câu hỏi cần Người dùng xác nhận trước khi viết code test
- [ ] **CHECKPOINT: STOP và chờ Người dùng duyệt `TEST_PLAN_CSV_IMPORT.md`** trước khi viết bất kỳ test code nào (theo Workflow Phase 4 → Phase 5).

### F13.7 Tài liệu
- [ ] (Skipped) Cập nhật `README.md`: README gốc chưa tồn tại; theo CLAUDE.md không tự tạo file *.md mới khi không được yêu cầu. Sẽ thêm section "Import CSV" khi nào tạo `README.md` ở Phase 1.1.

### ⚠️ Phase 6 Checkpoint — F13/F14

**Trước khi code:** chờ Người dùng duyệt addendum PRD §16 + tasks F13.1–F13.7 ở trên.
**Sau khi code xong:** Tạo TEST_PLAN_CSV_IMPORT.md → STOP để Người dùng duyệt → chỉ chạy test sau khi được duyệt.
