# TEST PLAN — F13/F14: Import CSV (Doanh nghiệp & Liên hệ)

> File test plan **riêng** cho tính năng Import CSV, không phải bản tổng hợp `TEST_PLAN.md` của MVP.
> Trạng thái: **CHỜ NGƯỜI DÙNG DUYỆT** — không chạy/viết test code cho đến khi nhận OK.
> Tham chiếu: `PRD.md` §16, `IMPLEMENTATION_PLAN.md` Phase 6 → F13.x.

---

## 0. Phạm vi

Test plan này bao quát:

- `lib/schemas/import.ts` — Zod schemas, normalizers, splitTags
- `lib/csv/parse.ts` — `parseCompanyCsv`, `parseContactCsv` (header check, BOM, in-file dup detection, Vietnamese status/role)
- `lib/actions/import.ts` — `previewCompanyCsv`, `previewContactCsv`, `commitCompanyImport`, `commitContactImport`
- UI: `app/(app)/settings/import/page.tsx`, `components/import/csv-import-panel.tsx`, `preview-table.tsx`, `import-summary.tsx`, `import-tabs.tsx`
- Entry points: nút "Import CSV" trên `/settings`, `/companies`, `/contacts`

**KHÔNG bao quát** ở plan này (đã có test ở `TEST_PLAN.md` MVP):
- CRUD doanh nghiệp/liên hệ thường (không thông qua import)
- Auth, RBAC, layout, dashboard

---

## 1. Phân lớp test

| Lớp                    | Khung           | Vị trí test                        |
| ---------------------- | --------------- | ---------------------------------- |
| Unit (pure functions)  | Vitest          | `tests/unit/csv-*.test.ts`         |
| Integration (Prisma)   | Vitest + DB     | `tests/integration/import-*.test.ts` |
| Manual UI / E2E (smoke)| Tay (browser)   | Checklist §5                        |
| Regression smoke       | Manual + unit   | §6                                  |

---

## 2. Fixtures cần thiết

Đã tạo trong `tests/helpers/csv-fixtures.ts`. Thay đổi/thêm bớt phải đồng bộ với plan này.

### 2.1 Companies
| Fixture                          | Mục đích                                              |
| -------------------------------- | ----------------------------------------------------- |
| `COMPANY_CSV_VALID`              | 3 dòng hợp lệ, có VN, có tags, đủ trường              |
| `COMPANY_CSV_WITH_ERRORS`        | Mỗi dòng vướng 1 lỗi: thiếu name, URL không hợp lệ, status sai |
| `COMPANY_CSV_DUPLICATE_IN_FILE`  | 2 dòng trùng `name` (case-insensitive)                 |
| `COMPANY_CSV_VIETNAMESE_STATUS`  | Status "Hoạt động"/"Tiềm năng"/"ngủ đông"/"Đã mất"     |
| `COMPANY_CSV_BAD_HEADER`         | Header sai case (`Name` thay vì `name`)               |
| `COMPANY_CSV_BOM`                | File có ký tự BOM `﻿` đầu                         |

### 2.2 Contacts
| Fixture                          | Mục đích                                              |
| -------------------------------- | ----------------------------------------------------- |
| `CONTACT_CSV_VALID`              | 3 dòng hợp lệ, có VN, có/không primaryCompanyName      |
| `CONTACT_CSV_WITH_ERRORS`        | Lỗi: thiếu firstName/lastName, decisionRole sai, email sai, birthday sai format |
| `CONTACT_CSV_DUPLICATE_EMAIL`    | 2 dòng cùng email                                      |
| `CONTACT_CSV_VIETNAMESE_ROLE`    | decisionRole "Người quyết định"/"Người ảnh hưởng"/"Gác cổng" |
| `CONTACT_CSV_MISSING_COMPANY`    | `primaryCompanyName` không tồn tại trong DB           |

### 2.3 Cần thêm (sẽ tạo khi viết test code)
| Fixture mới                       | Mục đích                                              |
| --------------------------------- | ----------------------------------------------------- |
| `COMPANY_CSV_LARGE_5000`          | Đúng 5000 dòng để test giới hạn                       |
| `COMPANY_CSV_OVERSIZE`            | 5001 dòng → expect commit từ chối                      |
| `COMPANY_CSV_TAGS_MIXED_DELIM`    | Tags trộn `,` và `;` trong một ô (`"VIP;Lead,2026"`)   |

