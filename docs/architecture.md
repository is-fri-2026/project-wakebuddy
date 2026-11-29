# Architecture

> **Midterm status:** the web app, REST API and PostgreSQL database are built and run locally. The mobile app, agent, LLM summary, escalation job, push notifications and Azure deployment are planned. The diagrams show the finished system.

## Components

```mermaid
flowchart LR
    subgraph Clients
        Web[Web app<br/>React + Vite]
        Mobile[Mobile app<br/>Flutter]
        AgentUI[Agent chat<br/>in web and mobile]
    end
    subgraph Azure["Azure (EU region)"]
        API[REST API<br/>NestJS, App Service]
        Agent[Agent<br/>tool loop inside API]
        Worker[Escalation job<br/>scheduled inside API]
        DB[(Azure Database<br/>for PostgreSQL)]
    end
    LLM[LLM provider<br/>Claude or OpenAI]
    Push[Push providers<br/>APNs and FCM]

    Web -->|HTTPS + JWT| API
    Mobile -->|HTTPS + JWT| API
    AgentUI --> Agent
    Agent -->|tools, member's token| API
    Agent -->|structured prompts| LLM
    API --> DB
    Worker --> DB
    Worker --> Push
    Push -.-> Mobile
```

The stack is accepted in `decisions/0001-stack.md`. The mobile framework (Flutter or React Native) is still open.

**On-device exercise check.** For squat and push-up missions, the phone's camera feeds an on-device pose-detection model (for example Google ML Kit Pose Detection). The phone counts reps locally. Frames are never sent to the API or stored. Only the result (`mission_completed`) is synced. This keeps camera data off the server.

## Layers (backend)

The API is a NestJS application. Each request passes through these layers:

1. **Guards:** check the login and then the role.
2. **Controllers (presentation):** routes, DTO validation, and HTTP status codes. No business logic.
3. **Services (business logic):** alarm, mission, buddy and ownership rules. They query the database through Prisma and return DTOs, never database records. There is no separate repository layer, because Prisma's typed client already does that job.
4. **Error filter:** returns every error as Problem Details (`application/problem+json`). It logs unexpected errors and never sends their details to the client.

Modules built: `auth`, `alarms`, `missions`, `buddies` and `prisma`, plus a health check. Planned: `wake-events`, `summary` (LLM), `agent` and `escalation`.

## Authentication & authorization

- Login with email and password. Passwords are hashed with bcrypt.
- Successful login returns a short-lived JWT access token. The token contains the user ID and role, but the API uses the current role from the database (see `decisions/0002-authentication.md`).
- Every protected route checks the token and then the role, where one is required. Services check who owns the record. All three checks run on the server.
- Admin-only routes require the `admin` role.
- The planned agent will call the API with the member's token, so it can never do more than the member can.

## Deployment (planned)

Nothing is deployed yet. `.github/workflows/deploy.yml` has to be started by hand and has not been run. See `deployment.md`.

- **Hosting:** Microsoft Azure, using Azure for Students credit. The API runs as a Linux container on Azure App Service. The database is Azure Database for PostgreSQL (Flexible Server) in an EU region. The web app is a static build served by Azure Static Web Apps or a second App Service. The professor confirmed Azure is fine; deployment is checked at the final.
- **Images:** built in CI and pushed to Azure Container Registry.
- **CI/CD:** GitHub Actions builds and tests every pull request. Merging to `main` builds the image and deploys it to App Service.
- **Secrets:** database credentials, JWT signing key, and LLM API key are stored as App Service application settings, not in the repository. CI reads deployment credentials from GitHub Actions secrets.
- **Logs and health:** App Service logs and Application Insights. `GET /health` currently only shows that the API is running. A database check will be added before deployment.

```mermaid
flowchart LR
    Dev[Push or merge to main] --> CI[GitHub Actions<br/>build, test]
    CI --> ACR[Azure Container Registry]
    ACR --> App[Azure App Service<br/>API container]
    App --> DB[(Azure Database<br/>for PostgreSQL)]
    App --> Logs[App Service logs<br/>and Application Insights]
```
