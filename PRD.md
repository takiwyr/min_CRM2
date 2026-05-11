# Tài liệu Yêu cầu Sản phẩm — CRM Quan hệ Đơn giản

> **Trạng thái**: Bản nháp v1 (chờ Người dùng duyệt)
> **Ngày**: 2026-05-06
> **Chủ sở hữu**: xnohat@gmail.com

---

## 1. Tổng quan Sản phẩm

**Tên sản phẩm (tạm thời)**: MinCRM — một CRM Quan hệ B2B Đơn giản.

**Sản phẩm làm gì**: Một CRM cá nhân nhẹ, tự host, dùng để theo dõi quan hệ với **doanh nghiệp (companies)** và **nhân sự có quyền quyết định (decision-makers)** tại từng doanh nghiệp. Người dùng ghi log mọi tương tác (cuộc gọi, email, cuộc họp), gắn nhãn vai trò của từng liên hệ trong quá trình ra quyết định mua, và nhận nhắc nhở để theo sát trước khi mối quan hệ nguội đi.

**Vì sao tồn tại**: Các CRM phổ biến (Salesforce, HubSpot, Pipedrive) được thiết kế cho đội sales và ép người dùng đi qua các pipeline xây cho revenue ops. Sản phẩm này dành cho **một người vận hành quan hệ cá nhân** — người cần giữ ấm hàng chục mối quan hệ doanh nghiệp, nhớ ai tại mỗi doanh nghiệp có thể duyệt deal, và không bao giờ quên một lời hứa follow-up. Nó phải nhanh hơn dùng spreadsheet.

**Vấn đề được giải quyết**: Không có công cụ này, người dùng giữ dữ liệu quan hệ rải rác trên email, LinkedIn, WhatsApp và trí nhớ. Decision-makers thay đổi (đổi việc, được thăng chức), follow-ups bị bỏ sót, và người dùng mất đi các lời giới thiệu ấm. CRM này tập trung kiến thức đó vào một database riêng tư duy nhất.

---

## 2. Mục tiêu & Mục đích

**Mục tiêu chính**: Đảm bảo việc ghi log một tương tác mất **dưới 30 giây** và hiển thị đúng follow-up vào đúng thời điểm.

**Chỉ số thành công**:
- Thời gian ghi log một tương tác mới: < 30 giây
- Thời gian tìm một liên hệ: < 5 giây (theo cơ chế tìm kiếm)
- Không có nhắc nhở quá hạn nào bị bỏ qua mà không có hành động bỏ qua rõ ràng
- Mọi doanh nghiệp người dùng đang làm việc cùng đều có ít nhất một tương tác đã ghi log trong vòng 90 ngày qua (chỉ số sức khỏe hiển thị)

**Điểm khác biệt chính so với đối thủ**:
| Điểm khác biệt | Vì sao quan trọng ở đây |
| --- | --- |
| **Tự host, một người dùng** | Dữ liệu riêng tư, không bị khóa bởi SaaS, không phí theo seat |
| **Mô hình B2B-first** | `Company` hạng nhất + `Contact` đa-doanh-nghiệp (decision-maker có thể ngồi 2 ban quản trị) |
| **Gắn nhãn vai trò ra quyết định** | Mỗi liên hệ được gắn nhãn Decision Maker / Influencer / Champion / Gatekeeper / User — không chỉ là một "contact" chung chung |
| **Nhắc nhở giữ liên lạc** | Cadence mặc định cho mỗi mối quan hệ (vd. "ping mỗi 60 ngày") |
| **Không thừa thãi** | Không có marketing automation, không email campaign, không quote/invoice — chỉ có mối quan hệ |

---

## 3. Người dùng Mục tiêu

### Persona 1: Solo Business Developer (chính)
- **Mô tả**: Founder, freelance consultant, hoặc BD lead quản lý 50–300 mối quan hệ doanh nghiệp đang hoạt động.
- **Nhu cầu**: Nhớ ai là ai, ai quyết cái gì, khi nào follow up, lần cuối thảo luận chuyện gì.
- **Pain points**: Mất dấu liên hệ sau vài tháng im lặng; không nhớ ai tại doanh nghiệp có quyền ký; quên follow-up các lead ấm.

### Persona 2: Relationship-Driven Operator (phụ)
- **Mô tả**: Investor, partner-manager, hoặc người làm nghề với network là chính.
- **Nhu cầu**: Một bộ nhớ dài về mọi doanh nghiệp, mọi cuộc họp, mọi lời hứa.
- **Pain points**: Email không phải CRM; LinkedIn không phải CRM; spreadsheet không nhắc bạn follow up.

---

## 4. Tính năng & Yêu cầu

### Tính năng cốt lõi (MVP)

#### F1 — Xác thực (một người dùng)
- [ ] Đăng nhập email + mật khẩu (hash bằng bcrypt); session qua cookie HTTP-only bảo mật
- [ ] Setup lần đầu tạo tài khoản duy nhất từ biến môi trường (không có đăng ký công khai)
- **Tiêu chí chấp nhận**: Người dùng không thể truy cập bất kỳ route `/` nào nếu không có session hợp lệ; logout xóa session.

#### F2 — Quản lý Doanh nghiệp
- [ ] Tạo / đọc / cập nhật / xóa (xóa mềm qua `archivedAt`) doanh nghiệp
- [ ] Trường: `name` (bắt buộc), `industry`, `website`, `phone`, `address`, `status` (Active / Prospect / Dormant / Lost), `notes` (markdown), `tags`
- [ ] Tìm theo tên; lọc theo status, tag, industry
- [ ] Trang chi tiết doanh nghiệp hiển thị: hồ sơ, các liên hệ liên kết, timeline tương tác, nhắc nhở mở
- **Tiêu chí chấp nhận**: Người dùng có thể thêm một doanh nghiệp trong < 15s với chỉ điền `name`.

#### F3 — Quản lý Liên hệ (decision-maker)
- [ ] CRUD với các trường: `firstName`, `lastName` (bắt buộc), `title`, `decisionRole` (Decision Maker / Influencer / Champion / Gatekeeper / User), `email`, `phone`, `linkedinUrl`, `birthday`, `notes`, `tags`
- [ ] **Hỗ trợ đa-doanh-nghiệp**: một liên hệ có thể được liên kết với nhiều doanh nghiệp qua bảng join `ContactCompany`; một liên kết được đánh dấu `isPrimary`
- [ ] Tìm kiếm trên tên + email + chức danh + công ty
- [ ] Trang chi tiết liên hệ: hồ sơ, tất cả công ty liên kết (với vai trò tại từng công ty), timeline tương tác, nhắc nhở mở
- **Tiêu chí chấp nhận**: Người dùng có thể chuyển một liên hệ từ Công ty A sang Công ty B mà không mất lịch sử tương tác.

#### F4 — Ghi log Tương tác (tính năng dùng hằng ngày)
- [ ] Ghi log một tương tác với: `type` (Call / Email / Meeting / Note / Message / Event), `occurredAt`, `subject` (bắt buộc), `summary` (markdown), `nextSteps`
- [ ] Mỗi tương tác liên kết với một liên hệ HOẶC một doanh nghiệp HOẶC cả hai
- [ ] Ghi nhanh từ bất kỳ đâu (nút global "+ Log Interaction")
- [ ] Khi `nextSteps` được điền, gợi ý tạo Reminder bằng một click
- **Tiêu chí chấp nhận**: Từ dashboard, người dùng có thể ghi log một cuộc gọi trong dưới 30 giây.

