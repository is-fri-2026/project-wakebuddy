# 0002. Authentication and authorization

- **Status:** proposed
- **Date:** 2026-11-29
- **Deciders:** Raghav Verma

## Context
The web app, and later the mobile app and the agent, all use the same API. Members must only reach their own data, and only admins can change missions. Role changes and deleted accounts should take effect immediately.

## Options considered
1. **Server sessions with cookies**: easy to revoke, but they need session storage and CSRF protection, and are less convenient for a mobile app.
2. **JWT, trusting the role inside the token**: no database lookup on each request, but a deleted user or former admin keeps access until the token expires.
3. **JWT, loading the user from the database on each request**: works the same way for every client and always uses the current role, but adds one query per request.
4. **External login provider (OIDC)**: no passwords to store, but more setup and an outside dependency.

## Decision
We chose **option 3**. `JwtAuthGuard` checks the token's signature and expiry, then loads the user. `RolesGuard` checks the role from the database. Every endpoint needs a login unless it is marked `@Public()`. Services limit queries to the user's own records, so another user's record returns 404. Passwords are hashed with bcrypt, which is slow on purpose and adds a salt to each password.

## Consequences
- Deleting a user or changing their role takes effect on their next request.
- Each request that needs a login makes one extra database query.
- A single token can't be revoked before it expires (1 hour by default). Logging out only removes it from the browser. "Log out everywhere" would need something like a token version stored for each user.
- The web app keeps the token in `sessionStorage`, so a script injection (XSS) bug could expose it.
- Login attempts are not rate limited yet. This must be fixed before a real launch.
