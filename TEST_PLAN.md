# Kế hoạch Kiểm thử — MinCRM (Phase 1 → Phase 5)

> Mục tiêu: kiểm thử toàn bộ những gì đã triển khai từ Phase 1 (Setup & Auth) tới Phase 5 (Contacts). Module Phase 6+ (Interactions, Reminders, Deals, Dashboard, Tìm kiếm toàn cục) **không** thuộc phạm vi.
>
> Các phụ thuộc cần có trước khi bắt đầu: `npm install`, `docker-compose up -d db pgadmin`, `npm run db:migrate`, `npm run db:seed:admin`. Tất cả test sẽ chạy trên một database Postgres riêng (xem mục "Môi trường test" bên dưới).
>
> Quy ước:
> - **Unit** — kiểm tra một hàm thuần / một module riêng (Vitest).
> - **Integration** — kiểm tra server action + Prisma + database thật (Vitest + transaction rollback).
> - **E2E** — chạy app thật trên trình duyệt (Playwright).
> - **Manual** — kịch bản người dùng cần mắt người xác nhận (Chrome DevTools MCP / nhân viên QA).

---

## 0. Môi trường test

### 0.1 Setup
- [ ] Tạo `.env.test` trỏ tới một database test riêng (`mincrm_test`)
- [ ] Thêm script `db:test:reset` chạy `prisma migrate reset --force --schema prisma/schema.prisma`
- [ ] Tạo `vitest.config.ts` với `testTimeout: 10000`, alias `@/*` khớp `tsconfig.json`
- [ ] Tạo `tests/helpers/db.ts` — `resetDb()` truncate tất cả các bảng giữa các test
- [ ] Tạo `tests/helpers/auth.ts` — `mockSession(userId)` để bypass `getCurrentUserId()` trong test
- [ ] Tạo `tests/helpers/factories.ts` — `makeUser`, `makeCompany`, `makeContact`, `makeTag` (sinh dữ liệu hợp lệ tối thiểu)
- [ ] Cài Playwright: `npx playwright install --with-deps chromium`
- [ ] Tạo `playwright.config.ts` với `webServer: npm run dev`, `baseURL: http://localhost:3000`

### 0.2 Smoke baseline
- [ ] **Build** `npm run build` — phải pass không có lỗi TypeScript
- [ ] **Lint** `npm run lint` — không có error (warning được phép)
- [ ] **Prisma** `npx prisma validate` — schema hợp lệ
- [ ] **Migrate** `npm run db:migrate` trên DB sạch — tạo đầy đủ các bảng `User`, `Tag`, `Company`, `Contact`, `ContactCompany`, `Interaction`, `Reminder`, `Deal`, `_CompanyTags`, `_ContactTags`

---

## 1. Phase 1 — Setup & Auth

### 1.1 Unit — Auth helpers
- [ ] `auth.ts → getCurrentUserId()` — ném `Error("UNAUTHENTICATED")` khi không có session
- [ ] `auth.ts → getCurrentUserId()` — trả `userId` khi `auth()` trả session hợp lệ
- [ ] `auth.config.ts → authorize()` — trả `null` khi email không tồn tại
- [ ] `auth.config.ts → authorize()` — trả `null` khi password sai (bcrypt mismatch)
- [ ] `auth.config.ts → authorize()` — trả user object khi credentials đúng
- [ ] `auth.config.ts` — Zod parse credentials reject nếu email rỗng / password < 1 ký tự

### 1.2 Unit — Login schema
- [ ] `lib/actions/auth.ts → loginAction` — reject input không hợp lệ với `fieldErrors`
- [ ] `lib/actions/auth.ts → loginAction` — bắt `AuthError` → trả `"Email hoặc mật khẩu không đúng"`
- [ ] `lib/actions/auth.ts → loginAction` — thành công với credentials hợp lệ (mock `signIn`)