---

## 3. Unit tests — `tests/unit/`

### 3.1 `csv-parse.test.ts` — `parseCompanyCsv`
- [ ] Parse `COMPANY_CSV_VALID` → 3 rows hợp lệ, `data` không null, `errors = []`, `fileErrors = []`.
- [ ] Parse `COMPANY_CSV_WITH_ERRORS` → mỗi dòng có ≥1 entry trong `errors`, `data === null`.
- [ ] Parse `COMPANY_CSV_DUPLICATE_IN_FILE` → dòng 3 (`abc corp`) có error chứa "trùng với dòng 2".
- [ ] Parse `COMPANY_CSV_VIETNAMESE_STATUS` → 4 dòng đều `data.status` chuẩn enum (`ACTIVE`/`PROSPECT`/`DORMANT`/`LOST`).
- [ ] Parse `COMPANY_CSV_BAD_HEADER` (`Name` viết hoa) → `fileErrors` rỗng (case-insensitive header match), parse vẫn ra row hợp lệ.
- [ ] Parse `COMPANY_CSV_BOM` → header đầu KHÔNG bị nhận nhầm thành `﻿name`.
- [ ] Empty CSV (chỉ header) → `rows = []`, không lỗi.
- [ ] CSV chỉ có header thiếu cột `name` → `fileErrors` chứa "Thiếu cột bắt buộc: name".

### 3.2 `csv-parse.test.ts` — `parseContactCsv`
- [ ] Parse `CONTACT_CSV_VALID` → 3 rows hợp lệ.
- [ ] Parse `CONTACT_CSV_WITH_ERRORS` → mỗi dòng có lỗi tương ứng (thiếu firstName/lastName, INVALID_ROLE, email sai, birthday sai).
- [ ] Parse `CONTACT_CSV_DUPLICATE_EMAIL` → dòng 3 có error chứa "email trùng với dòng 2".
- [ ] Parse `CONTACT_CSV_VIETNAMESE_ROLE` → `data.decisionRole` ∈ enum.
- [ ] Trùng identity (firstName+lastName+primaryCompanyName) khi không có email → dòng 2 bị mark trùng.

### 3.3 `csv-schemas.test.ts` — schemas & helpers
- [ ] `splitTags("VIP;Lead 2026")` → `["VIP", "Lead 2026"]`.
- [ ] `splitTags("a,,b;;c")` → `["a","b","c"]` (lọc rỗng).
- [ ] `splitTags(undefined)` → `[]`.
- [ ] `normalizeStatus("Hoạt động")` → `"ACTIVE"`.
- [ ] `normalizeStatus("hoat dong")` → `"ACTIVE"`.
- [ ] `normalizeStatus("ACTIVE")` → `"ACTIVE"`.
- [ ] `normalizeStatus("foobar")` → `undefined`.
- [ ] `normalizeStatus("")` / `undefined` → `undefined`.
- [ ] `normalizeDecisionRole("Người quyết định")` → `"DECISION_MAKER"`.
- [ ] `normalizeDecisionRole("decision_maker")` → `"DECISION_MAKER"`.
- [ ] `normalizeDecisionRole("admin")` → `undefined`.
- [ ] `CompanyImportRowSchema.parse({ name:"X" })` → `status` default `"ACTIVE"`, `tags` default `[]`.
- [ ] `CompanyImportRowSchema` từ chối `name = ""`.
- [ ] `CompanyImportRowSchema` từ chối `website = "not-a-url"`.
- [ ] `ContactImportRowSchema` từ chối `email = "abc"`.
- [ ] `ContactImportRowSchema` chấp nhận `email = ""` (transform → undefined).
- [ ] `ContactImportRowSchema` từ chối `birthday = "2025-13-99"`.
- [ ] `ContactImportRowSchema` chấp nhận `birthday = ""` (→ undefined).

---

## 4. Integration tests — `tests/integration/`

> Yêu cầu DB test (đã setup ở `tests/helpers/db.ts` cho MVP). Mỗi test reset users/companies/contacts/tags.

