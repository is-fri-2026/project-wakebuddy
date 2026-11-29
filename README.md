# WakeBuddy

> A wake-up alarm that makes you complete a real task to turn it off, and notifies a buddy if you are still in bed. Built for students.

**Status:** Proposal stage (week 4). The documentation is complete. The application code is not written yet. Milestones: midterm (week 8, includes cloud deployment set up in week 7), final (week 12).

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

## What it does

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
| Backend | NestJS (TypeScript), OpenAPI spec |
| Web front end | React + Vite (TypeScript) |
| Database | PostgreSQL (Azure Database for PostgreSQL, EU region) |
| Mobile | Flutter (Dart). *Still open: React Native is the alternative, pending the iOS alarm test.* |
| Cloud | Microsoft Azure (App Service, Container Registry), confirmed by the professor |
| LLM provider | Claude or OpenAI API, called only from the backend |

Reasons: see [docs/decisions/](docs/decisions/).

## Running locally

Not available yet. This section will be filled in at the midterm milestone, when the API and database are running in Docker.

### Prerequisites
- Docker (planned)
- Node.js 22 (planned, for API and web)
- Flutter SDK (planned, for mobile)

### Configuration (secrets)
Secrets will be read from environment variables. Copy `.env.example` to `.env` and fill in the values. The file will list: database URL, JWT signing key, and LLM API key.
**Never commit real secrets.**

### Start
```bash
# Planned for midterm:
# docker compose up
```

### Tests
```bash
# Planned for midterm:
# npm test
```

### Mobile app
Planned for the final milestone. It will connect to a local API by default and to the deployed API when configured.

## Documentation

| Document | Content |
|----------|---------|
| [docs/proposal.md](docs/proposal.md) | Problem, users, user stories, plan, risks |
| [docs/data-model.md](docs/data-model.md) | ER diagram |
| [docs/architecture.md](docs/architecture.md) | Components and deployment |
| [docs/api/openapi.yaml](docs/api/openapi.yaml) | REST API contract (to be written at midterm) |
| [docs/agent.md](docs/agent.md) | Agent tools and guardrails (to be completed at final) |
| [docs/decisions/](docs/decisions/) | Architecture decision records |
| [docs/ai-usage-log.md](docs/ai-usage-log.md) | How we used AI tools |
| [docs/02-stack-options.md](docs/02-stack-options.md) | Stack options considered |
