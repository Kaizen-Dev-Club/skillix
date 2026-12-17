# Backend Stack Decision

- **Status**: Approved for upcoming implementation
- **Recorded**: 2026-11-16
- **Implementation status**: Documentation and directory skeleton only; no application dependencies, database schema, or server have been initialized.

## Decision

Build a separate backend service using **Node.js, Express.js, TypeScript in strict mode, PostgreSQL, Prisma ORM, and Zod**. Keep the Next.js frontend and the existing feature-module organization. Use Vitest and Supertest for backend tests, with PostgreSQL for database integration tests.

PostgreSQL and Prisma replace the previously proposed document database and ODM. There is no application data to migrate at this stage. Authentication implementation and hosting remain separate setup decisions.

## Rationale and tradeoffs

Users, organizers, events, registrations, and approvals have explicit relationships. PostgreSQL foreign keys and unique constraints can enforce these relationships and registration uniqueness. Transactions let seat allocation and registration creation commit or roll back together. Prisma provides typed database access and version-controlled migrations.

This introduces SQL modeling and migration-review responsibilities for contributors. PostgreSQL does not automatically enforce event capacity across registrations: services must implement concurrency-safe transactions and prove their behavior with database integration tests.

## Implementation requirements

1. During backend scaffolding, pin compatible runtime, Prisma, and driver versions in the manifest and lockfile. Use the schema and migration layout supported by that Prisma version under `backend/prisma/`.
2. Validate `DATABASE_URL` at startup. Publish placeholder configuration only, use separate development/test/production credentials, and reuse one Prisma client per server process.
3. Define User, Event, and Registration models with UUID primary keys, real foreign keys, and a unique Registration `(eventId, studentId)` constraint. Add migrations for database constraints and query indexes; review generated SQL.
4. In a short transaction, lock the event row, validate approval, deadline, duplicate registration, and available capacity, then insert the registration and update any stored registration count. Commit together or roll back together. All seat-changing paths, including future cancellation and capacity edits, must follow the same locking protocol. Keep external calls outside this transaction and handle retryable transaction conflicts with bounded retries.
5. Preserve route paths, response envelopes, and business statuses in the existing API contract. Use UUID example IDs and replace the previous driver-specific health field with PostgreSQL availability.
6. Apply committed migrations to a clean PostgreSQL test database before integration tests. Verify duplicate prevention, competing requests for the last seat, rollback after failed writes, and organizer ownership checks.

## References

- [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
- [PostgreSQL row locking](https://www.postgresql.org/docs/current/explicit-locking.html)
- [Prisma documentation](https://www.prisma.io/docs/orm)
- [Architecture](ARCHITECTURE.md)
- [API contract](API_CONTRACT.md)