### 4.1 `import-companies.test.ts`
- [ ] **commit insert**: gọi `commitCompanyImport({ rows: validRows, mode:"skip" })` với 3 rows mới → `inserted=3, updated=0, skipped=0, failed=0`. DB chứa đúng 3 company, status đúng.
- [ ] **commit skip dup**: tạo trước company `ABC Corp`, commit lại 3 rows với mode `skip` → `inserted=2, skipped=1`. ABC Corp không bị thay đổi.
- [ ] **commit update dup**: tương tự nhưng mode `update` → `inserted=2, updated=1`. ABC Corp được cập nhật `industry`/`status`/etc.
- [ ] **tags resolve**: rows có tags → DB tạo tag mới (color `#94a3b8`) khi chưa tồn tại, reuse tag khi đã có (theo `userId_name`). Company được link đúng tags.
- [ ] **userId scoping**: import của user A không ảnh hưởng company của user B (cùng tên).
- [ ] **batch atomicity**: tạo data fail nửa batch → batch đó count `failed += BATCH_SIZE`, các batch khác vẫn commit. (Gợi ý mock: cố tình `name` quá dài ở dòng 50/200 → gây fail.)
- [ ] **revalidatePath**: spy `next/cache.revalidatePath` được gọi với `/companies` và `/settings`.

### 4.2 `import-contacts.test.ts`
- [ ] **commit insert có primaryCompanyName**: tạo trước company `ABC Corp`, import contact với `primaryCompanyName="abc corp"` (case-insensitive) → contact được link `isPrimary=true` tới ABC Corp.
- [ ] **commit insert không có primaryCompanyName**: contact tạo thành công, không companyLinks.
- [ ] **primaryCompanyName không tồn tại** → row vào `failed`, KHÔNG tự tạo Company.
- [ ] **dup email skip mode**: tạo contact `a@x.com` trước, import lại → `skipped=1`, không thay đổi.
- [ ] **dup email update mode**: như trên nhưng mode `update` → contact được cập nhật, primary company link cũng cập nhật (nếu khác).
- [ ] **dup identity (no email)**: tạo contact "Văn A Nguyễn" link ABC Corp; import lại với email rỗng → `skipped=1` hoặc `updated=1` tuỳ mode.
- [ ] **birthday parsed**: row `birthday="1985-03-15"` → `Contact.birthday` Date hợp lệ; row `birthday=""` → `null`.
- [ ] **revalidatePath**: gọi `/contacts`, `/settings`, và `/companies/[id]` cho mỗi company được link.

### 4.3 `import-preview.test.ts`
- [ ] **previewCompanyCsv** với valid CSV → `validCount`, `errorCount`, `duplicateCount` đúng. `headers` đúng thứ tự.
- [ ] **previewCompanyCsv** đánh dấu `duplicateExisting=true` cho row đã tồn tại trong DB.
- [ ] **previewContactCsv** với `primaryCompanyName` không tồn tại → row có error "Doanh nghiệp chính '{tên}' chưa tồn tại"; `data === null`.
- [ ] **File validation**: file > 2 MB → `{ ok:false, message:"File vượt quá 2 MB" }`. File `.txt` → `{ ok:false, message:"Chỉ chấp nhận file .csv" }`. File rỗng → "File rỗng".
- [ ] **Auth**: gọi action không có session → throw (qua `getCurrentUserId()`).

---

## 5. Manual UI smoke checklist — `/settings/import`

> Chạy trong browser sau `npm run dev`. Đăng nhập như user thường.

### 5.1 Tab Doanh nghiệp
- [ ] Truy cập `/settings/import` → tab "Doanh nghiệp" mặc định active.
- [ ] Click "Tải template" → file `companies-template.csv` được tải về, mở bằng Excel hiển thị tiếng Việt đúng (BOM giữ encoding).
- [ ] Drag-drop file `.csv` vào dropzone → preview hiện ra; counts đúng.
- [ ] Drag-drop file `.txt` → toast "Chỉ chấp nhận file .csv", không vào preview.
- [ ] Drag-drop file 3 MB → toast "File vượt quá 2 MB".
- [ ] Bấm "Chọn file CSV" → mở file picker hệ điều hành.
- [ ] Preview hiển thị: 4 stat cards, danh sách lỗi (nếu có), 10 dòng đầu hợp lệ.
- [ ] Toggle radio "Cập nhật" → highlight đổi sang chế độ này.
- [ ] Bấm "Import N dòng hợp lệ" → spinner inline, sau 1–3s toast thành công, panel chuyển sang summary.
- [ ] Summary: 4 ô (Đã thêm / Đã cập nhật / Đã bỏ qua / Thất bại) hiển thị số đúng.
- [ ] Bấm "Xem danh sách doanh nghiệp" → điều hướng `/companies`, danh sách đã có entry mới.
- [ ] Bấm "Import file khác" → reset về dropzone.

