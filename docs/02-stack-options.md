# Step 2: Stack Options (draft, needs approval)

Nothing is scaffolded yet. This is a proposal for you to approve.

## Mobile framework (Android + iOS)

| Option | Pros | Cons | Fit |
|---|---|---|---|
| **Flutter (Dart)** — recommended | One codebase for both platforms; strong UI; Dart is easy to learn; community alarm plugins exist (e.g., `alarm_kit` for iOS AlarmKit) | Team must learn Dart; UI is drawn by Flutter, not native | Best for a student team building two platforms with one codebase |
| React Native (TypeScript) | JavaScript/TypeScript skills transfer; large ecosystem | Native alarm and background behaviour needs native modules | Good if the team already knows JS |
| Kotlin Multiplatform + SwiftUI | Native UI on each platform; shared business logic | Two UI codebases; more work for a student team | Better for a longer-term product, not a course project |
| Native only (Kotlin + Swift) | Full access to alarm APIs | Two codebases, double the work | Only if the alarm features need deep platform control |

Source notes: vendor blogs describe Flutter as suited to startups and MVPs, React Native as fastest for teams with JS skills, and KMP as better for long-term enterprise work. Treat these as directional.

## Backend and data

- **Supabase (Postgres, auth, storage)**, hosted in an EU region (e.g., Frankfurt). Row-level security protects per-user data. Good fit for a student team.
- Alternative: Firebase. Easy setup, but data hosting and the US parent company need GDPR review.

## AI coach

- An LLM API (Claude or OpenAI) called from the backend, never from the app, so API keys are not shipped to the phone.
- Privacy option: send only summarised sleep features to the model, not raw sleep logs. Keep raw data on-device.

## Sleep data

- Local storage on the device (e.g., SQLite via Drift in Flutter) as the default.
- Optional import from Apple Health (HealthKit) and Google Health Connect, with explicit consent.

## Notifications and escalation

- Push notifications: APNs (iOS) and FCM (Android).
- Escalation ("friend notified if still in bed"): backend job that checks wake confirmation and sends a push to the chosen friend, with consent from both users.

## Proposed stack (recommendation)

| Layer | Choice |
|---|---|
| Mobile | Flutter (Dart) |
| Alarm | Flutter alarm plugin + iOS AlarmKit (iOS 26+); verify alarm behaviour on both platforms first |
| Local data | SQLite (Drift) |
| Backend | Supabase (EU region) |
| AI | Claude or OpenAI API via backend |
| Push | FCM + APNs |
| Analytics | None or privacy-friendly, no third-party tracking |

## Open questions for you

1. Does your team already know a language? (Dart, JavaScript, Kotlin, Swift). This matters more than the framework rankings.
2. Is iOS a must for the demo, or is Android-first acceptable?
3. Do you need a live demo on real phones, or is a simulator enough for the professor?