### 1.3 Integration — Seed admin
- [ ] `scripts/seed-admin.ts` — tạo user mới khi DB rỗng
- [ ] `scripts/seed-admin.ts` — không trùng lặp khi chạy lần 2 (idempotent)
- [ ] `scripts/seed-admin.ts` — `passwordHash` được hash bằng bcrypt (verify được với `bcrypt.compare`)
- [ ] `scripts/seed-admin.ts` — fail rõ ràng khi thiếu `ADMIN_EMAIL` / `ADMIN_PASSWORD`

### 1.4 E2E — Login flow
- [ ] Truy cập `/companies` khi chưa đăng nhập → redirect về `/login` (middleware)
- [ ] Submit form `/login` với credentials sai → toast lỗi "Email hoặc mật khẩu không đúng"
- [ ] Submit form `/login` với credentials đúng → redirect về `/` (callbackUrl mặc định)
- [ ] Sau đăng nhập, refresh trang → vẫn giữ session (JWT cookie HTTP-only)
- [ ] Click "Đăng xuất" trong dropdown user → redirect về `/login`, session bị xóa

---

## 2. Phase 2 — App Shell & Layout

### 2.1 Unit — Navigation
- [ ] `components/layout/nav-items.ts` — danh sách `NAV_ITEMS` đúng thứ tự PRD: Dashboard, Doanh nghiệp, Liên hệ, Tương tác, Nhắc nhở, Settings
- [ ] `components/layout/sidebar.tsx` — highlight item đúng dựa trên `usePathname()` (test `/companies` → "Doanh nghiệp" active; `/companies/123` cũng active)
- [ ] `components/layout/sidebar.tsx` — gọi `onNavigate()` khi click (cho mobile drawer close)

### 2.2 Unit — Search action
- [ ] `lib/actions/search.ts → globalSearch("")` — trả 3 mảng rỗng
- [ ] `lib/actions/search.ts → globalSearch("acme")` — query 3 bảng `Company`, `Contact`, `Interaction` với `mode: "insensitive"`
- [ ] `lib/actions/search.ts → globalSearch` — chỉ trả kết quả của `userId` hiện tại (cách-ly multi-user)

### 2.3 Integration — Layout protection
- [ ] `app/(app)/layout.tsx` — chưa có session → redirect `/login`
- [ ] `app/(app)/layout.tsx` — có session → render children

### 2.4 E2E — Shell tương tác
- [ ] Sidebar items ở desktop (≥ md) — click chuyển trang, item active đổi màu
- [ ] Top bar mobile (< md) — click hamburger mở Sheet drawer chứa sidebar
- [ ] Top bar — click avatar → DropdownMenu mở với tên user, theme menu (Sáng/Tối/Theo hệ thống), Đăng xuất
- [ ] Theme menu — chọn "Tối" → `<html class="dark">`; chọn "Sáng" → bỏ class; chọn "Theo hệ thống" → khớp `prefers-color-scheme`
- [ ] Toaster — sau khi tạo company / tag / contact → thấy sonner toast (góc trên phải)

### 2.5 E2E — Command palette
- [ ] Phím tắt `Ctrl+K` (Win) / `⌘K` (Mac) ở mọi route trong `(app)` → mở dialog
- [ ] Click nút "Tìm kiếm" trên top bar → mở dialog
- [ ] Gõ "ac" trong input → debounce 200ms → fetch `globalSearch` → hiển thị 3 nhóm: Doanh nghiệp, Liên hệ, Tương tác
- [ ] Click result company → navigate `/companies/:id` + dialog đóng
- [ ] Click result contact → navigate `/contacts/:id` + dialog đóng
- [ ] Phím `Esc` đóng dialog
- [ ] Khi không có kết quả → hiện empty state "Không tìm thấy"

---

## 3. Phase 3 — Tags Module