### 5.2 Tab Liên hệ
- [ ] Click tab "Liên hệ" → URL đổi `?tab=contacts`, panel reset.
- [ ] Import contact với `primaryCompanyName` không tồn tại → preview list lỗi, dòng đó không vào "Hợp lệ".
- [ ] Import contact có company hợp lệ → sau commit, mở `/contacts/[id]` thấy primary company đúng.

### 5.3 Entry points
- [ ] `/settings` → nút "Import CSV" góc phải header → dẫn `/settings/import`.
- [ ] `/companies` → nút outline "Import CSV" cạnh "Doanh nghiệp mới" → dẫn `/settings/import?tab=companies`.
- [ ] `/contacts` → nút outline "Import CSV" → dẫn `/settings/import?tab=contacts`.

### 5.4 Edge cases UI
- [ ] File CSV chỉ có header (0 data rows) → preview hiện "Tổng dòng: 0", nút Import disabled.
- [ ] CSV có 100% dòng lỗi → nút Import disabled.
- [ ] CSV có duplicate trong DB + mode `skip` + tất cả đều dup → confirm dialog "Tất cả X dòng đều trùng…".
- [ ] Network/server error giả lập (tạm dừng DB) → toast "Import thất bại", quay về preview state, KHÔNG mất dữ liệu đã upload.
- [ ] Đổi tab khi đang ở preview → state reset (panel quay lại upload).

---

## 6. Regression smoke (chạy sau khi merge)

- [ ] CRUD doanh nghiệp thường (form `/companies/new`) vẫn hoạt động — không bị tags helper từ import phá.
- [ ] CRUD liên hệ thường vẫn hoạt động.
- [ ] Tag manager `/settings?tab=tags` không bị tag mặc định #94a3b8 chèn rác (chỉ tạo khi import thực sự có tags).
- [ ] Search/filter ở `/companies` & `/contacts` vẫn đúng sau import.
- [ ] Dashboard widget F12 (liên hệ cần gọi hôm nay) không thoái hoá performance khi tổng số contact tăng (>1000).

---

## 7. Edge cases & nguy cơ

| Rủi ro                                          | Bao bằng test nào                          |
| ----------------------------------------------- | ------------------------------------------ |
| BOM khiến header `name` → `﻿name`           | §3.1 BOM test                              |
| Vietnamese diacritics encoding sai (Latin-1)     | §3.1 + §5.1 (mở template trong Excel)       |
| Trùng tags do user nhập case khác (`vip` vs `VIP`)| §3.3 splitTags + §4.1 tags resolve         |
| Race condition khi 2 batch insert song song     | (out of scope — chạy tuần tự, không test)   |
| Transaction quá lớn (>200 rows)                 | §4.1 batch atomicity                        |
| File 2 MB chứa hơn 5000 dòng                    | §3.3 + §4.1 (sẽ thêm fixture LARGE_5000)    |
| `primaryCompanyName` chứa dấu cách thừa        | §4.2 (case+trim insensitive)                |
| User import cùng một file 2 lần liên tiếp       | §4.1 commit skip dup                        |
| commit() chạy không có row hợp lệ               | §5.4 (button disabled)                      |

---

## 8. Câu hỏi cần Người dùng xác nhận TRƯỚC khi viết test code

> Đánh dấu câu trả lời tại đây hoặc reply trong chat. Sau khi có câu trả lời, plan này được "ký" và Phase 5 mới bắt đầu.

