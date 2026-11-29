# WakeBuddy

> A wake-up alarm that makes you complete a real task to turn it off, and notifies a buddy if you are still in bed. Built for students.

**Status:** Midterm (week 8). The API and web app run locally. Cloud deployment, the mobile app and the AI features are not done yet, and are checked at the final (week 12).

## Authors

| Name | GitHub | Main responsibilities |
|------|--------|-----------------------|
| Raghav Verma | `Raghavv404` | Product, documentation, backend, web, mobile, deployment |

Solo project.

## Live system

Not deployed yet. Links will be added at the final milestone.

| Part | URL |
|------|-----|
| Web app | Not deployed yet |
| API (+ docs) | Not deployed yet |
| Health check | Not deployed yet |
| Mobile app | Build instructions below (APK in Releases once built) |

## What it will do

This is the plan for the finished app. For the midterm, members can manage alarms and buddies, and admins can manage missions. Ringing alarms, buddy notifications and the agent are planned for the final.

- A member creates alarms with a time, weekdays, and a mission.
- When the alarm rings, the member completes the mission to stop it: a math problem, a QR scan of a code placed in the room, or squats or push-ups counted by the phone camera.
- If the alarm is not dismissed in time, the member's accepted buddy is notified.
- An AI agent can reschedule alarms from a chat request, but only after the member confirms.

The app does not track sleep or health data. It stores alarm times, mission results, and buddy links only.

## Architecture

See [docs/architecture.md](docs/architecture.md).

```mermaid
flowchart LR
    Web[Web app] --> API
    Mobile[Mobile app] --> API
    Agent[AI agent] --> API
    API --> DB[(Database)]
    API --> LLM[LLM provider]
```

## Stack

| Part | Technology |
|------|------------|
| Backend | NestJS (TypeScript), Prisma, OpenAPI spec |
| Web front end | React + Vite (TypeScript) |
| Database | PostgreSQL (Azure Database for PostgreSQL, EU region) |
| Mobile | Flutter (Dart). *Still open: React Native is the alternative, pending the iOS alarm test.* |
| Cloud | Microsoft Azure (App Service, Container Registry), confirmed by the professor |
| LLM provider | Claude or OpenAI API, called only from the backend |

Reasons: see [docs/decisions/](docs/decisions/).

## Running locally

### Prerequisites
- Docker Desktop (runs the API and PostgreSQL)
- Node.js 22 or newer (only to run the web app or the tests outside Docker)

### Configuration (secrets)
Copy `src/api/.env.example` to `.env` in the project root and fill in the values. At minimum set `POSTGRES_PASSWORD` and `JWT_SECRET` (32+ characters, for example `openssl rand -hex 32`). Optionally set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters) to get an admin account when the API starts.
**Never commit real secrets.** `.env` is git-ignored.

### Start the API and database
```bash
cp src/api/.env.example .env     # then edit .env as described above
docker compose up --build
```
The API runs on http://localhost:8080. On start it applies the database migrations and seeds the default missions. Check it with `curl http://localhost:8080/health`. Interactive API docs are at http://localhost:8080/docs.

### Show that access rules are enforced
This creates a test member, then uses that member's login to try an admin action. The last command should print `403`. If you run it again, use a different email address.
```bash
TOKEN=$(curl -s http://localhost:8080/api/auth/register -H "Content-Type: application/json" -d '{"email":"demo-member@example.com","password":"demo-password","displayName":"Demo"}' | python3 -c 'import json,sys; print(json.load(sys.stdin)["accessToken"])')
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8080/api/missions -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"type":"math","title":"Not allowed"}'
```

### Start the web app
```bash
cd src/web
npm install
npm run dev
```
Open http://localhost:5173. Log in with the admin account from `.env`, or create a member account.

### Tests
The API integration tests use a real PostgreSQL database named `wakebuddy_test`, kept separate from the development data (the tests refuse to run against any database whose name does not end in `_test`).
```bash
docker compose up -d db
docker compose exec db psql -U wakebuddy -c "CREATE DATABASE wakebuddy_test;"   # once
cd src/api && npm ci && npm test
cd ../web && npm ci && npm test
```
`api-tests/wakebuddy.http` has a request for every endpoint, including the error cases.

### Mobile app
Planned for the final milestone. It will connect to a local API by default and to the deployed API when configured.

## Documentation

| Document | Content |
|----------|---------|
| [docs/proposal.md](docs/proposal.md) | Problem, users, user stories, plan, risks |
| [docs/data-model.md](docs/data-model.md) | ER diagram |
| [docs/architecture.md](docs/architecture.md) | Components and deployment |
| [docs/api/openapi.yaml](docs/api/openapi.yaml) | REST API contract (generated from the code: `npm run openapi` in `src/api`) |
| [docs/agent.md](docs/agent.md) | Agent tools and guardrails (to be completed at final) |
| [docs/decisions/](docs/decisions/) | Architecture decision records |
| [docs/ai-usage-log.md](docs/ai-usage-log.md) | How we used AI tools |
| [docs/02-stack-options.md](docs/02-stack-options.md) | Stack options considered |