#### F5 — Nhắc nhở / Follow-ups
- [ ] Tạo nhắc nhở với: `title`, `dueDate`, `notes`, liên kết tùy chọn tới liên hệ và/hoặc doanh nghiệp
- [ ] Ba góc nhìn: **Quá hạn**, **Hôm nay**, **Sắp tới (30 ngày tới)**
- [ ] Đánh dấu hoàn thành; nhắc nhở đã hoàn thành chuyển vào lịch sử
- [ ] Dashboard luôn hiển thị nhắc nhở quá hạn + hôm nay ở trên cùng
- **Tiêu chí chấp nhận**: Một nhắc nhở quá hạn hiển thị trên dashboard trong vòng 1 click sau khi đăng nhập.

#### F6 — Tags
- [ ] Tags do người dùng tự định nghĩa, scoped theo người dùng duy nhất; tái sử dụng được giữa doanh nghiệp và liên hệ
- [ ] Có màu cho mỗi tag để quét nhanh bằng mắt
- [ ] Tag picker dùng fuzzy match + tạo mới ngay tại chỗ
- **Tiêu chí chấp nhận**: Thêm một tag mới khi đang sửa liên hệ không khiến rời khỏi form.

#### F7 — Dashboard / Trang chủ
- [ ] Cards: Nhắc nhở quá hạn, Nhắc nhở hôm nay, Tương tác trong tuần, Doanh nghiệp cần chú ý (không có tương tác trong 60+ ngày), Tương tác gần đây (10 cuối)
- [ ] Nút thêm nhanh: Doanh nghiệp, Liên hệ, Tương tác, Nhắc nhở
- **Tiêu chí chấp nhận**: Dashboard load trong < 1 giây trên database 1000 doanh nghiệp / 3000 liên hệ / 10000 tương tác.

#### F8 — Tìm kiếm Toàn cục
- [ ] Phím tắt `Cmd/Ctrl+K` mở command palette tìm kiếm
- [ ] Tìm trên doanh nghiệp, liên hệ, tương tác; nhảy thẳng đến trang chi tiết
- **Tiêu chí chấp nhận**: Người dùng tìm bất kỳ liên hệ nào bằng tên một phần + Enter trong dưới 5 giây.

### Có thì tốt (Sau MVP)

- [ ] **Deals / Opportunities** với pipeline Kanban (Prospect → Qualified → Proposal → Negotiation → Won / Lost) — xem schema bên dưới để chuẩn bị tương thích về sau
- [ ] Import / export CSV
- [ ] Cấu trúc phân cấp doanh nghiệp (parent / subsidiary)
- [ ] Tích hợp email/calendar (Google, Outlook)
- [ ] Thao tác hàng loạt (bulk tag, bulk archive)
- [ ] Gợi ý bằng AI (next-best-action, tóm tắt lịch sử quan hệ) dùng `pgvector`
- [ ] Cadence giữ liên lạc cho từng liên hệ (tự nhắc mỗi N ngày)
- [ ] PWA tối ưu cho mobile

---

## 5. Luồng Người dùng

### 5.1 Luồng chính: Ghi log một tương tác (luồng dùng nhiều nhất)

```
[Dashboard] ──click "+ Log Interaction"──▶ [Modal Ghi nhanh]
                                                │
                            ┌───────────────────┴────────────────┐
                            ▼                                    ▼
                   [Chọn Liên hệ (search)]              [Chọn Doanh nghiệp (search)]
                            │                                    │
                            └───────────────┬────────────────────┘
                                            ▼
                              [Type, Date, Subject, Summary, NextSteps]
                                            │
                                  Có nextSteps? ─── Không ──▶ [Lưu] ──▶ [Dashboard]
                                            │
                                           Có
                                            ▼
                                 [Hỏi: "Tạo nhắc nhở?"]
                                            │
                                           Có
                                            ▼
                                 [Chọn ngày đến hạn]
                                            │
                                            ▼
                                 [Lưu cả hai] ──▶ [Dashboard]
```

### 5.2 Luồng: Thêm một mối quan hệ kinh doanh mới

```
[Trang Companies] ──"+ New Company"──▶ [Form: name, industry, status, tags]
                                                  │
                                                  ▼
                                         [Lưu → Trang chi tiết Company]
                                                  │
                              "+ Add decision-maker" ─┴─ "+ Log first interaction"
                                                  │
                                                  ▼
                                  [Form Contact: firstName, lastName,
                                   decisionRole, title, email, ...]
                                                  │
                                                  ▼
                              [Lưu → Quay lại trang chi tiết Company]
```

### 5.3 Luồng: Check-in buổi sáng hằng ngày

```
[Login] ──▶ [Dashboard]
              │
              ├─ Thấy "5 nhắc nhở quá hạn" ở trên cùng
              ├─ Click nhắc nhở → trang chi tiết liên hệ/doanh nghiệp
              ├─ Hành động (gọi/email bên ngoài app)
              ├─ Quay lại → Click "Log interaction" trên liên hệ
              └─ Đánh dấu nhắc nhở hoàn thành
```

---

## 6. Wireframes

### Màn hình 1: Dashboard

```
┌──────────────────────────────────────────────────────────────────┐
│  MinCRM        [⌘K Search...]              [+ New ▾]   [User ▾]  │
├──────────────────────────────────────────────────────────────────┤
│ [≡] Dashboard    │                                                │
│     Companies    │   Chào buổi sáng, xnohat 👋                    │
│     Contacts     │                                                │
│     Interactions │   ┌─────────────┐ ┌─────────────┐ ┌──────────┐│
│     Reminders    │   │ ⚠ Quá hạn   │ │ 📅 Hôm nay  │ │ 📞 Tuần  ││
│     Settings     │   │     5       │ │     3       │ │    12    ││
│                  │   └─────────────┘ └─────────────┘ └──────────┘│
│                  │                                                │
│                  │   ⚠ NHẮC NHỞ QUÁ HẠN                           │
│                  │   ┌──────────────────────────────────────────┐ │
│                  │   │ Follow up trên proposal — Acme Corp      │ │
│                  │   │ Quá hạn 3 ngày · John Doe · CEO  [Done]  │ │
│                  │   ├──────────────────────────────────────────┤ │
│                  │   │ Gửi báo giá — Beta Ltd                   │ │
│                  │   │ Quá hạn hôm qua · Mary Smith · CTO[Done] │ │
│                  │   └──────────────────────────────────────────┘ │
│                  │                                                │
│                  │   📋 TƯƠNG TÁC GẦN ĐÂY                         │
│                  │   ┌──────────────────────────────────────────┐ │
│                  │   │ 📞 Call · 2h trước · John (Acme)         │ │
│                  │   │ Thảo luận roadmap Q3...                  │ │
│                  │   ├──────────────────────────────────────────┤ │
│                  │   │ ✉ Email · hôm qua · Mary (Beta)          │ │
│                  │   └──────────────────────────────────────────┘ │
│                  │                                                │
│                  │   🌡 CẦN CHÚ Ý (không liên hệ 60+ ngày)        │
│                  │   • Gamma Inc — liên hệ cuối 78 ngày trước     │
│                  │   • Delta Co — liên hệ cuối 92 ngày trước      │
└──────────────────────────────────────────────────────────────────┘
```

### Màn hình 2: Danh sách Doanh nghiệp

