# Skillix backend

The Express API exposes `GET /api/health`. It uses a shared Prisma client to check PostgreSQL. Event and registration routes are planned in the [API contract](../docs/API_CONTRACT.md).

## Run locally

Use Node.js 24, npm and PostgreSQL 16. Run the commands below from `backend/`. If you already have a local PostgreSQL server, create separate development and test databases there and use their URLs. With Docker, you can start a local development database and create the test database once with these commands.

```sh
docker run --name skillix-pg -d -p 127.0.0.1:5432:5432 \
  -e POSTGRES_USER=skillix -e POSTGRES_PASSWORD=skillix -e POSTGRES_DB=skillix postgres:16
# Wait for PostgreSQL to accept connections before creating the test database.
docker exec skillix-pg pg_isready -U skillix
docker exec skillix-pg createdb -U skillix skillix_test
```

Copy the example only on first setup. Adjust the local URLs in `.env` to match your databases and frontend origin.

```sh
cp .env.example .env
npm ci
npm run db:generate
npm run db:deploy
npm run dev
```

Open [the health route](http://localhost:4000/api/health). A successful query returns HTTP 200 and `data.database.status` set to `connected`. HTTP 503 means PostgreSQL could not answer the probe. Check your connection settings and server. Invalid startup configuration exits with the names of the affected variables.

## Before a PR

```sh
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

Vitest and Supertest exercise the HTTP contract. Set `TEST_DATABASE_URL` to a dedicated PostgreSQL database for the live query test. Without this setting, Vitest skips that test. CI uses a fresh database and runs the full suite.

Run `npm run format` to apply Prettier. To test compiled code, stop the development process and run `npm start`.

## Changing the database

The initial schema configures the client and provider. Domain models arrive with their migrations. Edit `prisma/schema.prisma`, run `npm run db:migrate -- --name describe_change` against your development database, review the SQL, then regenerate the client. Commit the schema and migration together. Use `npm run db:deploy` to apply committed migrations to the database selected by `DATABASE_URL`.