### 3.1 Unit — Schema
- [ ] `TagUpsertSchema` — accept `#fff`, `#ffffff`, `#0aF`, `#ABCDEF`
- [ ] `TagUpsertSchema` — reject `red`, `rgb(0,0,0)`, `#fffff`, `#`, không có `#`
- [ ] `TagUpsertSchema` — `name` trim & require min 1, max 40
- [ ] `getContrastingTextColor("#000000")` → trả mã trắng; `("#ffffff")` → trả mã đen; ngưỡng luminance đúng

### 3.2 Integration — Server actions
- [ ] `upsertTag` — tạo tag mới, gắn `userId` của session
- [ ] `upsertTag` — update tag hiện có khi truyền `id`
- [ ] `upsertTag` — bắt `P2002` (unique violation) → trả `"Tên tag đã tồn tại"`
- [ ] `upsertTag` — không thể update tag thuộc user khác (404)
- [ ] `deleteTag` — không thể xóa tag thuộc user khác
- [ ] `deleteTag` — disconnect khỏi tất cả `_CompanyTags`/`_ContactTags` rồi xóa
- [ ] `listTags` — trả `_count.companies` & `_count.contacts` chính xác
- [ ] `searchTags("hot")` — case-insensitive, scope theo `userId`

### 3.3 E2E — Tag picker
- [ ] Mở form Company → click "Tags" combobox → list tags hiện có
- [ ] Gõ tên chưa tồn tại + Enter → tạo mới ngay (qua `upsertTag`) → tag xuất hiện trong picker
- [ ] Click tag để toggle add/remove
- [ ] Click "x" trên `TagPill` → remove khỏi state
- [ ] Submit form → tag được lưu vào `_CompanyTags`

### 3.4 E2E — Tag manager (Settings)
- [ ] `/settings` → click "Tag mới" → Dialog mở
- [ ] Chọn 1 trong 9 PRESET_COLORS → preview pill đổi màu
- [ ] Submit "Tạo" → tag xuất hiện trong list
- [ ] Click tag → Dialog edit, đổi tên + màu → "Lưu" → list update
- [ ] Click "Xóa" → confirm dialog → xóa, list giảm 1
- [ ] Cố tạo trùng tên → toast "Tên tag đã tồn tại"

---

## 4. Phase 4 — Companies Module

### 4.1 Unit — Schema
- [ ] `CompanyCreateSchema` — `name` required & trim, max 200
- [ ] `CompanyCreateSchema` — `status` default `"ACTIVE"`, accept tất cả 4 giá trị
- [ ] `CompanyCreateSchema` — `optionalUrl("")` → `undefined`; `optionalUrl("not-a-url")` → reject
- [ ] `CompanyCreateSchema` — `optionalString("")` → `undefined`
- [ ] `CompanyUpdateSchema` — bắt buộc `id` cuid

### 4.2 Integration — Server actions
- [ ] `createCompany` — tạo company kèm tags (`{ connect: [...] }`)
- [ ] `createCompany` — `ensureTagsBelongToUser` reject tag id thuộc user khác
- [ ] `createCompany` — gọi `revalidatePath("/companies")`
- [ ] `updateCompany` — `tags: { set: [...] }` thay thế toàn bộ tag list
- [ ] `updateCompany` — không thể update company thuộc user khác → `"Không tìm thấy doanh nghiệp"`
- [ ] `archiveCompany` / `unarchiveCompany` — set `archivedAt` đúng
- [ ] `archiveCompany` — không xóa cứng, các quan hệ vẫn còn

### 4.3 Integration — Data layer
- [ ] `listCompanies({ search: "ac", ... })` — match trên `name` + `industry` + tag name (`mode: "insensitive"`)
- [ ] `listCompanies({ status: "PROSPECT" })` — chỉ trả company đúng status
- [ ] `listCompanies({ industry: "SaaS" })` — exact match
- [ ] `listCompanies({ archived: true })` — chỉ trả company có `archivedAt != null`
- [ ] `listCompanies` — phân trang đúng: `total` chính xác, `(page-1)*pageSize` skip
- [ ] `listCompanies({ sort: "lastContact" })` — order theo `interactions[0].occurredAt desc`, NULL cuối
- [ ] `listCompanies` — trả `contactCount` đúng (count `contactLinks`)
- [ ] `getCompanyById` — load tags, contactLinks, interactions (limit 20), reminders
- [ ] `listIndustriesForUser` — distinct, scope theo `userId`, loại bỏ NULL

