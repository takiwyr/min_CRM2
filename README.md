# MinCRM

Bộ nhớ quan hệ kinh doanh đơn người dùng — quản lý Doanh nghiệp, Liên hệ
(decision-maker), Tương tác và Nhắc nhở. Tự host, tối ưu cho B2B.

**Stack:** Next.js 15 (App Router, RSC, Server Actions, Turbopack) · TypeScript
strict · Prisma · PostgreSQL · NextAuth v5 (Credentials + bcrypt) ·
shadcn/ui · Tailwind v3 · Zod · React Hook Form · sonner.

---

## Yêu cầu

- Node.js 20+
- Docker Desktop (cho Postgres + pgAdmin)
- npm (hoặc pnpm)

## Khởi động nhanh

```bash
# 1. Cài deps
npm install

# 2. Tạo .env từ template
cp .env.example .env
# → Sửa AUTH_SECRET (openssl rand -base64 32)
# → Sửa ADMIN_EMAIL / ADMIN_PASSWORD theo ý

# 3. Khởi động Postgres + pgAdmin
docker compose up -d db pgadmin

# 4. Chạy migration
npm run db:migrate

# 5. Tạo admin user (đọc ADMIN_EMAIL/PASSWORD từ .env)
npm run db:seed:admin

# 6. (Tuỳ chọn) Seed dữ liệu demo
npm run db:seed

# 7. Chạy dev server
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000), đăng nhập bằng email/password
đã đặt trong `.env`.

## npm scripts

| Script | Mô tả |
| --- | --- |
| `npm run dev` | Dev server với Turbopack (cổng 3000) |
| `npm run build` | `prisma generate` + Next.js production build |
| `npm run start` | Chạy bản build production |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:generate` | Tạo Prisma client |
| `npm run db:migrate` | Chạy migration ở môi trường dev |
| `npm run db:reset` | Reset database (xoá toàn bộ) |
| `npm run db:seed:admin` | Tạo admin user từ env |
| `npm run db:seed` | Seed dữ liệu demo (companies/contacts/interactions/reminders) |
| `npm run db:studio` | Mở Prisma Studio |
| `npm test` | Vitest |

## Tính năng MVP

- **Dashboard** — thống kê, nhắc nhở hôm nay, tương tác gần đây, doanh nghiệp
  cần ưu tiên, sinh nhật sắp tới.
- **Companies** — tạo/sửa/lưu trữ, status (ACTIVE/PROSPECT/DORMANT/LOST),
  filter, search, tags, decision-makers.
- **Contacts** — decision-role (DECISION_MAKER/INFLUENCER/CHAMPION/GATEKEEPER/
  USER), liên kết nhiều công ty với primary/role-at-co/start-end date.
- **Interactions** — Call/Email/Meeting/Note/Message/Event với subject/summary/
  nextSteps; gắn vào contact và/hoặc company; timeline phân nhóm theo ngày.
- **Reminders** — bucket Trễ hạn / Hôm nay / Sắp tới; toggle hoàn tất kiểu
  optimistic; snooze 1/3/7 ngày; gắn vào contact/company.
- **Tags** — đa sắc, có quản lý ở Settings.
- **Settings** — Hồ sơ (đổi tên), Bảo mật (đổi mật khẩu), Tags.
- **Command Palette `⌘K`** — search xuyên suốt companies/contacts/interactions.

## Kiến trúc

- **Single-user, multi-tenant-ready**: mọi query đều scope theo `userId` qua
  `getCurrentUserId()`.
- **Server-only data layer** (`lib/data/*`) chỉ gọi từ RSC/Server Actions.
- **`ActionResult<T>` pattern**: server actions trả `{ ok: true, data } | { ok:
  false, message, fieldErrors }`.
- **Optimistic UI** trên các checkbox/toggle (reminder complete) bằng
  `useTransition` + local mirror, revert khi action fail.
- **Request-scoped cache** (`React.cache`) cho `getCurrentUserId`, picker
  queries để tránh N+1 trong cùng một render.
- **Route loading skeletons** (`loading.tsx`) cho mọi route nặng để cảm giác
  điều hướng tức thì.

## Tài khoản & dữ liệu mẫu

Sau khi `npm run db:seed:admin` + `npm run db:seed`:

- **Login**: theo `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong `.env`.
- 4 doanh nghiệp, 4 liên hệ, 5 tương tác (gồm 1 từ hôm qua), 4 nhắc nhở
  (gồm 1 quá hạn).

## Cấu trúc thư mục

```
app/
  (app)/           # routes có auth (layout chung)
    page.tsx       # dashboard
    companies/
    contacts/
    interactions/
    reminders/
    settings/
  login/
  api/
components/
  ui/              # shadcn primitives
  companies/
  contacts/
  interactions/
  reminders/
  settings/
  tags/
  layout/          # sidebar, top-bar, command palette
lib/
  data/            # đọc DB (server-only)
  actions/         # server actions (write)
  schemas/         # Zod schemas
  utils.ts
prisma/
  schema.prisma
  seed.ts          # demo data
scripts/
  seed-admin.ts    # bootstrap admin từ env
```

## Phát triển tiếp

PRD đầy đủ tại [`PRD.md`](./PRD.md). Tiến độ ở
[`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md).

## License

Proprietary / nội bộ — chưa phát hành.
