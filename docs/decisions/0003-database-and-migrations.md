# 0003. Database access and migrations

- **Status:** proposed
- **Date:** 2026-11-29
- **Deciders:** Raghav Verma

## Context
The data is relational: users own alarms, and alarms and missions have a many-to-many relationship. A new environment must be created from migrations and seed data. Important rules should hold even if a bug gets past the API's validation.

## Options considered
1. **Prisma**: creates a typed client and SQL migrations from one schema file, but that file can't describe `CHECK` constraints.
2. **TypeORM**: works well with NestJS and uses classes for tables, but offers weaker type checking for queries.
3. **Plain SQL**: full control, but more code to write and maintain for one developer.

## Decision
We chose **Prisma 6** with PostgreSQL. Migrations are stored in `src/api/prisma/migrations`. Rules that Prisma's schema can't describe are written as SQL `CHECK` constraints in a migration. The container runs `prisma migrate deploy` and the seed script before it starts the API. Integration tests run the same migrations on a real PostgreSQL database.

## Consequences
- A fresh database gets its tables, constraints and default missions automatically.
- The API checks input to give clear errors, and the database is the final safeguard.
- The `CHECK` constraints are only in the migration SQL, not in `schema.prisma`, so check there before changing those rules.
- If a migration fails, the API doesn't start. Someone has to find the cause and fix it first.
- Running migrations at startup suits a single instance. With several instances, they should run as a separate deployment step.
- Prisma 7 needs a different setup, so upgrading is separate work. `npm audit` currently reports issues in the Prisma 6 command-line tool's dependencies.
