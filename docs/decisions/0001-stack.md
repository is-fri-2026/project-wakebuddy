# 0001: Technology stack

**Status:** Accepted on 2026-11-29 (solo project). The professor confirmed Azure is fine; deployment is covered in week 7. The mobile framework stays open until the iOS alarm test.
**Date:** 2026-11-06

## Context

WakeBuddy has three parts: a mobile app (Android and iOS), a web app, and a REST API with an LLM agent. The course requires our own REST API, a mobile app that logs in against the deployed API, Docker, CI, and cloud deployment. The project is solo, so the stack must be one I can learn and maintain alone within about 12 weeks. The iOS alarm behavior is unverified and is the core risk for the mobile choice.

## Decision

- **Mobile:** Flutter (Dart), one codebase for Android and iOS. *Open: React Native (TypeScript) is the alternative. The final choice depends on the iOS alarm test in week 5.*
- **Web:** React + Vite + TypeScript.
- **API:** NestJS (TypeScript) with an OpenAPI spec.
- **Database:** PostgreSQL, managed, EU region.
- **AI:** Claude or OpenAI API, called only from the backend.
- **Hosting and CI:** Docker, GitHub Actions, Microsoft Azure (App Service, Azure Database for PostgreSQL, Azure Container Registry) in an EU region, using Azure for Students credit.

## Alternatives considered

| Area | Option chosen | Alternatives | Why not the alternatives |
|---|---|---|---|
| Mobile framework | Flutter | React Native (TypeScript) | One language across all code (TypeScript), which suits a solo developer. Flutter was chosen for its alarm and background plugins, which must be confirmed by the iOS test. If the test shows Flutter gives no advantage, switch to React Native. |
| Mobile framework | Flutter | Native Kotlin and Swift | Two codebases. Too much work for one person in one term. |
| API framework | NestJS | FastAPI (Python) | Also suitable. NestJS keeps the API and web in one language and gives structured modules and OpenAPI support. |
| Backend | Own REST API | Supabase or Firebase only | Managed backends generate the API for you, which may not meet the course's requirement for an API we design. Supabase Postgres remains an option for the database. |
| Hosting | Azure | Render, Fly.io | Both work. Azure was chosen because the professor mentioned it and it has student credit. Render or Fly.io is the fallback if Azure is not allowed. |
| Hosting | Azure (EU region) | AWS, GCP | Similar capability. Azure is the course's suggested platform, so it has the least setup friction. |

## Consequences

- Two languages in the project (Dart for mobile, TypeScript for API and web). This is an accepted cost, and it is the main reason to revisit the mobile choice.
- The iOS alarm behavior must be tested on my own iPhone before the mobile work starts (week 5). If the mission mechanic can't work on iOS, iOS uses a notification-based fallback and this decision is revisited.
- Azure student credit is limited. The database must be the smallest tier, and resources must be stopped when not in use. Student credit cannot support a live business, so the business needs its own hosting plan later.
- Managed PostgreSQL in an EU region keeps data within GDPR scope.
- I must learn Flutter and NestJS alone. Plan a short spike in week 5 for each.

## Revisit when

- The iOS alarm test fails to support the mission mechanic.
- Azure access or student credit turns out not to work in week 7 (the professor confirmed Azure is fine).
- Learning time for Flutter or NestJS exceeds the week 5 spike.