```
┌──────────────────────────────────────────────────────────────────┐
│  MinCRM        [⌘K Search...]              [+ New ▾]   [User ▾]  │
├──────────────────────────────────────────────────────────────────┤
│ Companies                                          [+ New Company]│
│                                                                  │
│ [Search...] [Status ▾] [Tag ▾] [Industry ▾]   [▥ Table | ⊞ Grid]│
│                                                                  │
│ ┌─Tên───────────┬─Ngành────┬─Status──┬─Liên hệ──┬─Liên hệ cuối─┐│
│ │ Acme Corp     │ SaaS     │ Active  │   3      │ 2h trước     ││
│ │ Beta Ltd      │ FinTech  │ Active  │   1      │ Hôm qua      ││
│ │ Gamma Inc     │ Retail   │ Dormant │   2      │ 78 ngày trước││
│ │ Delta Co      │ Manufac. │ Prospect│   0      │ 92 ngày trước││
│ │ ...                                                          ││
│ └──────────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────────┘
```

### Màn hình 3: Chi tiết Doanh nghiệp

```
┌──────────────────────────────────────────────────────────────────┐
│  ← Companies / Acme Corp                          [Edit] [⋮ More]│
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│ Acme Corp                                  [+ Log Interaction]   │
│ SaaS · acme.com · Active                                         │
│ Tags: [enterprise] [warm] [+ Add tag]                            │
│                                                                  │
│ ┌─ Decision-makers ────────────────────────────────────────────┐ │
│ │  👤 John Doe          CEO          [Decision Maker] [primary]│ │
│ │  👤 Jane Smith        VP Eng       [Champion]                │ │
│ │  👤 Bob Lee           Procurement  [Gatekeeper]              │ │
│ │  [+ Add contact]                                             │ │
│ └──────────────────────────────────────────────────────────────┘ │
│                                                                  │
│ ┌─ Timeline Tương tác ─────────────────────────────────────────┐ │
│ │  📞 2h trước · Call với John · "Thảo luận roadmap Q3..."     │ │
│ │  ✉ 3 ngày trước · Email tới Jane · "Đã gửi spec kỹ thuật..." │ │
│ │  ☕ 2 tuần trước · Họp với John · "Sync hằng quý..."          │ │
│ │  [Tải thêm]                                                  │ │
│ └──────────────────────────────────────────────────────────────┘ │
│                                                                  │
│ ┌─ Nhắc nhở Mở ────────────────────────────────────────────────┐ │
│ │  ⚠ Follow up trên proposal — Quá hạn 3 ngày      [Done]      │ │
│ └──────────────────────────────────────────────────────────────┘ │
│                                                                  │
│ ┌─ Ghi chú (markdown) ─────────────────────────────────────────┐ │
│ │  Acme đang đánh giá ta so với Đối thủ X. John là...          │ │
│ └──────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

### Màn hình 4: Modal Ghi nhanh Tương tác

```
┌──────────────── Log Interaction ────────────────┐
│                                                  │
│  Type   [📞 Call ▾]                              │
│  Date   [2026-05-06  14:32]                      │
│                                                  │
│  Contact   [🔍 John Doe (Acme Corp) ✕]           │
│  Company   [🔍 Acme Corp ✕]    (tự điền)         │
│                                                  │
│  Subject*  [Thảo luận roadmap Q3                ]│
│                                                  │
│  Summary   ┌──────────────────────────────────┐  │
│            │ John nói rằng họ muốn đẩy nhanh   │  │
│            │ tiến độ...                        │  │
│            └──────────────────────────────────┘  │
│                                                  │
│  Next steps [Gửi proposal mới trước thứ Sáu     ]│
│                                                  │
│  ☑ Tạo nhắc nhở cho next steps (Đến hạn: T6)     │
│                                                  │
│  [Cancel]                          [Save] (⌘ + ⏎)│
└──────────────────────────────────────────────────┘
```

### Màn hình 5: Chi tiết Liên hệ

```
┌──────────────────────────────────────────────────────────────────┐
│  ← Contacts / John Doe                            [Edit] [⋮ More]│
├──────────────────────────────────────────────────────────────────┤
│  👤 John Doe                                  [+ Log Interaction]│
│  CEO · john@acme.com · +1 555 0100 · 🔗 LinkedIn                 │
│  Decision Role: [Decision Maker]  Tags: [warm] [+ Add]           │
│                                                                  │
│  ┌─ Companies ────────────────────────────────────────────────┐  │
│  │  Acme Corp — CEO · từ 2023 · ★ primary                     │  │
│  │  Beta Advisory — Board Member · từ 2025                    │  │
│  │  [+ Link company]                                          │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌─ Timeline Tương tác ───────────────────────────────────────┐  │
│  │  📞 2h trước · Thảo luận roadmap Q3...                     │  │
│  │  ✉ Tuần trước · Đã gửi spec kỹ thuật...                    │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  Ghi chú:                                                        │
│  - Thích giao tiếp thẳng, ghét email dài                         │
│  - Sinh nhật: 15/3                                               │
└──────────────────────────────────────────────────────────────────┘
```

### Màn hình 6: Đăng nhập

```
┌────────────────────────────────────┐
│                                    │
│           🤝  MinCRM               │
│      Bộ nhớ quan hệ của bạn        │
│                                    │
│   Email    [you@example.com    ]   │
│   Password [••••••••••••       ]   │
│                                    │
│              [ Sign in ]           │
│                                    │
└────────────────────────────────────┘
```

---

## 7. Mô hình Dữ liệu

### 7.1 Sơ đồ Quan hệ Thực thể (ERD)

```
┌─────────────┐
│    User     │   (một người dùng — nhưng schema hỗ trợ multi-tenant trong tương lai)
└──────┬──────┘
       │ 1
       │
       │ N        ┌──────────────────┐         N      ┌──────────────────┐
       ├─────────▶│     Company      │◀──────────────▶│     Contact      │
       │          │ (đối tượng       │  ContactCompany│ (decision-maker) │
       │          │  decision-maker) │  (M:N + role)  │                  │
       │          └────┬─────────────┘                └────┬─────────────┘
       │               │ 1                                 │ 1
       │               │                                   │
       │               │ N                                 │ N
       │               ▼                                   ▼
       │          ┌──────────────────────────────────────────────────┐
       ├─────────▶│                  Interaction                     │
       │          │   (liên kết với company, contact, hoặc cả hai)   │
       │          └──────────────────────────────────────────────────┘
       │
       │ N        ┌──────────────────┐
       ├─────────▶│    Reminder      │ (liên kết tùy chọn tới company / contact)
       │          └──────────────────┘
       │
       │ N        ┌──────────────────┐
       └─────────▶│      Tag         │ ─── M:N ─── Company, Contact
                  └──────────────────┘

       (Sau MVP)
       ┌──────────────────┐
       │      Deal        │ ── N:1 ── Company,  N:1 ── Contact (primary)
       └──────────────────┘
```

### 7.2 Chi tiết Schema (Prisma — chính thức)

```prisma
model User {
  id           String        @id @default(cuid())
  email        String        @unique
  passwordHash String
  name         String?
  createdAt    DateTime      @default(now())

  companies    Company[]
  contacts     Contact[]
  interactions Interaction[]
  reminders    Reminder[]
  tags         Tag[]
}

model Company {
  id         String        @id @default(cuid())
  userId     String
  name       String
  industry   String?
  website    String?
  phone      String?
  address    String?
  status     CompanyStatus @default(ACTIVE)
  notes      String?       // markdown
  archivedAt DateTime?
  createdAt  DateTime      @default(now())
  updatedAt  DateTime      @updatedAt

  user           User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  contactLinks   ContactCompany[]
  interactions   Interaction[]
  reminders      Reminder[]
  tags           Tag[]            @relation("CompanyTags")

  @@index([userId, name])
  @@index([userId, status])
}

