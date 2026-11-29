# Project Proposal: WakeBuddy

**Team:** Raghav Verma (solo)
**Milestone:** Proposal (week 4)
**Status:** Passed (week 4). Updated 2026-11-29 after the professor's feedback: S2 and S3 are now Must, and cloud deployment moved into the midterm.

## Problem

Students who sleep through their alarms miss classes, labs, and deadlines. A snooze button is easy to dismiss without waking up, and most alarm apps stop at a sound. Mission-based alarms (for example Alarmy) force a task before the alarm stops, but they don't respond when the user is still not up, and they have no one else to hold them to it.

WakeBuddy makes the user complete a short mission on their phone to stop the alarm. If the user has not dismissed the alarm within a set time, their chosen buddy is notified.

I checked this with desk research before writing the proposal. Mission alarms exist and have large user bases (Alarmy has about 2 million Google Play reviews). Sleep-coaching apps with AI chat also exist. I did not find an app that combines a mission alarm with buddy escalation, but this is a gap in listings, not proof of demand. Surveys and interviews with students are planned and not yet done.

The app does not track sleep or health data. It stores alarm times, mission results, and buddy links only. This avoids the GDPR special-category data rules and the course's sensitive-data restriction.

## Users and roles

| Role | Description | What they can do |
|------|-------------|------------------|
| Member (student) | Sets alarms, completes missions, manages buddies | Create, edit, and delete own alarms. Complete missions to dismiss. Invite and accept buddies. Read own wake history. Chat with the schedule agent. |
| Admin | Operates the platform | Manage the mission catalog. Disable users. View aggregate statistics. Cannot read individual members' wake logs. |

Roles are enforced on the server. Members can only read and change their own data, and a member's request for another member's record returns 404.

## User stories

Format: *As a <role>, I want <goal>, so that <benefit>.* Priority: **M**ust / **S**hould / **C**ould / **W**on't.
Each Must and Should story has a GitHub issue (from the "User story" template), assigned to a milestone and linked here.
Story IDs are kept from the approved proposal so they match the issues. The Priority column is what counts: S2 and S3 are Must.

| # | Story | Priority | Milestone | Issue |
|---|-------|----------|-----------|-------|
| M1 | As a member, I want to create an alarm with a time, weekdays, and at least one mission, so that I wake up on schedule. | M | midterm | #1 |
| M2 | As a member, I want to see my alarms in a paginated list, so that I can manage them. | M | midterm | #2 |
| M3 | As a member, I want to edit or delete my alarms, so that my schedule stays current. | M | midterm | #3 |
| M4 | As a member, I want to complete a mission on my phone to stop a ringing alarm, so that I cannot dismiss it without getting up. | M | final | #4 |
| M5 | As a member, I want to invite a buddy by email, so that someone can check on me. | M | midterm | #5 |
| M6 | As a member, I want my accepted buddy to be notified if I don't dismiss my alarm in time, so that someone knows I need help. | M | final | #6 |
| M7 | As a user, I want to log in and have my role enforced on every request, so that my data is protected. | M | midterm | #7 |
| S1 | As an admin, I want to create, edit, and disable missions, so that the catalog stays current. | S | midterm | #8 |
| S2 | As a member, I want a weekly summary of my wake history, so that I can see my progress. | M | final | #9 |
| S3 | As a member, I want to ask an agent to reschedule my alarms, so that I can change my schedule by describing it. | M | final | #10 |
| S4 | As a member, I want the mobile app to handle missing network without crashing, so that I can still use it on the go. | S | final | #11 |
| S5 | As a member, I want to stop my alarm by doing squats or push-ups in front of my phone camera, so that I have to get up and move. | S | final | #12 |

### Acceptance criteria

**M1: Create an alarm**
- Given I am logged in, when I submit a valid time, weekdays, and at least one mission, then the alarm is saved and the API returns 201.
- Unhappy path: given a missing time or no mission, when I submit, then the API returns 422 with a list of field errors and nothing is saved.

**M2: List my alarms**
- Given I have alarms, when I call `GET /api/alarms?page=1&pageSize=20`, then I get my alarms with pagination metadata.
- Unhappy path: given another member's alarm ID, when I request it, then the API returns 404.

**M3: Edit or delete an alarm**
- Given my alarm, when I send a valid update, then the API returns 200. A delete returns 204.
- Unhappy path: given another member's alarm, when I edit or delete it, then the API returns 404 and nothing changes.

**M4: Dismiss with a mission**
- Given a ringing alarm, when I complete its mission, then the alarm stops and a wake event is recorded with `mission_completed = true`.
- Unhappy path: given a failed or abandoned mission, when I try to dismiss, then the alarm keeps ringing and no snooze is allowed.

**M5: Invite a buddy**
- Given a registered email address, when I invite that member, then the invite is `pending` until they accept.
- Unhappy path: given an unknown email or my own email, when I invite, then the API returns 422 and no invite is created.

**M6: Buddy notification**
- Given my alarm is not dismissed within the escalation window, when the window closes, then my accepted buddy receives a push notification and the wake event is marked `escalated = true`.
- Unhappy path: given a buddy with no push token, when escalation runs, then the event is marked `notification_failed`, the job does not crash, and it does not retry forever.