### 4.4 E2E — Companies CRUD
- [ ] `/companies` empty state hiển thị CTA "Thêm doanh nghiệp" khi chưa có data
- [ ] Click "Doanh nghiệp mới" → form trống, autoFocus vào "Tên"
- [ ] Submit form thiếu name → field error "Tên là bắt buộc"
- [ ] Submit website không hợp lệ → field error
- [ ] Submit thành công → toast "Đã tạo doanh nghiệp" → redirect `/companies/:id`
- [ ] Click "Sửa" trên detail → form pre-fill đầy đủ kể cả tags
- [ ] Đổi name + status + add tag → "Lưu thay đổi" → detail page update
- [ ] Click "Lưu trữ" → confirm → company biến mất khỏi `/companies` (do filter mặc định `archived: false`)

### 4.5 E2E — Filter & pagination
- [ ] `/companies?q=acme` — chỉ hiện kết quả khớp
- [ ] Gõ vào search input → URL params update sau debounce, không reload toàn bộ
- [ ] Đổi filter status → URL `status=PROSPECT`, danh sách filter
- [ ] "Xóa filter" — về `/companies`
- [ ] Tạo > 20 company → pagination "Trước/Sau" hoạt động, đúng tổng trang

### 4.6 E2E — Detail page
- [ ] Header hiển thị: name, status badge, archived badge nếu có, industry, website (clickable), phone, address, tags
- [ ] Section "Decision-makers" — sort isPrimary trước, primary có icon ⭐
- [ ] Click contact name → navigate `/contacts/:id`
- [ ] Section "Timeline tương tác" — empty khi chưa có interactions; render đúng khi có
- [ ] Section "Ghi chú" — render markdown đa dòng
- [ ] Section "Nhắc nhở mở" — chỉ hiện reminder `completed = false`

---

## 5. Phase 5 — Contacts Module

### 5.1 Unit — Schema
- [ ] `ContactCreateSchema` — `firstName`/`lastName` required, max 80
- [ ] `ContactCreateSchema` — `decisionRole` accept 5 enum + literal "" (transform `undefined`)
- [ ] `ContactCreateSchema` — `optionalEmail` reject "abc", accept "" → `undefined`
- [ ] `ContactCreateSchema` — `optionalDate` accept "2025-01-15", reject "15/01/2025"
- [ ] `CompanyLinkSchema` — companyId phải là cuid hợp lệ
- [ ] `refinePrimary` — `companyLinks` rỗng → pass
- [ ] `refinePrimary` — 1 link không primary → ERROR "Phải có ít nhất một công ty được đánh dấu primary"
- [ ] `refinePrimary` — 2 link cùng primary → ERROR "Chỉ được chọn một công ty làm primary"
- [ ] `refinePrimary` — 2 link cùng companyId → ERROR "Công ty đã được liên kết" trên link thứ 2
- [ ] `refinePrimary` — 3 link, 1 primary → pass
- [ ] `ContactUpdateSchema` — extend với `id`, vẫn áp `refinePrimary`