model Contact {
  id           String        @id @default(cuid())
  userId       String
  firstName    String
  lastName     String
  title        String?
  decisionRole DecisionRole?
  email        String?
  phone        String?
  linkedinUrl  String?
  birthday     DateTime?
  notes        String?
  archivedAt   DateTime?
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  user           User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  companyLinks   ContactCompany[]
  interactions   Interaction[]
  reminders      Reminder[]
  tags           Tag[]            @relation("ContactTags")

  @@index([userId, lastName, firstName])
  @@index([userId, email])
}

model ContactCompany {
  contactId String
  companyId String
  isPrimary Boolean   @default(false)
  roleAtCo  String?   // vai trò riêng cho công ty này (vd. "Board Member" tại công ty B)
  startDate DateTime?
  endDate   DateTime?

  contact Contact @relation(fields: [contactId], references: [id], onDelete: Cascade)
  company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)

  @@id([contactId, companyId])
  @@index([companyId])
}

model Interaction {
  id         String          @id @default(cuid())
  userId     String
  type       InteractionType
  occurredAt DateTime
  subject    String
  summary    String?         // markdown
  nextSteps  String?
  contactId  String?
  companyId  String?
  createdAt  DateTime        @default(now())
  updatedAt  DateTime        @updatedAt

  user    User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  contact Contact? @relation(fields: [contactId], references: [id], onDelete: SetNull)
  company Company? @relation(fields: [companyId], references: [id], onDelete: SetNull)

  @@index([userId, occurredAt(sort: Desc)])
  @@index([contactId, occurredAt(sort: Desc)])
  @@index([companyId, occurredAt(sort: Desc)])
}

model Reminder {
  id          String    @id @default(cuid())
  userId      String
  title       String
  notes       String?
  dueDate     DateTime
  completed   Boolean   @default(false)
  completedAt DateTime?
  contactId   String?
  companyId   String?
  createdAt   DateTime  @default(now())

  user    User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  contact Contact? @relation(fields: [contactId], references: [id], onDelete: SetNull)
  company Company? @relation(fields: [companyId], references: [id], onDelete: SetNull)

  @@index([userId, completed, dueDate])
}

model Tag {
  id     String  @id @default(cuid())
  userId String
  name   String
  color  String? // hex vd. "#3b82f6"

  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  companies Company[] @relation("CompanyTags")
  contacts  Contact[] @relation("ContactTags")

  @@unique([userId, name])
}

enum CompanyStatus {
  ACTIVE
  PROSPECT
  DORMANT
  LOST
}

enum DecisionRole {
  DECISION_MAKER
  INFLUENCER
  CHAMPION
  GATEKEEPER
  USER
}

enum InteractionType {
  CALL
  EMAIL
  MEETING
  NOTE
  MESSAGE
  EVENT
}
```

---

## 8. Kiến trúc Kỹ thuật

### 8.1 Sơ đồ hệ thống

```
┌──────────────────────┐            ┌──────────────────────┐
│  Browser (User)      │            │  Docker host         │
│                      │  HTTPS     │                      │
│  Next.js client UI   │◀──────────▶│  ┌────────────────┐  │
│  (React 19, shadcn)  │            │  │ Next.js app    │  │
└──────────────────────┘            │  │ (server + RSC) │  │
                                    │  └───┬────────────┘  │
                                    │      │ Prisma         │
                                    │      ▼                │
                                    │  ┌────────────────┐   │
                                    │  │  PostgreSQL 17 │   │
                                    │  └────────────────┘   │
                                    │  ┌────────────────┐   │
                                    │  │  pgAdmin (dev) │   │
                                    │  └────────────────┘   │
                                    └──────────────────────┘
