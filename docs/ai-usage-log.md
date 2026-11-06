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

## Lessons learned
<!-- Where did AI help most? Where did it mislead you? Fill in before each milestone. -->

- **Helped most:** collecting competitor listings and laying out the course checklist against the requirements.
- **Misled or needed correction:** early drafts assumed a two-person team and used a managed backend that may not meet the "own REST API" requirement. Both were caught and changed.
- **Still to verify:** iOS alarm behavior, GDPR points, and the Azure hosting terms. None of these are settled by AI research alone.