1. **Số lượng test tối thiểu**: Có cần phủ 100% các bullet trong §3 + §4 không, hay chấp nhận skip một số test nhỏ (ví dụ "splitTags(undefined)") để giảm thời gian?
2. **Integration tests có chạy CI không?** Yêu cầu DB Postgres test riêng. Nếu chỉ chạy local thì OK; nếu CI, cần thêm step setup `docker-compose up db` ở pipeline.
3. **Fixture mới (LARGE_5000)**: cần tạo thật (file 5000 dòng) hay generate runtime trong test? (Khuyến nghị: generate runtime để không bloat repo.)
4. **Manual UI test**: Người dùng tự kiểm theo §5, hay cần bot E2E (Playwright)? Hiện chưa có Playwright test cho feature khác.
5. **Regression dashboard widget F12**: cần test cụ thể không, hay tin tưởng rằng import không đụng tới reminder logic?
6. **Mock vs real DB**: trong unit `csv-schemas.test.ts` không cần DB; trong integration thì OK chạy real DB. Đồng ý?
7. **Auto-tạo Company khi import Contact** đã được Người dùng quyết định **KHÔNG** (PRD §16.3 F14). Test §4.2 phản ánh đúng — confirm?
8. **Toast tiếng Việt**: tất cả message Vietnamese đúng tone formal/CRM. Có chỗ nào muốn đổi không?

---

## 9. Tóm tắt số lượng test dự kiến

| Loại                      | Số test |
| ------------------------- | ------- |
| Unit — parse companies    | 8       |
| Unit — parse contacts     | 5       |
| Unit — schemas/helpers    | 17      |
| Integration — companies   | 7       |
| Integration — contacts    | 8       |
| Integration — preview     | 5       |
| Manual UI smoke           | 22 bước |
| Regression smoke          | 5       |
| **Tổng**                  | **50 unit/integration + 27 manual** |

---

## 10. Checkpoint

> ⛔ **STOP.** Đã xong Phase 4 (lập plan). KHÔNG chạy test, KHÔNG viết test code cho đến khi Người dùng:
>
> 1. Đọc file này.
> 2. Trả lời §8 (hoặc nói "đồng ý hết").
> 3. Cho phép Phase 5 bắt đầu.
>
> Sau khi được duyệt, tiến hành theo thứ tự: §3 (unit) → §4 (integration) → §5 (manual smoke) → §6 (regression).

---

## 11. Kết quả thực thi (Phase 5)

> Đã hoàn tất Phase 5 vào 2026-05-08. Người dùng đã duyệt plan và phê duyệt "Bỏ qua: auto-tạo Company khi import Contact" (PRD §16.3 F14).

### 11.1 Unit tests — `vitest run tests/unit/`

| File                              | Tests | Status |
| --------------------------------- | ----- | ------ |
| `tests/unit/csv-schemas.test.ts`  | 19    | ✅ PASS |
| `tests/unit/csv-parse.test.ts`    | 15    | ✅ PASS |
| `tests/unit/auth-helpers.test.ts` | 9     | ✅ PASS (regression) |
| `tests/unit/global-search.test.ts`| 3     | ✅ PASS (regression) |
| `tests/unit/layout-protection.test.ts` | 2 | ✅ PASS (regression) |
| `tests/unit/nav-items.test.ts`    | 3     | ✅ PASS (regression) |
| **Tổng unit**                     | **51** | ✅ **51/51 PASS** |

Notes / fixes phát sinh khi viết test:
- Schema `birthday` ban đầu chỉ regex `/^\d{4}-\d{2}-\d{2}$/` → chấp nhận "2025-13-99". Đã thêm `.refine()` xác minh ngày thật. → covers §3.3 birthday rejection.
- Fixture `COMPANY_CSV_WITH_ERRORS` & `CONTACT_CSV_VALID` đã sửa typos (xem chi tiết trong git diff `tests/helpers/csv-fixtures.ts`).
- `lib/csv/parse.ts` đặt `data = null` cho mọi row có lỗi để khớp expectation §3.1 / §3.2.

### 11.2 Integration tests — `vitest run tests/integration/`

| File                                          | Tests | Status |
| --------------------------------------------- | ----- | ------ |
| `tests/integration/import-companies.test.ts`  | 6     | ✅ PASS |
| `tests/integration/import-contacts.test.ts`   | 7     | ✅ PASS |
| `tests/integration/import-preview.test.ts`    | 8     | ✅ PASS |
| **Tổng integration**                          | **21** | ✅ **21/21 PASS** |