**M7: Login and roles**
- Given valid credentials, when I log in, then I receive a JWT.
- Unhappy path: given a wrong password, the API returns 401. Given a member calling an admin endpoint, the API returns 403.

**S1: Manage missions** (Should)
- Given I am an admin, when I disable a mission, then it cannot be attached to new alarms.

**S2: Weekly summary** (Must)
- Given my last 7 wake events, when I request a summary, then the output matches the JSON schema. If it doesn't, the system retries once and then shows a plain-text fallback.

**S3: Agent reschedule** (Must)
- Given a request to reschedule, when the agent proposes changes, then nothing is written until I confirm. Delete actions need a second confirmation.

**S4: Offline handling** (Should)
- Given no network, when I try to save, then the app shows a message and keeps the edit to send later.

**S5: Squat or push-up mission** (Should)
- Given an alarm set to 10 squats, when I stand with my full body in the camera view and complete 10 correct reps, then the alarm stops and the wake event records `mission_completed = true`.
- Unhappy path: given poor lighting or my body not visible for 30 seconds, when I try, then the app shows a tip and the alarm keeps ringing. The app offers a math or QR mission as a fallback, so I can always dismiss the alarm.
- Unhappy path: given a video or photo held up to the camera, the rep count may be wrong. This is a known limit, and it is listed in the risks.

## Mobile app use case

**Dismiss a ringing alarm by completing a mission on the phone.** When the alarm rings, I'm half-awake and holding my phone. I complete the mission set on that alarm: a math problem, a QR scan of a sticker I placed in the bathroom, or a set number of squats or push-ups done in front of the phone camera. The phone is the right device because it is the alarm, the camera for the QR scan and the exercise check, and it's with me when I need to wake up.

Exercise missions are checked on the phone. Camera frames are processed on the device and never uploaded. The server only receives the result (mission passed or not).

## AI features

- **LLM feature (structured output):** A weekly wake summary. The input is the member's last seven wake events (time, mission completed, escalated) as structured data. The output is JSON with `summary` (max 300 characters), `on_time_days` (0–7), and `tip`. The backend validates the JSON against a schema before showing it. Invalid output triggers one retry, then a plain-text fallback.
- **Agent task:** "Reschedule my alarms for exam week." The agent (1) reads my alarms using a read-only tool, (2) proposes new times and shows them to me, (3) waits for my explicit confirmation, and (4) only then calls the update tool for each change. Any delete needs a separate confirmation.
- **Guardrails:** The agent calls the API with my token, never an admin token. Its write tools are blocked until confirmation is recorded. It has a maximum number of steps, and every tool call is logged. LLM keys stay on the backend and never reach the web or mobile client.

## Plan

| Milestone | Stories / features |
|-----------|--------------------|
| Midterm (week 8) | M1, M2, M3, M5, M7, S1. REST API with OpenAPI spec, web app for main member and admin flows, JWT auth with role checks, unit and integration tests (at least 3 API integration tests), CI on every PR, Dockerfile. Cloud deployment on Azure (App Service, Azure Database for PostgreSQL) with CD from `main` and a health check, set up in week 7. |
| Final (week 12) | M4, M6, S2, S3, S4, S5. Flutter mobile app against the deployed API. LLM weekly summary (S2) and agent (S3). README, final decision records, and final AI log. |

Solo-work note: the final milestone carries the most risk, so the mobile app is limited to three screens (login, alarms, ringing alarm with mission). The LLM summary and the agent are required, so they are Must and are never cut. If time runs short, S4 and S5 are cut first, and the Won't list is final.

## Risks

| Risk | Impact | What I will do |
|------|--------|----------------|
| iOS cannot block the system alarm the way Android can | High (core mechanic) | Test AlarmKit (iOS 26+) on my iPhone in week 5, before the mobile work starts. Fallback: Android-first demo, iOS uses a notification-based mission. Record the outcome in a decision record. |
| Escalation depends on the phone reporting the dismissal. If the phone is offline or the app is killed, the server does not know. | High (M6) | The app stores the dismissal locally and syncs when online. The server marks an alarm as escalated only after the window closes with no sync. Document this rule in the architecture and test it. |
| Solo workload across API, web, mobile, cloud, and AI | High | Scope fixed by the Must/Should/Won't lists. Cut Should stories first. Keep the web app thin and the mobile app to three screens. |
| Azure student credit runs out or the database is oversized | Medium | Use the smallest database tier. Stop or delete resources when not demoing. Track spend weekly. |
| LLM output is unreliable or slow | Medium | Schema validation, one retry, plain-text fallback, and no LLM calls in the alarm path. |
| Secrets leak in the public repo | High | Use environment variables and Azure app settings. Enable secret scanning in CI. Check the diff before every commit. |
| Business work leaks into the public course repo | Medium | Keep surveys, customer notes, and pricing tests in the private personal repo, not in this repo. |
| Squat or push-up detection is inaccurate (lighting, angle, cheating with a photo or video) | Medium (S5) | It is a Should story with a math or QR fallback, so the alarm can always be dismissed. Test on my own phone in several rooms. Cut it first if it's behind schedule. |
