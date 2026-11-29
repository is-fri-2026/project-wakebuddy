# AI Usage Log

Log every **meaningful** use of AI tools (not tab completions or one-line fixes).
The rules are in `AI-POLICY.md` in the course materials repository.

| Date | Who | Tool | What we asked / delegated | Result: kept / changed / rejected, and why |
|------|-----|------|---------------------------|--------------------------------------------|
| 2026-11-06 | Raghav Verma | Claude Code | Desk research on competitors: mission alarms (Alarmy, Sleep as Android), Product Hunt AI alarm launches, AI sleep-coach apps | Kept as a starting point. Changed: marked the gap as "not found in listings", not as proven demand. Several vendor sources were treated as unverified. |
| 2026-11-06 | Raghav Verma | Claude Code | Market and GDPR research for sleep and health apps in the EU | Kept the GDPR points as a checklist. Changed: market-size figures marked as rough, single-vendor estimates. Rejected: the sleep-tracking scope, because it conflicts with the course's sensitive-data rule. |
| 2026-11-06 | Raghav Verma | Claude Code | Stack comparison (Flutter, React Native, Kotlin Multiplatform) and iOS AlarmKit check | Kept the comparison as directional only. Changed: the stack recommendation was reviewed against the course requirements. The iOS AlarmKit behavior is still unverified and will be tested on a device. |
| 2026-11-06 | Raghav Verma | Claude Code | Drafting the proposal, data model, and architecture from the course template | Kept the structure. Changed: stories and acceptance criteria reviewed against the course's Must/Should rules. Still to do: test the escalation design and AlarmKit before final sign-off. |
| 2026-11-06 | Raghav Verma | Claude Code | Reviewing the proposal against the course's milestone requirements | Kept the checklist. Changed: removed teammate references because the project is solo. |
| 2026-11-16 | Raghav Verma | Claude Code | API skeleton: NestJS setup, health check, environment validation, Dockerfile, docker-compose and CI. Claude Code wrote the code. | Found while building: npm installed newer TypeScript and Node type versions than planned, so they were pinned to 5.9 and 22. **TODO (Raghav):** what I reviewed, changed or rejected, and why. |
| 2026-11-29 | Raghav Verma | Claude Code | Midterm API: Prisma schema and migration, login and roles, alarms, missions, buddies, seed script and generated OpenAPI file. Claude Code wrote the code. | Found while building: `@nestjs/swagger` 12 and `@nestjs/jwt` 12 don't work with this NestJS 11 setup, so both were pinned to version 11. The OpenAPI lint failed because public endpoints weren't marked as needing no login. This was fixed in the generator. **TODO (Raghav):** what I reviewed, changed or rejected, and why. |
| 2026-11-29 | Raghav Verma | Claude Code | API unit and integration tests, run against a separate test database. Claude Code wrote the tests. | One AI-written test wrongly expected 401 for an unknown route. The API correctly returns 404, so the test was corrected. **TODO (Raghav):** what I reviewed, changed or rejected, and why. |
| 2026-11-29 | Raghav Verma | Claude Code | Web app (login, alarms, buddies, admin missions) and its tests. Claude Code wrote the code. | Claude Code checked admin login, the alarm list and the missions page in a browser. Creating or editing through the forms, the buddies page and the phone layout were not checked in a browser. **TODO (Raghav):** what I reviewed, changed or rejected, and why. |
| 2026-11-29 | Raghav Verma | Claude Code | Azure deployment runbook and manual deploy workflow. Claude Code wrote both. | Not run yet. The commands must be checked against the current Azure documentation first. **TODO (Raghav):** what I reviewed, changed or rejected, and why. |
| 2026-11-29 | Raghav Verma | Claude Code | Checked the code against the midterm rubric and the proposal, then fixed the gaps: full mission CRUD, Problem Details errors, 422 for invalid input, database constraints, mission editing in the web app, and document updates. Drafted decision records 0002 and 0003. Claude Code wrote the code and the drafts. | Found while checking: earlier AI-written code returned 400 or 404 where the approved proposal says 422. Sending `null` when editing an alarm or mission caused a 500. The new tests failed before the fixes and passed after them. **TODO (Raghav):** what I reviewed, changed or rejected, and why. |

## Lessons learned
<!-- Where did AI help most? Where did it mislead you? Fill in before each milestone. -->

- **Helped most:** collecting competitor listings and laying out the course checklist against the requirements.
- **Misled or needed correction:** early drafts assumed a two-person team and used a managed backend that may not meet the "own REST API" requirement. Both were caught and changed.
- **Still to verify:** iOS alarm behavior, GDPR points, and the Azure hosting terms. None of these are settled by AI research alone.
