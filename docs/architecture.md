# Architecture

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

Technology choices are **proposed** until `decisions/0001-stack.md` is accepted. The mobile framework (Flutter or React Native) is still open.

**On-device exercise check.** For squat and push-up missions, the phone's camera feeds an on-device pose-detection model (for example Google ML Kit Pose Detection). The phone counts reps locally. Frames are never sent to the API or stored. Only the result (`mission_completed`) is synced. This keeps camera data off the server.

## Layers (backend)

The API is a NestJS application with three layers:

1. **Controllers (presentation):** routes, DTO validation, and HTTP status codes. No business logic.
2. **Services (business logic):** alarm rules, mission checks, buddy rules, role and ownership checks, and the agent's tool loop.
3. **Repositories (data access):** database queries through the ORM. Services never see raw database entities in responses; they return DTOs.

Modules: `auth`, `users`, `alarms`, `missions`, `buddies`, `wake-events`, `summary` (LLM), `agent`, `escalation`.

## Authentication & authorization

- Login with email and password. Passwords are hashed with bcrypt or argon2.
- Successful login returns a short-lived JWT access token. The token contains the user ID and role.
- Every protected route checks the token, then checks the role, then checks ownership of the record. All three checks run on the server.
- Admin-only routes require the `admin` role.
- The agent calls the API with the member's token, so it can never do more than the member can.

## Deployment

- **Hosting (proposed):** Microsoft Azure, using Azure for Students credit. The API runs as a Linux container on Azure App Service. The database is Azure Database for PostgreSQL (Flexible Server) in an EU region. The web app is a static build served by Azure Static Web Apps or a second App Service. Final choice depends on the professor's guidance on Azure for the course.
- **Images:** built in CI and pushed to Azure Container Registry.
- **CI/CD:** GitHub Actions builds and tests every pull request. Merging to `main` builds the image and deploys it to App Service.
- **Secrets:** database credentials, JWT signing key, and LLM API key are stored as App Service application settings, not in the repository. CI reads deployment credentials from GitHub Actions secrets.
- **Logs and health:** App Service logs and Application Insights. The API exposes `GET /health`, which checks the database connection.

```mermaid
flowchart LR
    Dev[Push or merge to main] --> CI[GitHub Actions<br/>build, test]
    CI --> ACR[Azure Container Registry]
    ACR --> App[Azure App Service<br/>API container]
    App --> DB[(Azure Database<br/>for PostgreSQL)]
    App --> Logs[App Service logs<br/>and Application Insights]
```