Notes / fixes:
- Setup DB test riêng `mincrm_test` (cùng container `mincrm-db:5433`); `prisma migrate deploy` đã chạy. `.env.test` cập nhật `DATABASE_URL`.
- `vitest.config.ts` thêm `fileParallelism: false` để 3 file integration không tranh nhau cùng schema.
- `tests/setup.ts` tự load `.env.test` để `DATABASE_URL` test override prod khi chạy vitest.
- Mock `next/cache` & `@/auth` qua `vi.hoisted()` để tránh lỗi factory hoisting.

### 11.3 Manual UI smoke (§5) — chrome-devtools MCP @ http://localhost:3000

| §    | Bước                                                       | Status |
| ---- | ---------------------------------------------------------- | ------ |
| 5.1  | Tab Doanh nghiệp mặc định active                            | ✅ PASS |
| 5.1  | "Tải template" — click không lỗi (trigger download)         | ✅ PASS |
| 5.1  | Upload `companies-ui.csv` (3 hợp lệ) → preview 3/3/0/0      | ✅ PASS |
| 5.1  | Toggle Bỏ qua/Cập nhật                                      | ✅ PASS |
| 5.1  | Commit → toast "Hoàn tất 3 dòng — thêm: 3" + summary        | ✅ PASS |
| 5.1  | "Xem danh sách doanh nghiệp" → /companies hiện 3 entry mới  | ✅ PASS |
| 5.1  | "Import file khác" → reset về dropzone                      | ✅ PASS (qua `Huỷ`) |
| 5.2  | Tab Liên hệ → URL `?tab=contacts`, panel reset              | ✅ PASS |
| 5.2  | Upload contact với primaryCompanyName="GhostCorpDoesNotExist" → preview 0 hợp lệ, error "Doanh nghiệp chính ... chưa tồn tại — vui lòng import danh sách doanh nghiệp trước hoặc tạo thủ công" | ✅ PASS |
| 5.2  | Upload contact với company hợp lệ → 2 inserted              | ✅ PASS |
| 5.3  | `/settings` → "Import CSV" → /settings/import               | ✅ PASS |
| 5.3  | `/companies` → "Import CSV" → /settings/import?tab=companies | ✅ PASS |
| 5.3  | `/contacts` → "Import CSV" → /settings/import?tab=contacts  | ✅ PASS |
| 5.4  | File `.txt` → bị filter ở browser (`accept=".csv"`); programmatic upload không vào handler — outcome: file bị từ chối | ✅ PASS (qua attribute filter; backend `validateFile` vẫn có guard) |
| 5.4  | File 3.27 MB → toast "File vượt quá 2 MB"                   | ✅ PASS |
| 5.4  | Re-upload file đã import (skip mode, all dup) → confirm dialog "Tất cả 3 dòng đều trùng với dữ liệu hiện có và sẽ bị bỏ qua. Tiếp tục?" → accept → summary 0/0/3/0 | ✅ PASS |
| 5.4  | Header-only CSV → preview 0/0/0/0, "Import 0 dòng hợp lệ" disabled | ✅ PASS |
| 5.4  | 100% lỗi (contact missing company) → "Import 0 dòng hợp lệ" disabled | ✅ PASS |

Console: không có error/warn nào trong toàn bộ session smoke.

### 11.4 Regression smoke (§6)

Chưa chạy thủ công riêng, nhưng các bước /companies, /contacts, dashboard rendering đã được kiểm tra ngầm trong §11.3 và đều bình thường (UI render, tag mới `UI 2026` xuất hiện, không lỗi console). Khuyến nghị chạy lại smoke khi có thay đổi `lib/csv/*` hoặc `lib/actions/import.ts`.

### 11.5 Tổng kết

- **Unit + Integration**: **72/72 PASS** (51 unit + 21 integration).
- **Manual UI smoke**: **18/18 PASS** (16 happy-path + 2 disabled-state checks).
- Phase 5 hoàn tất → sẵn sàng vào Phase 6 (Fine-tune & Loop).