### 5.2 Integration — Server actions
- [ ] `createContact` — tạo contact + tags + companyLinks trong cùng transaction-like flow
- [ ] `createContact` — `ensureCompaniesBelongToUser` reject companyId thuộc user khác
- [ ] `createContact` — `ensureTagsBelongToUser` reject tag thuộc user khác
- [ ] `createContact` — `parseDate` xử lý `birthday`/`startDate` thành Date UTC, `""` → `null`
- [ ] `createContact` — revalidate `/contacts` + `/companies/:id` cho mỗi link
- [ ] `updateContact` — transaction xóa **tất cả** `ContactCompany` cũ rồi tạo mới (verify bằng `prisma.contactCompany.findMany`)
- [ ] `updateContact` — `tags: { set: [...] }` thay thế đầy đủ
- [ ] `updateContact` — revalidate cả company cũ lẫn company mới (union set)
- [ ] `archiveContact` / `unarchiveContact` — set/clear `archivedAt`
- [ ] `linkContactToCompany` với `isPrimary: true` — `updateMany` clear primary của các link khác trước, sau đó upsert link mới
- [ ] `linkContactToCompany` — upsert: gọi 2 lần với cùng (contactId, companyId) → cập nhật, không tạo mới
- [ ] `unlinkContactFromCompany` — verify ownership qua `link.contact.userId === userId`
- [ ] `unlinkContactFromCompany` — không tìm thấy link → "Không tìm thấy liên kết"
- [ ] `setPrimaryCompanyForContact` — clear other primaries trước, set primary mới
- [ ] `setPrimaryCompanyForContact` — link không tồn tại → "Không tìm thấy liên kết"

### 5.3 Integration — Data layer
- [ ] `listContacts({ search: "nguyen" })` — match firstName/lastName/email/title + tên company qua `companyLinks.some.company.name`
- [ ] `listContacts({ decisionRole: "DECISION_MAKER" })` — chỉ trả contact đúng role
- [ ] `listContacts({ decisionRole: "ALL" })` — không thêm where clause role
- [ ] `listContacts({ companyId })` — chỉ trả contact có `companyLinks.some.companyId`
- [ ] `listContacts({ tagIds: [...] })` — chỉ trả contact có ít nhất 1 tag trong list
- [ ] `listContacts` — sort theo `lastName asc, firstName asc`
- [ ] `listContacts` — `primaryCompany` fallback: nếu không có isPrimary → lấy link đầu tiên
- [ ] `listContacts` — `lastContactAt = interactions[0].occurredAt` hoặc `null`
- [ ] `getContactById` — `companyLinks` order `isPrimary desc`
- [ ] `getContactById` — interactions limit 20, order `occurredAt desc`
- [ ] `getContactById` — reminders chỉ trả `completed: false`, order `dueDate asc`
- [ ] `listCompaniesForPicker` — chỉ company `archivedAt: null`, scope theo `userId`, sort theo `name`

### 5.4 E2E — Contacts CRUD
- [ ] `/contacts` empty state với CTA "Thêm liên hệ"
- [ ] Click "Liên hệ mới" → form trống, autoFocus vào "Họ"
- [ ] Submit thiếu firstName/lastName → field error
- [ ] Submit email "abc" → field error "Email không hợp lệ"
- [ ] Tạo contact không có company → submit thành công, list hiển thị "—" cột công ty chính

### 5.5 E2E — Multi-company linker subform (CỐT LÕI)
- [ ] Click "Thêm công ty" → 1 hàng mới xuất hiện, **isPrimary auto-checked** (vì đầu tiên)
- [ ] Click "Thêm công ty" lần 2 → hàng thứ 2 isPrimary unchecked
- [ ] Tick checkbox primary của hàng 2 → hàng 1 auto-uncheck (chỉ 1 primary)
- [ ] Bỏ tick primary của hàng đang là primary → field giữ false; submit → Zod error "Phải có ít nhất một công ty được đánh dấu primary"
- [ ] Click "Xóa" hàng đang là primary trong khi còn hàng khác → hàng còn lại tự động trở thành primary (không vi phạm refinement)
- [ ] Chọn cùng 1 company ở 2 hàng → submit → field error "Công ty đã được liên kết" trên hàng thứ 2
- [ ] Bỏ chọn company của 1 hàng (companyId rỗng) → field error "Chọn công ty" / cuid invalid
- [ ] Submit thành công với 2 link → detail page list cả 2, sao vàng đúng hàng primary
- [ ] Edit contact → form pre-fill đầy đủ links + checkbox primary đúng