```

### 8.2 Hạ tầng Docker (docker-compose.yml)

| Service | Image                 | Mục đích                       | Port (host) |
| ------- | --------------------- | ------------------------------ | ----------- |
| db      | `postgres:17-alpine`  | Lưu trữ dữ liệu chính           | 5432        |
| pgadmin | `dpage/pgadmin4:8`    | UI quản trị DB (chỉ dev)        | 5050        |
| app     | (build từ Dockerfile) | App Next.js (dev hot-reload)    | 3000        |

Volumes:
- `db_data` — Lưu trữ bền cho Postgres
- App source được mount vào `app` để hot-reload khi dev

### 8.3 Tech stack

| Lớp              | Lựa chọn                            | Lý do                                                                          |
| ---------------- | ----------------------------------- | ------------------------------------------------------------------------------ |
| Ngôn ngữ         | TypeScript 5 (strict)               | Ngôn ngữ có kiểu bắt buộc; native với React, hệ sinh thái phong phú            |
| Framework        | Next.js 16 (App Router)             | RSC + Server Actions = ít JS phía client; một codebase frontend + backend      |
| UI library       | shadcn/ui + Tailwind CSS v4         | Component sở hữu (không bị khóa version), accessible, tùy biến nhanh           |
| ORM              | Prisma 7                            | TypeScript-first, migration nhanh, DX tốt                                      |
| Database         | PostgreSQL 17 (Docker)              | Chín muồi, miễn phí, hỗ trợ pgvector cho tính năng AI tương lai                |
| Auth             | Auth.js v5 (Credentials provider)   | Đã được kiểm chứng, có kiểu, hỗ trợ session với cookie HTTP-only               |
| Validation       | Zod                                 | Schema dùng chung giữa server actions và form                                  |
| Forms            | React Hook Form + Zod resolver      | Hiệu năng cao, controlled-where-needed                                          |
| Date utilities   | date-fns                            | Tree-shake được, không mutate global                                            |
| Icons            | lucide-react                        | Khớp với mặc định của shadcn                                                    |
| Toasts           | sonner                              | Tiêu chuẩn shadcn                                                              |
| Markdown         | react-markdown + remark-gfm         | Render markdown an toàn cho ghi chú                                            |
| Password hashing | bcryptjs                            | JS thuần, chạy ở mọi Node runtime                                              |
| Test runner      | Vitest + Testing Library + Playwright (E2E) | Unit nhanh + vài luồng E2E smoke                                       |

**Vì sao KHÔNG dùng Supabase / BaaS bên ngoài**: sản phẩm này coi trọng quyền sở hữu dữ liệu và tự host; không cần realtime hay row-level-security vì là một-người-dùng.

---

## 9. Thiết kế API / Server Actions

App dùng **Server Actions** của Next.js (không có public REST API ở MVP). Mỗi action là một hàm đã có kiểu, validate bằng Zod.

| Action                          | Inputs (Zod)                        | Returns          | Auth |
| ------------------------------- | ----------------------------------- | ---------------- | ---- |
| `signIn(email, password)`       | { email, password }                 | session          | -    |
| `signOut()`                     | -                                   | -                | ✅   |
| `createCompany(input)`          | CompanyCreateSchema                 | Company          | ✅   |
| `updateCompany(id, input)`      | id, CompanyUpdateSchema             | Company          | ✅   |
| `archiveCompany(id)`            | id                                  | -                | ✅   |
| `createContact(input)`          | ContactCreateSchema (gồm companyLinks[]) | Contact     | ✅   |
| `updateContact(id, input)`      | id, ContactUpdateSchema             | Contact          | ✅   |
| `linkContactToCompany(...)`     | { contactId, companyId, isPrimary, roleAtCo } | -      | ✅   |
| `unlinkContactFromCompany(...)` | { contactId, companyId }            | -                | ✅   |
| `logInteraction(input)`         | InteractionCreateSchema             | Interaction      | ✅   |
| `createReminder(input)`         | ReminderCreateSchema                | Reminder         | ✅   |
| `completeReminder(id)`          | id                                  | Reminder         | ✅   |
| `upsertTag(name, color)`        | { name, color }                     | Tag              | ✅   |
| `globalSearch(query)`           | { query }                           | { companies[], contacts[], interactions[] } | ✅ |

Tất cả truy vấn đọc nằm trong `lib/data/*.ts` dưới dạng hàm server đã cache, dùng cho các trang RSC.

---

## 10. Hướng dẫn UI / UX

- **Bảng màu**: shadcn mặc định + neutral `slate`; điểm nhấn chính `blue-600`. Hỗ trợ dark mode qua `next-themes`.
- **Typography**: Stack font hệ thống (`-apple-system, Segoe UI, Inter, ...`). Cỡ 14px chuẩn; 12px cho ô bảng.
- **Mật độ**: Compact — hàng bảng cao 36px; cho phép sửa inline khi hữu ích.
- **Responsive**: Desktop-first (đây là công cụ cho power-user). Breakpoint: `md` (768px), `lg` (1024px). Dưới `md`, sidebar thu thành drawer hamburger; bảng thành danh sách card.
- **Bàn phím**: `⌘K` tìm kiếm toàn cục; `c` rồi `c` tạo company; `c` rồi `i` ghi tương tác; `Esc` đóng modal; `⌘+Enter` submit form.
- **Accessibility**: Mọi phần tử tương tác đều truy cập được bằng bàn phím; lỗi form thông báo qua `aria-live`; tương phản màu đạt WCAG AA; giữ nguyên focus ring.
- **Trạng thái rỗng**: Mọi list/table có trạng thái rỗng thân thiện kèm CTA (vd. "Chưa có doanh nghiệp nào. [+ Thêm cái đầu tiên]").
- **Loading**: RSC streams; skeleton loader cho ranh giới suspense; cập nhật optimistic cho complete-reminder và toggle-tag.

---

## 11. Yêu cầu phi chức năng

| Mối quan tâm    | Mục tiêu                                                                       |
| --------------- | ------------------------------------------------------------------------------ |
| Hiệu năng       | Dashboard TTFB < 300ms trên Docker local; list view virtualize khi > 200 hàng  |
| Bảo mật         | bcrypt cost ≥ 10; cookie `HttpOnly` + `Secure` + `SameSite=Lax`; CSRF qua SameSite + same-origin actions |
| Riêng tư        | Một người dùng; không telemetry; dữ liệu không rời khỏi host                   |
| Sao lưu         | Tài liệu hóa lệnh `pg_dump` một dòng trong README                              |
| Độ tin cậy      | Mọi server action bọc mutation trong transaction Prisma khi ghi nhiều hàng     |

---

## 12. Ngoài phạm vi (MVP)

- Multi-user / teams / sharing
- Tích hợp gửi/nhận email
- Đồng bộ calendar
- App native mobile
- REST/GraphQL API public
- Báo cáo/phân tích ngoài các card dashboard
- Tính năng AI (để dành cho sau-MVP với `pgvector`)

---

## 13. Nguồn Nghiên cứu

- [Best Personal CRM Software (crm.org)](https://crm.org/crmland/personal-crm) — baseline tính năng cho personal CRM
- [Folk: Top 10 Personal CRM Tools 2026](https://www.folk.app/articles/best-personal-crm) — so sánh tính năng đối thủ
- [Dex Guide to Personal CRM](https://getdex.com/guides/finding-the-right-personal-crm/) — UX patterns (reminders, follow-ups)
- [CRM Data Model Explained (mriacrm.com)](https://mriacrm.com/crm-data-model-explained-contacts-companies-deals-and-beyond/) — quan hệ thực thể
- [B2B CRM contact roles & buying committee (Salesforce)](https://www.salesforce.com/crm/b2b-crm/) — phân loại vai trò ra quyết định
- [How to Design a Relational Database for CRM (GeeksforGeeks)](https://www.geeksforgeeks.org/dbms/how-to-design-a-relational-database-for-customer-relationship-management-crm/) — pattern schema
- [NextCRM (open-source)](https://github.com/pdovhomilja/nextcrm-app) — kiến trúc tham chiếu Next.js + Prisma + Postgres
- [Build Modern CRM Dashboards with Next.js & shadcn/ui](https://next.jqueryscript.net/shadcn-ui/crm-dashboard-next-js/) — cảm hứng UI
- [Activity Timelines in Dynamics 365](https://crmmatthew.wordpress.com/2017/06/27/activity-timelines-in-dynamics-365/) — UX timeline tương tác
- [CRM UX Design Best Practices (Aufait UX)](https://www.aufaitux.com/blog/crm-ux-design-best-practices/) — bẫy thường gặp (feature bloat, nav lộn xộn)
- [Setup Next.js with Postgres, Prisma and Docker Compose](https://jean-marc.io/blog/setup-next.js-with-postgres-prisma-docker) — template Docker compose

---

## 14. Câu hỏi mở chờ Người dùng duyệt

Vui lòng xác nhận hoặc chỉnh:

1. **Một người dùng vs nhiều người dùng**: PRD giả định một người dùng (chỉ bạn). Xác nhận? Hay bạn muốn multi-tenant ngay từ ngày đầu?
2. **Ngôn ngữ UI**: Mặc định tiếng Anh? Hay tiếng Việt? Hay cả hai (i18n)?
3. **Deals/pipeline**: Đúng là sau-MVP, hay đưa Kanban cơ bản vào MVP?
4. **Tích hợp email/calendar**: Chắc chắn ngoài phạm vi MVP, đồng ý chứ?
5. **Hosting**: Docker local trên máy bạn, hay muốn nêu rõ một mục tiêu deploy (vd. VPS)?
6. **Setup lần đầu**: Bootstrap admin từ `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) — OK? Hay một màn hình setup một-lần?

---

## 15. Addendum — F12: Widget "Liên hệ cần gọi hôm nay" (Phase 6, 2026-05-08)

> Bổ sung Phase 6 (Fine-tune & Loop). Không thay schema, tận dụng dữ liệu Reminder hiện có.

### 15.1 Bối cảnh & Vấn đề

Dashboard hiện có widget **"Cần chú ý hôm nay"** liệt kê tất cả Reminders (overdue + today) dưới góc nhìn *task-centric*. Người dùng (BD/relationship operator) thực ra mong nhìn dashboard theo góc nhìn **người-cần-gặp-hôm-nay**: một danh sách các **Contact (decision-maker)** có nhắc nhở đến hạn hôm nay, gom theo từng người, để mở contact detail và bắt đầu liên hệ ngay.

Widget hiện tại không trả lời nhanh câu hỏi *"Hôm nay tôi cần gọi/email những ai?"* khi một contact có nhiều reminder, hoặc khi user muốn nhảy thẳng vào hồ sơ contact thay vì xử lý từng reminder một.

### 15.2 Mục tiêu

- Người dùng nhìn dashboard ≤ 3 giây là biết hôm nay phải liên hệ những **ai** (không phải những **task** gì).
- Một click → mở `/contacts/[id]` để xem hồ sơ + timeline + reminders mở.
- Không thay schema, không migration. Tận dụng `Reminder.contactId` + `Reminder.dueDate`.

### 15.3 Yêu cầu Tính năng

#### F12 — Widget "Liên hệ cần gọi hôm nay"
- [ ] Hiển thị danh sách **Contact riêng biệt** có ≥1 Reminder thỏa: `userId = current`, `completed = false`, `dueDate` nằm trong `[startOfTodayUtc, endOfTodayUtc]`, `contactId IS NOT NULL`.
- [ ] Mỗi item hiển thị: tên (Họ + Tên), `title` (chức danh), tên công ty primary (qua `ContactCompany.isPrimary = true`), badge số lượng reminders đến hạn hôm nay nếu > 1.
- [ ] Sắp xếp: contact có reminder dueDate sớm nhất trong hôm nay lên đầu; tie-break theo `lastName, firstName`.
- [ ] Giới hạn 5 contacts; có link "Xem tất cả" → `/reminders?bucket=today`.
- [ ] Empty state: "Không có liên hệ nào cần gọi hôm nay."
- [ ] Toàn bộ item (nội dung) là `<Link>` → `/contacts/[id]`. Không có quick action (theo quyết định Phase 6).
- **Tiêu chí chấp nhận**:
  - Một Contact có 3 reminders đến hạn hôm nay chỉ xuất hiện 1 lần với badge "3".
  - Reminder không gắn `contactId` (chỉ gắn company hoặc rời) **không** xuất hiện ở widget này.
  - Reminder đã `completed` không xuất hiện.

### 15.4 Vị trí trên Dashboard

Cột phải, **trên** widget "Cần ưu tiên liên hệ" và **trên** widget "Sinh nhật sắp tới". Không tác động bố cục cột trái ("Cần chú ý hôm nay" + "Tương tác gần đây" giữ nguyên).

```
┌────────────────────────────────────────┬──────────────────────────────┐
│ [4 stat cards: full-width row]                                        │
├────────────────────────────────────────┼──────────────────────────────┤
│                                        │ ▶ Liên hệ cần gọi hôm nay   │  ← MỚI (F12)
│  Cần chú ý hôm nay (reminders)         │   ● Nguyễn Văn A      [3]   │
│  ● Reminder 1                          │     CEO · ABC Corp          │
│  ● Reminder 2                          │   ● Trần Thị B              │
│                                        │     CTO · XYZ Ltd           │
│                                        │   Xem tất cả →              │
│                                        ├──────────────────────────────┤
│  Tương tác gần đây                     │   Cần ưu tiên liên hệ       │
│  ...                                   │   (companies)               │
│                                        ├──────────────────────────────┤
│                                        │   Sinh nhật sắp tới         │
└────────────────────────────────────────┴──────────────────────────────┘
```

### 15.5 Wireframe Widget

```
┌─────────────────────────────────────────────┐
│  Liên hệ cần gọi hôm nay        Xem tất cả → │
├─────────────────────────────────────────────┤
│  ●  Nguyễn Văn A                       [3]  │
│     CEO · ABC Corp                     →    │
├─────────────────────────────────────────────┤
│  ●  Trần Thị B                              │
│     CTO · XYZ Ltd                      →    │
├─────────────────────────────────────────────┤
│  ●  Lê Văn C                                │
│     Head of Procurement · DEF JSC      →    │
└─────────────────────────────────────────────┘

Empty state:
┌─────────────────────────────────────────────┐
│  Liên hệ cần gọi hôm nay                    │
├─────────────────────────────────────────────┤
│  Không có liên hệ nào cần gọi hôm nay.      │
└─────────────────────────────────────────────┘
```

### 15.6 Thiết kế Dữ liệu / Truy vấn

Không thêm bảng/cột. Thêm helper trong `lib/data/dashboard.ts`:

```ts
// Trả về tối đa `limit` contacts (deduped) có reminder due hôm nay.
export async function getContactsToContactToday(limit = 5): Promise<{
  id: string;
  firstName: string;
  lastName: string;
  title: string | null;
  primaryCompany: { id: string; name: string } | null;
  reminderCount: number;
  earliestDueAt: Date;
}[]>;
```

Truy vấn:
1. `prisma.reminder.findMany` với `where: { userId, completed: false, dueDate: { gte: todayStart, lte: todayEnd }, contactId: { not: null } }`, `select: { contactId, dueDate, contact: { select: { id, firstName, lastName, title, companyLinks: { where: { isPrimary: true }, take: 1, select: { company: { select: { id, name } } } } } } }`, `orderBy: { dueDate: "asc" }`.
2. Group theo `contactId` ở app layer: lấy contact đầu tiên (earliest dueDate), đếm số reminders, slice `limit`.
3. Trả về danh sách deduped đã sort.

### 15.7 Kiến trúc UI

- **Server Component** (inline trong `app/(app)/page.tsx` hoặc tách thành `components/dashboard/contacts-today-widget.tsx`). Không cần client interactivity (chỉ là `<Link>`s).
- Tái sử dụng `Card`, `CardHeader`, `CardTitle`, `CardContent` từ shadcn.
- Icon: `lucide-react` `PhoneCall` (hoặc `UserCheck`) màu primary cho header.
- Badge số reminders: dùng component `<Badge variant="secondary">` hiện có, chỉ render nếu `reminderCount > 1`.

### 15.8 Phụ thuộc & Rủi ro

- `getReminderBuckets()` (đã dùng cho widget "Cần chú ý hôm nay") không bị thay đổi.
- Không có migration → an toàn rollback (revert code là xong).
- Performance: query có index `[userId, completed, dueDate]` đã tồn tại trong schema (`@@index([userId, completed, dueDate])` trên `Reminder`) — đủ nhanh.

### 15.9 Out of Scope (cho Phase 6 này)

- Không thêm cadence-based logic (last interaction ≥ N ngày).
- Không thêm field `nextContactDate` trên Contact.
- Không thêm quick action "Ghi log"/"Hoãn"/"Đánh dấu xong" trên item widget — toàn bộ là click navigation.
- Không thay widget "Cần chú ý hôm nay" hiện có.

---

## 16. Phụ lục — Phase 6 (Fine-tune): F13 Import CSV (Doanh nghiệp & Liên hệ)

> Bổ sung Phase 6 (Fine-tune & Loop). Không thay schema; tận dụng các Zod schema hiện có (`CompanyCreateSchema`, `ContactCreateSchema`).

### 16.1 Bối cảnh & Vấn đề

Người dùng MinCRM hiện chỉ tạo doanh nghiệp/liên hệ qua form thủ công. Khi onboarding lần đầu (di trú từ spreadsheet/email export) hoặc nhập một danh sách lead vừa thu thập được, việc gõ tay 50–500 records là rào cản lớn. Đây là tính năng "Có thì tốt" đã được liệt kê trong PRD §4 → **Import / export CSV**, nay được kéo lên đầu Phase 6.

### 16.2 Mục tiêu

- Người dùng tải lên một file CSV doanh nghiệp HOẶC liên hệ và import ≤ 1000 dòng trong < 30 giây.
- Mọi lỗi dữ liệu (sai format, thiếu trường bắt buộc, trùng) được báo cáo theo từng dòng **trước khi commit** — người dùng có thể sửa file rồi tải lại.
- Không insert một phần: import là **all-or-nothing** trong một transaction; nếu có dòng lỗi nghiêm trọng, người dùng quyết định "skip lỗi & import phần còn lại" hay "huỷ".
- Tag và Doanh nghiệp primary của Liên hệ được **tự tạo** nếu chưa có (theo tên, scoped userId).

### 16.3 Yêu cầu Tính năng

#### F13 — Import CSV cho Doanh nghiệp

- [ ] Trang `/settings/import` với 2 tab: **Doanh nghiệp** và **Liên hệ**.
- [ ] Mỗi tab cung cấp:
  - [ ] Nút "Tải template" (download file `.csv` mẫu với header đúng + 1 dòng ví dụ).
  - [ ] Vùng upload (drag-drop hoặc chọn file) — chỉ chấp nhận `.csv`, MIME `text/csv` hoặc `application/vnd.ms-excel`, kích thước ≤ 2 MB.
  - [ ] Vùng "Preview & xác nhận" hiện sau khi parse: số dòng hợp lệ / dòng lỗi, bảng preview 10 dòng đầu, danh sách lỗi theo dòng.
  - [ ] Nút "Import N dòng hợp lệ" (chỉ enable nếu N ≥ 1) — hoặc "Huỷ" để chọn file khác.
- [ ] Header CSV cho **Doanh nghiệp** (case-insensitive, trim, đúng 8 cột):
  - `name` (bắt buộc, max 200)
  - `industry` (tuỳ chọn, max 120)
  - `website` (tuỳ chọn, URL hợp lệ hoặc trống, max 500)
  - `phone` (tuỳ chọn, max 60)
  - `address` (tuỳ chọn, max 300)
  - `status` (tuỳ chọn — một trong `ACTIVE` / `PROSPECT` / `DORMANT` / `LOST`, mặc định `ACTIVE`; **cũng chấp nhận** dạng tiếng Việt: `Hoạt động` → `ACTIVE`, `Tiềm năng` → `PROSPECT`, `Ngủ đông` → `DORMANT`, `Đã mất` → `LOST`)
  - `notes` (tuỳ chọn, max 20000, hỗ trợ markdown — dùng `\n` cho xuống dòng)
  - `tags` (tuỳ chọn, danh sách tag phân tách `;` hoặc `,`; tag chưa tồn tại sẽ được auto-tạo với màu mặc định `#94a3b8`)
- [ ] **Quy tắc trùng (Doanh nghiệp)**: hai chế độ chọn ở UI:
  - "Bỏ qua trùng" *(mặc định)*: nếu đã tồn tại Company cùng `userId` + `name` (case-insensitive, trim) → skip dòng đó, ghi vào kết quả "skipped: N".
  - "Cập nhật trùng": nếu trùng → update các trường khác (`industry`, `website`, `phone`, `address`, `status`, `notes`); tags được **merge** (thêm tag mới, không xoá tag cũ).
- **Tiêu chí chấp nhận F13**:
  - Người dùng tải template, điền 50 dòng, upload → preview hiển thị 50 dòng → click Import → tất cả 50 doanh nghiệp xuất hiện ở `/companies`.
  - Tag mới `Lead 2026 Q2` (chưa tồn tại) trong cột `tags` → tag được tự tạo và hiển thị ở `/settings` (tab Tags).
  - Một dòng có `website` không phải URL → preview báo "Dòng 7: URL không hợp lệ" → row đó không insert; các dòng khác vẫn vào.

#### F14 — Import CSV cho Liên hệ

- [ ] Header CSV cho **Liên hệ** (case-insensitive, trim, 11 cột):
  - `firstName` (bắt buộc, max 80)
  - `lastName` (bắt buộc, max 80)
  - `title` (tuỳ chọn, max 120)
  - `decisionRole` (tuỳ chọn — một trong `DECISION_MAKER` / `INFLUENCER` / `CHAMPION` / `GATEKEEPER` / `USER`; chấp nhận tiếng Việt: `Người quyết định` → `DECISION_MAKER`, `Người ảnh hưởng` → `INFLUENCER`, `Champion` → `CHAMPION`, `Gác cổng` → `GATEKEEPER`, `Người dùng` → `USER`)
  - `email` (tuỳ chọn, max 200, validate email)
  - `phone` (tuỳ chọn, max 60)
  - `linkedinUrl` (tuỳ chọn, URL hợp lệ hoặc trống, max 500)
  - `birthday` (tuỳ chọn, format `YYYY-MM-DD`)
  - `notes` (tuỳ chọn, max 20000)
  - `tags` (tuỳ chọn, danh sách tag phân tách `;` hoặc `,`)
  - `primaryCompanyName` (tuỳ chọn): nếu có giá trị → tìm Company của user theo tên (case-insensitive, trim). Nếu tìm thấy → link với `isPrimary=true`. Nếu **không** tìm thấy → ghi lỗi dòng "Doanh nghiệp chính '{tên}' chưa tồn tại — vui lòng import danh sách doanh nghiệp trước hoặc tạo thủ công" và **không** insert dòng đó. (KHÔNG auto-tạo Company — theo yêu cầu Người dùng để tránh tạo Company rác do typo/khác cách viết.)
- [ ] **Quy tắc trùng (Liên hệ)**: hai chế độ chọn:
  - "Bỏ qua trùng" *(mặc định)*: nếu đã tồn tại Contact cùng `userId` + `email` (nếu email không rỗng, case-insensitive) HOẶC cùng `userId` + `firstName` + `lastName` + (cùng `primaryCompanyName` nếu có) → skip.
  - "Cập nhật trùng": update các trường khác; tags merge; primary company được set mới (unset primary cũ nếu khác).
- **Tiêu chí chấp nhận F14**:
  - Một liên hệ với `primaryCompanyName = "ABC Corp"` đã tồn tại → import xong: Contact được tạo + ContactCompany link với `isPrimary=true` tới ABC Corp.
  - Một liên hệ với `primaryCompanyName = "ABC Corp"` **chưa** tồn tại → preview báo lỗi dòng "Doanh nghiệp chính 'ABC Corp' chưa tồn tại — vui lòng import danh sách doanh nghiệp trước" → row đó **không** insert. (Người dùng phải import companies trước hoặc tạo thủ công.)
  - Một liên hệ KHÔNG có `primaryCompanyName` (cột trống) → vẫn import bình thường, Contact không có companyLinks.
  - Hai dòng cùng email `a@b.com` trong file → dòng thứ hai báo lỗi "Email trùng với dòng N" trong preview.
  - Email không hợp lệ `not-an-email` → preview báo lỗi dòng → row đó không insert.

### 16.4 User Flow (Mermaid)

```mermaid
flowchart TD
  A[Người dùng vào /settings/import] --> B{Chọn tab}
  B -->|Doanh nghiệp| C[Upload file CSV companies]
  B -->|Liên hệ| D[Upload file CSV contacts]
  C --> E[Server parse + validate từng dòng]
  D --> E
  E --> F[Preview: N hợp lệ / M lỗi + bảng 10 dòng đầu]
  F --> G{User quyết định}
  G -->|Sửa file| C
  G -->|Huỷ| H[Đóng panel]
  G -->|Import N dòng| I[Server commit transaction]
  I --> J[Toast 'Đã import N • Skipped X • Lỗi Y']
  J --> K[Redirect về /companies hoặc /contacts]
```

### 16.5 Wireframes

**Trang Import — tab Doanh nghiệp (trạng thái Upload)**

```
┌──────────────────────────────────────────────────────────────┐
│  Settings  »  Import CSV                                     │
├──────────────────────────────────────────────────────────────┤
│  [ Doanh nghiệp ]  [ Liên hệ ]                              │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│   ⬇ Tải template companies.csv                              │
│                                                              │
│   ┌────────────────────────────────────────────────────┐    │
│   │                                                    │    │
│   │      📂  Kéo thả file .csv vào đây                │    │
│   │           hoặc click để chọn (≤ 2 MB)             │    │
│   │                                                    │    │
│   └────────────────────────────────────────────────────┘    │
│                                                              │
│   Trùng dữ liệu:  ◉ Bỏ qua trùng   ○ Cập nhật trùng        │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**Trang Import — sau khi parse (Preview)**

```
┌──────────────────────────────────────────────────────────────┐
│  Preview: companies-2026-q2.csv  (52 dòng)                   │
│  ✓ Hợp lệ: 48     ✗ Lỗi: 3     ↺ Trùng: 1 (sẽ skip)        │
├──────────────────────────────────────────────────────────────┤
│  # │ name        │ industry  │ website         │ status     │
│  1 │ ABC Corp    │ FinTech   │ https://abc...  │ ACTIVE  ✓ │
│  2 │ XYZ Ltd     │ Logistics │ —               │ PROSPECT✓ │
│  3 │ (trống)     │ —         │ —               │  ✗ name BB│
│ ...                                                          │
├──────────────────────────────────────────────────────────────┤
│  Lỗi:                                                        │
│   • Dòng 3: name là bắt buộc                                │
│   • Dòng 7: website "abc.com" không hợp lệ                  │
│   • Dòng 12: status "Active!" không thuộc enum              │
├──────────────────────────────────────────────────────────────┤
│           [ Huỷ ]              [ Import 48 dòng ]            │
└──────────────────────────────────────────────────────────────┘
```

### 16.6 Thiết kế Dữ liệu / Truy vấn

**Không thay schema Prisma.** Thêm:

- `lib/csv/parse.ts`:
  ```ts
  export interface ParsedRow<T> {
    rowNumber: number;        // 1-indexed (sau header)
    raw: Record<string, string>;
    data: T | null;            // null nếu validate fail
    errors: string[];          // mỗi lỗi 1 dòng tiếng Việt
  }
  export interface ParseResult<T> {
    headers: string[];
    rows: ParsedRow<T>[];
    fileErrors: string[];       // header sai/missing
  }
  export function parseCompanyCsv(text: string): ParseResult<CompanyImportRow>;
  export function parseContactCsv(text: string): ParseResult<ContactImportRow>;
  ```
- `lib/schemas/import.ts`:
  ```ts
  export const CompanyImportRowSchema = z.object({
    name: z.string().trim().min(1).max(200),
    industry: z.string().trim().max(120).optional().or(z.literal("").transform(() => undefined)),
    website: z.string().trim().max(500).url().optional().or(z.literal("").transform(() => undefined)),
    phone: z.string().trim().max(60).optional().or(z.literal("").transform(() => undefined)),
    address: z.string().trim().max(300).optional().or(z.literal("").transform(() => undefined)),
    status: z.enum(COMPANY_STATUSES).default("ACTIVE"),
    notes: z.string().trim().max(20000).optional().or(z.literal("").transform(() => undefined)),
    tags: z.array(z.string().trim().min(1).max(50)).default([]),
  });
  // ContactImportRowSchema: tương tự + primaryCompanyName, decisionRole, email validation, birthday regex
  ```
- `lib/actions/import.ts`:
  ```ts
  export async function previewCompanyCsv(formData: FormData): Promise<ActionResult<PreviewPayload>>;
  export async function commitCompanyImport(input: { rows: CompanyImportRow[]; mode: "skip" | "update" }): Promise<ActionResult<ImportResult>>;
  export async function previewContactCsv(formData: FormData): Promise<ActionResult<PreviewPayload>>;
  export async function commitContactImport(input: { rows: ContactImportRow[]; mode: "skip" | "update" }): Promise<ActionResult<ImportResult>>;
  ```
- `ImportResult = { inserted: number; updated: number; skipped: number; failed: number }`.
- Commit chạy trong **một** `prisma.$transaction` để đảm bảo atomicity.

**Thư viện**: dùng `papaparse` (`^5.x`) — hỗ trợ TypeScript types qua `@types/papaparse`, parse trên server (Node), auto-quote, header mode.

### 16.7 Kiến trúc UI

- Route: `app/(app)/settings/import/page.tsx` (server component) + `components/import/csv-import-panel.tsx` (client component cho upload/preview/submit).
- Tab giữa Doanh nghiệp/Liên hệ dùng `Tabs` (Radix UI — đã có dep `@radix-ui/react-tabs`).
- Upload dùng `<input type="file" accept=".csv">` thuần — không thêm dependency drag-drop ở MVP (CSS-only drag styling là đủ).
- Preview hiển thị bảng (text-sm, max-height có scroll) + danh sách lỗi (text-xs danger).
- Mode trùng hiển thị qua radio.
- Sau khi commit thành công → toast `sonner` + redirect tới list page.

### 16.8 Tích hợp Settings & Sidebar

- Sidebar (`components/layout/nav-items.ts`): **không thêm mục mới** — Import nằm dưới Settings.
- `app/(app)/settings/page.tsx`: thêm card/link "Import CSV" ở danh sách action settings, link đến `/settings/import`.
- (Tuỳ chọn) Trang `/companies` và `/contacts` thêm nút phụ "Import CSV" cạnh "Doanh nghiệp mới" / "Liên hệ mới" — chỉ là `<Link>` đến `/settings/import?tab=companies|contacts`. **Trong scope F13/F14**.

### 16.9 Phụ thuộc & Rủi ro

- **Body size limit Server Action**: mặc định 1 MB. Cần raise `serverActions.bodySizeLimit = '2mb'` trong `next.config.ts`. File CSV 2 MB ≈ 20–30k dòng (đủ rộng).
- **Atomic transaction lớn**: 1000 dòng × ~3 query (company + contactCompany + tag connect) có thể chạm timeout transaction Postgres (mặc định không có timeout; nhưng connection có thể bị giữ). Mitigation: chia batch 200 dòng/transaction; nếu một batch fail, rollback chỉ batch đó và báo cho user.
- **Tag duplicate insert**: chạy `upsert` theo `userId_name` để tránh race trong cùng một import.
- **Performance**: PapaParse đồng bộ. Với CSV ≤ 2 MB OK. Nếu vượt → out of scope.
- **Encoding**: UTF-8 BOM thường gặp khi export Excel. PapaParse handle BOM tự động — vẫn nên test.
- **Rủi ro merge tag không mong muốn** (chế độ "Cập nhật trùng"): user có thể vô tình nhân đôi tag đã xoá thủ công. Mitigation: tài liệu rõ trong template + tooltip cạnh radio.

### 16.10 Out of Scope (cho Phase 6 này)

- Import Interaction / Reminder qua CSV.
- Excel `.xlsx` (chỉ CSV).
- Column mapping UI (header phải trùng tên cố định — user dùng template).
- Background job / progress streaming (đồng bộ, blocking trên kết quả).
- Export CSV (chỉ là counterpart — sẽ làm sau nếu user yêu cầu).
- Undo import (revert by skipping or manual cleanup).

### 16.11 Nguồn nghiên cứu (research notes)

- [PapaParse — npm](https://www.npmjs.com/package/papaparse) — chọn vì TypeScript types đầy đủ, auto BOM/quote, đồng bộ phía server.
- [Dromo — 5 Best Practices for CSV Import](https://dromo.io/blog/5-best-practices-to-streamline-your-csv-import-process) — pattern 3-bước: upload → map → preview/confirm; F13/F14 lược bước map (cố định header).
- [Smashing Magazine — Designing An Attractive Data Importer](https://www.smashingmagazine.com/2020/12/designing-attractive-usable-data-importer-app/) — instruction ≤ 100 từ, error inline theo dòng.
- [Akos Komuves — File Upload với Server Actions Next.js 14+](https://akoskm.com/file-upload-with-nextjs-14-and-server-actions/) — pattern FormData → File trong Server Action; lưu ý body size limit.
