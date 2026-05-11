# CLAUDE.md - Project: Simple Relationship CRM

## Vibe Builder Project Reference

### CONTEXT OVERFLOW RECOVERY
**When context gets full or you feel lost in a long session:**
1. Re-read the vibe-builder skill: `.claude/skills/vibe-builder/SKILL.md`
2. Re-read `IMPLEMENTATION_PLAN.md` to check current progress
3. Re-read `TEST_PLAN.md` (if exists) to check test status
4. Follow the workflow strictly - especially the checkpoints below!

### WORKFLOW CHECKPOINTS (MANDATORY - DO NOT SKIP!)
| After Phase | Action |
| --- | --- |
| Phase 1 (Research/PRD) complete | -> STOP for Human review of PRD/PLAN |
| Phase 2 (Plan approval) complete | -> Proceed to autonomous coding |
| Phase 3 (Coding) complete | -> Create TEST_PLAN.md -> STOP for Human review |
| Phase 4 (Test Plan) approved | -> Execute tests autonomously |
| Phase 5 (Testing) complete | -> Report results -> Enter Phase 6 loop |

**CRITICAL:** After finishing ALL coding tasks, you MUST:
1. Create TEST_PLAN.md
2. STOP and wait for Human approval
3. DO NOT run any tests until Human reviews TEST_PLAN.md!

### Project Summary (from PRD.md)
- **App Type**: Web app — Personal Relationship CRM for B2B (Vietnamese UI)
- **Tech Stack**: Next.js 15 (App Router) + TypeScript strict + Prisma + PostgreSQL 17 + Auth.js v5 (credentials) + shadcn/ui + Tailwind v4 + Zod + React Hook Form + Vitest
- **Docker Services**: `db` (postgres:17-alpine), `pgadmin` (dpage/pgadmin4:8), `app` (Dockerfile.dev)
- **Core Features**: Companies, Contacts (multi-company decision-makers), Interactions log, Reminders, Tags, Dashboard widgets, Global ⌘K search, Settings
- **Active Phase**: Phase 6 (Fine-tune & Loop) — F12 widget pending; F13/F14 CSV import addendum just drafted, awaiting Human approval

### Active addendum: F13/F14 — Import CSV (Companies & Contacts)
- See PRD §16 + IMPLEMENTATION_PLAN "Phase 6 — F13/F14"
- Library: `papaparse` on the server, called from Next.js Server Actions
- Two flows: Companies CSV, Contacts CSV; reuse existing Zod schemas; auto-create Tags + primary Company by name
- **Test plan filename: `TEST_PLAN_CSV_IMPORT.md`** (separate file — do NOT append to TEST_PLAN.md or TEST_PLAN_F12.md)

### Primary Documentation
- `PRD.md` - Full product requirements (lazy-read sections when needed)
- `IMPLEMENTATION_PLAN.md` - Task tracking with checkboxes
- `TEST_PLAN.md` - Original test cases (Phase 1–5)
- `TEST_PLAN_F12.md` - Test plan for F12 widget addendum
- `TEST_PLAN_CSV_IMPORT.md` - Test plan for F13/F14 CSV import (created at end of Phase 3 coding)

### Coding Guidelines
- Follow `IMPLEMENTATION_PLAN.md` for tasks
- Use typed language as specified in PRD.md
- Mark completed tasks with `[x]`
- Keep code minimal and focused
- Docker-first for infrastructure services