### 5.6 E2E — Filter & list
- [ ] `/contacts?q=cto` — match title "CTO"
- [ ] `/contacts?role=CHAMPION` — Select Vai trò filter, list giảm
- [ ] `/contacts?companyId=xxx` — Select Công ty filter, chỉ contact của company đó
- [ ] Combine 3 filter cùng lúc → URL chứa cả 3, kết quả intersect
- [ ] "Xóa filter" → reset về `/contacts`

### 5.7 E2E — Detail page
- [ ] Avatar fallback hiện initials đúng (`getInitials("Nguyễn", "An")` → "AN" hay "NA"?)
- [ ] Click email → mở `mailto:`
- [ ] Click phone → mở `tel:`
- [ ] Click LinkedIn → mở tab mới với rel="noreferrer"
- [ ] Birthday format `YYYY-MM-DD`
- [ ] Section "Công ty liên kết" — primary có sao vàng, click company name → `/companies/:id`
- [ ] "Lưu trữ" liên hệ → quay lại `/contacts`, contact biến mất; truy cập trực tiếp `/contacts/:id` vẫn xem được nhưng badge "Đã lưu trữ"

---

## 6. Cách-ly Multi-User (CRITICAL)

> Mọi server action / data function đều phải scope theo `userId`. Đây là lớp bảo mật chính của app.

- [ ] **User A không thấy** Companies của User B trong `listCompanies`
- [ ] **User A không thấy** Contacts của User B trong `listContacts`
- [ ] **User A không thấy** Tags của User B trong `searchTags`
- [ ] User A không thể `updateCompany` với id của User B → "Không tìm thấy"
- [ ] User A không thể `updateContact` với id của User B → "Không tìm thấy"
- [ ] User A không thể link Contact (của mình) vào Company của User B → "Một số công ty không hợp lệ"
- [ ] User A không thể gắn Tag của User B vào Contact của mình → "Một số tag không hợp lệ"
- [ ] User A không thể `unlinkContactFromCompany` với link giữa 2 entity của User B → "Không tìm thấy liên kết"
- [ ] User A không thể `setPrimaryCompanyForContact` với contactId của User B → "Không tìm thấy liên hệ"
- [ ] `globalSearch("...")` của User A — không trả result của User B

---

## 7. Edge Cases

