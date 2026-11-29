# Instructions for AI coding assistants

<!--
Many AI coding tools read this file automatically (some use CLAUDE.md or
.github/copilot-instructions.md: you can symlink or copy it). Keep it short and up to date.
-->

## Project
WakeBuddy is a wake-up alarm for students. The alarm only stops when the user completes a mission (math, QR scan, or squats/push-ups counted by the phone camera). If the alarm is not dismissed in time, the user's buddy is notified. An AI agent can reschedule alarms after the user confirms. The app stores no sleep or health data.

Status: midterm. The API (auth, alarms, missions, buddies) is implemented in `src/api` with tests and a Docker setup. The web app (login, alarms, buddies, admin missions) is in `src/web`. The mobile app, LLM summary, agent and cloud deployment are not done yet.

## Stack and versions
<!-- Planned. Pin exact versions when the projects are created (week 5). -->
- Backend: NestJS 11, TypeScript 5.9, Node.js 22
- Web: React 19, Vite 6, TypeScript 5.9 (tests use Vitest)
- Database / ORM: PostgreSQL 16 (Azure Database for PostgreSQL, Flexible Server); ORM and migrations: Prisma 6 (`src/api/prisma`)
- Mobile: Flutter, Dart (planned; React Native is the alternative until the iOS alarm test in week 5)
- Test framework: Jest (API), Vitest (web), Supertest (API integration tests), Flutter test (mobile)

## Structure
- `src/` — backend and web (`src/api` for NestJS, `src/web` for React)
- `mobile/` — mobile app
- `docs/` — documentation; `docs/api/openapi.yaml` is the API contract
- `docs/decisions/` — architecture decision records
- `api-tests/` — HTTP request files

## Commands
<!-- Planned. Replace with the real commands once the projects exist. -->
- Run: `cp src/api/.env.example .env`, fill in `POSTGRES_PASSWORD` and `JWT_SECRET`, then `docker compose up --build`
- Regenerate the API contract: `npm run openapi` in `src/api` (commit `docs/api/openapi.yaml`)
- Seed missions and the admin: `npm run db:seed` in `src/api`
- Test: `npm test` in `src/api` (needs a `wakebuddy_test` database; see `src/api/test/setup-env.ts`) and in `src/web`
- Lint/format: `npm run lint` (planned)

## Rules
- Every API error uses Problem Details (`src/api/src/common/problem-details.ts`): 422 for invalid input, 400 for malformed JSON or ids.
- Keep `docs/api/openapi.yaml` in sync with every API change.
- Business logic goes in the service layer, not in controllers/endpoints.
- Use DTOs for API input/output, never database entities.
- Every endpoint enforces authorization on the server (role **and** ownership). Return 404 for records the user does not own.
- Never hard-code secrets; read configuration from the environment.
- Add or update tests for every behaviour change; never weaken a test to make it pass.
- Use schema changes only through migrations.
- The mobile app and the web app never hold LLM API keys. LLM calls happen only in the backend.
- The camera is used only for QR scanning and exercise missions. Camera frames are processed on the device and never uploaded or stored.
- The AI agent acts with the user's token only. Write actions need explicit confirmation enforced in code, not only in the prompt.
- Do not add sleep, health, or biometric data to the data model.
