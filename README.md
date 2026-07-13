# beyond-api

A Bun monorepo containing the `api-gateway` service.

## Prerequisites

- [Bun](https://bun.sh/) 1.3 or newer
- Docker with Docker Compose

## Quick start

```sh
cp apps/api-gateway/.env.example apps/api-gateway/.env
bun install
bun run db:up
bun run dev
```

The API gateway listens on `http://localhost:3000` by default.

Check the service and its PostgreSQL connection:

```sh
curl http://localhost:3000/health
```

Example response:

```json
{
  "status": "ok",
  "database": {
    "status": "ok",
    "latencyMs": 1.42
  }
}
```

The endpoint returns `503 Service Unavailable` when the database query fails. Its
latency includes pool acquisition, network, and query time, so the first request
can be slower while Bun opens the initial PostgreSQL connection.

## Commands

| Command | Description |
| --- | --- |
| `bun run dev` | Start the API gateway with file watching |
| `bun run start` | Start the API gateway |
| `bun run test` | Run all workspace tests |
| `bun run typecheck` | Type-check all workspaces |
| `bun run db:up` | Start PostgreSQL in Docker |
| `bun run db:down` | Stop PostgreSQL |
| `bun run db:generate` | Generate Drizzle migrations after schema changes |
| `bun run db:migrate` | Apply Drizzle migrations |

The shared user schema and CRUD model live in `packages/user`. Add future table
definitions there, then run `bun run db:generate` and `bun run db:migrate`.

## Structure

```text
.
├── apps/
│   └── api-gateway/
│       ├── .env.example
│       ├── src/
│       │   ├── db/
│       │   ├── app.ts
│       │   └── index.ts
│       └── drizzle.config.ts
├── packages/
│   └── user/
│       └── src/
├── compose.yaml
└── package.json
```