### 7.1 Input bất thường
- [ ] Tên company chứa emoji / ký tự Unicode (tiếng Việt có dấu) → lưu & hiển thị đúng
- [ ] Notes 20.000 ký tự (cận giới hạn) → submit pass; 20.001 → reject
- [ ] LinkedIn URL có query string + fragment → pass URL validator
- [ ] Birthday `1900-01-01` & ngày tương lai → cả hai đều pass (schema không giới hạn range)
- [ ] Search query có ký tự đặc biệt regex (`%`, `_`, `\`) → không vỡ Prisma `contains`

### 7.2 Trạng thái dữ liệu
- [ ] Company có 0 contacts → detail page render đúng empty state
- [ ] Contact không có company nào → list hiển thị "—" cột Công ty chính
- [ ] Contact có 5 companyLinks → detail page list đầy đủ, scroll OK
- [ ] Contact có > 20 interactions → detail chỉ hiện 20, các tương tác cũ không ảnh hưởng
- [ ] Tag bị xóa khi đang gắn cho 100 entities → tất cả entities mất tag, không lỗi orphan

### 7.3 Concurrency
- [ ] 2 tab cùng mở edit Company → tab nào submit sau "thắng" (last-write-wins, chấp nhận cho MVP)
- [ ] Update Contact đồng thời thay companyLinks → transaction đảm bảo không có state nửa-vời (test bằng cách throw lỗi giữa transaction → toàn bộ rollback)

### 7.4 UX Edge
- [ ] Form có pending state → button disabled, hiện Loader2 spinner, người dùng không thể double-submit
- [ ] Sonner toast tự ẩn sau ~4s
- [ ] Theme dark — tất cả màu chữ trên `TagPill` (custom hex) vẫn đọc được nhờ `getContrastingTextColor`
- [ ] Sidebar mobile drawer — click 1 nav item → drawer auto-đóng (qua `onNavigate`)

---

## 8. Performance & Build

- [ ] `npm run build` — bundle size acceptable (dashboard < 500 KB JS first load)
- [ ] `listCompanies` với 1000 companies — < 200ms (test bằng `console.time` hoặc Prisma logging)
- [ ] `listContacts` với 5000 contacts → 1 user, search "ac" → < 300ms (yêu cầu index trên `Contact.firstName/lastName` qua `@@index` Prisma — kiểm tra schema)
- [ ] `globalSearch("a")` — không quá 100 results / nhóm (xác nhận có `take: 5` hoặc tương tự trong action)
- [ ] Hot reload dev — sửa file component < 2s thấy update

---

## 9. Accessibility (Manual)

- [ ] Tab qua form Company → focus order hợp lý (top → bottom, left → right)
- [ ] Submit form bằng `Enter` trong input cuối → trigger handleSubmit
- [ ] Sidebar item active có `aria-current="page"`
- [ ] Avatar fallback có `alt` / `aria-label` phù hợp
- [ ] Dialog (TagManager) — `Esc` đóng, focus trap hoạt động (radix mặc định)
- [ ] Color contrast trên `TagPill` đạt WCAG AA (verify với Lighthouse hoặc thủ công)
- [ ] Lighthouse Accessibility score >= 90 trên `/`, `/companies`, `/contacts`

---

## 10. Khu vực CHƯA test (Phạm vi loại trừ rõ ràng)

- ❌ Phase 6 — Module Interactions (chưa triển khai)
- ❌ Phase 7 — Module Reminders (chưa triển khai)
- ❌ Phase 8 — Module Deals (chưa triển khai)
- ❌ Phase 9 — Dashboard widgets (chưa triển khai)
- ❌ Phase 10 — Tìm kiếm toàn cục **nâng cao** (chỉ test smoke `globalSearch` ở mục 2)
- ❌ Backup / restore database
- ❌ Stress test > 10k records / user

---

## Test Results

| ID    | Test                                                  | Type        | Status  | Notes |
| ----- | ----------------------------------------------------- | ----------- | ------- | ----- |
| 0.1.1 | Setup `.env.test` + `db:test:reset` + Vitest config   | Setup       | PENDING |       |
| 0.2.1 | `npm run build` pass                                  | Smoke       | PENDING |       |
| 0.2.2 | `npm run lint` pass                                   | Smoke       | PENDING |       |
| 0.2.3 | `prisma migrate` tạo đủ bảng                          | Smoke       | PENDING |       |
| 1.1.x | Auth helpers (6 test)                                 | Unit        | PENDING |       |
| 1.2.x | Login schema/action (3 test)                          | Unit        | PENDING |       |
| 1.3.x | Seed admin (4 test)                                   | Integration | PENDING |       |
| 1.4.x | Login E2E flow (5 test)                               | E2E         | PENDING |       |
| 2.1.x | Navigation (3 test)                                   | Unit        | PENDING |       |
| 2.2.x | globalSearch (3 test)                                 | Unit        | PENDING |       |
| 2.3.x | Layout protection (2 test)                            | Integration | PENDING |       |
| 2.4.x | Shell tương tác (5 test)                              | E2E         | PENDING |       |
| 2.5.x | Command palette (7 test)                              | E2E         | PENDING |       |
| 3.1.x | Tag schema + getContrastingTextColor (4 test)         | Unit        | PENDING |       |
| 3.2.x | Tag server actions (8 test)                           | Integration | PENDING |       |
| 3.3.x | Tag picker (5 test)                                   | E2E         | PENDING |       |
| 3.4.x | Tag manager (6 test)                                  | E2E         | PENDING |       |
| 4.1.x | Company schema (5 test)                               | Unit        | PENDING |       |
| 4.2.x | Company server actions (7 test)                       | Integration | PENDING |       |
| 4.3.x | Company data layer (9 test)                           | Integration | PENDING |       |
| 4.4.x | Company CRUD E2E (8 test)                             | E2E         | PENDING |       |
| 4.5.x | Company filter & pagination (5 test)                  | E2E         | PENDING |       |
| 4.6.x | Company detail page (6 test)                          | E2E         | PENDING |       |
| 5.1.x | Contact schema + refinePrimary (11 test)              | Unit        | PENDING | Cốt lõi |
| 5.2.x | Contact server actions (15 test)                      | Integration | PENDING |       |
| 5.3.x | Contact data layer (13 test)                          | Integration | PENDING |       |
| 5.4.x | Contact CRUD E2E (5 test)                             | E2E         | PENDING |       |
| 5.5.x | **Multi-company linker subform** (9 test)             | E2E         | PENDING | **Cốt lõi** |
| 5.6.x | Contact filter (5 test)                               | E2E         | PENDING |       |
| 5.7.x | Contact detail (7 test)                               | E2E         | PENDING |       |
| 6.x   | Multi-user isolation (10 test)                        | Integration | PENDING | **CRITICAL** |
| 7.x   | Edge cases (16 test)                                  | Mixed       | PENDING |       |
| 8.x   | Performance (5 test)                                  | Manual      | PENDING |       |
| 9.x   | Accessibility (7 test)                                | Manual      | PENDING |       |

**Tổng:** ~205 test cases (ước lượng, chưa kể setup).

---

## Đề xuất thứ tự thực thi

1. **Day 1:** mục 0 (env) → 0.2 (build/lint/migrate) → mục 6 (multi-user) — ưu tiên top vì là lớp bảo mật.
2. **Day 2:** mục 5.1 + 5.2 (Contact schema + actions, đặc biệt `refinePrimary`) — phần phức tạp nhất.
3. **Day 3:** mục 4.2 + 4.3 (Companies) → mục 3.2 (Tags).
4. **Day 4:** mục 1 (Auth) → mục 2 (Shell smoke).
5. **Day 5:** Toàn bộ E2E (mục x.4–x.7) — yêu cầu Playwright browser.
6. **Day 6:** Edge cases + Performance + Accessibility.

---

## Câu hỏi cần Human review trước khi chạy test

- [ ] Có cần coverage tối thiểu (vd. ≥ 80% statement) không? (mặc định: không enforce, chỉ track)
- [ ] Test E2E chạy headless trên CI hay headed local?
- [ ] DB test seed admin với credentials cố định hay random per-test?
- [ ] Có cần kiểm thử i18n / chuyển ngôn ngữ EN không? (PRD chỉ nêu Vietnamese UI)
- [ ] Browser matrix: chỉ Chromium? Hay cần thêm Firefox / WebKit?

---

## ⛔ CHECKPOINT — chờ Human duyệt

Theo workflow vibe-builder, **không được chạy test** cho tới khi Human review TEST_PLAN.md này và xác nhận. Vui lòng:

1. Đọc qua các test case
2. Bổ sung / loại bỏ những phần không cần
3. Trả lời 5 câu hỏi ở mục trên
4. Khi sẵn sàng → ra hiệu để bắt đầu Phase 5 (Testing Execution)

> Lưu ý: lần triển khai trước, người dùng đã chỉ định "skip qua phase test" — nếu bạn muốn giữ quyết định đó, chỉ cần xác nhận và TEST_PLAN.md sẽ ở dạng tài liệu tham chiếu cho lần sau.
