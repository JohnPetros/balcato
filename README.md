<p align="center">
  <img src="documentation/brand/balcato-mark.svg" alt="Balcato logo" width="96" height="96">
</p>

<h1 align="center">Balcato</h1>

Balcato is a multi-tenant SaaS for ice cream and açaí shops. It covers the
administrative and day-to-day work of an establishment: access and onboarding,
subscription, catalog and stock, production, point of sale, invoicing,
indicators and notifications.

The system is a modular monolith. Business modules stay isolated in source and
contracts, but share one backend process and one PostgreSQL database.

## Tech stack

| Area | Technology |
| --- | --- |
| Web | TanStack Start and Router, React, Tailwind CSS, Vite |
| Server | NestJS, Better Auth, Drizzle ORM |
| Data | PostgreSQL (Docker locally, Supabase when deployed) |
| Background jobs | Inngest, fed by a PostgreSQL outbox |
| Email | React Email, Mailpit locally, Resend when deployed |
| Monorepo | pnpm workspaces, Turborepo, Biome, TypeScript |
| Tests | Vitest, Playwright, Stryker mutation tests for the core |

## Repository layout

```text
apps/
├── server/       NestJS backend: REST API, authentication, jobs
└── web/          TanStack Start frontend

packages/
├── core/         Domain entities, events, contracts and use cases
├── validation/   Shared Zod schemas for application boundaries
└── email/        React Email templates and renderers

documentation/    Architecture, modules, PRDs, rules and workflows
scripts/          Repository checks and agent sync scripts
```

## Business modules

| Module | Owns |
| --- | --- |
| Identity | Establishments, users, authentication, access and onboarding |
| Billing | Plans, trials, subscriptions, charges and commercial access |
| MRP | Catalog, stock, recipes and production |
| PDV | Point of sale: sales channels, carts, orders and combos |
| Tax | The establishment's NFC-e documents and fiscal setup |
| Analytics | Operational indicators and the Manager Dashboard |
| Communication | Transactional email and in-product notifications |

Each module's product behavior is described in
[`documentation/prds`](documentation/prds). Ownership rules are in
[`documentation/modules.md`](documentation/modules.md).

## Getting started

### Requirements

- Node.js 20 or later.
- pnpm 9, selected automatically through Corepack.
- Docker Engine with Docker Compose.

### 1. Install dependencies

```bash
corepack enable
```

```bash
pnpm install
```

### 2. Create the environment files

```bash
cp .env.example .env
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
```

The root file configures Docker Compose. The server file holds database, auth,
email and Inngest settings. The web file holds only browser-safe `VITE_`
variables. Never commit `.env` files.

### 3. Start local services

```bash
docker compose up -d
```

This starts PostgreSQL, Mailpit and the Inngest Dev Server. MinIO is optional
and only starts with `docker compose --profile storage up -d`.

### 4. Prepare the database

```bash
pnpm --filter server db:migration:apply
```

```bash
pnpm --filter server db:seed
```

The seed creates the local Manager and Operator accounts. It also resets local
auth users and seed data, so run it only when you want a clean state.

### 5. Run the applications

```bash
pnpm --filter server dev
```

```bash
pnpm --filter web dev
```

### Local addresses

| Service | Address |
| --- | --- |
| Web app | http://localhost:4000 |
| Server API | http://localhost:4444 |
| PostgreSQL | `postgresql://postgres:postgres@localhost:54322/postgres` |
| Mailpit | http://localhost:54324 |
| Inngest Dev Server | http://localhost:8298 |

## Common commands

Run commands from the repository root. Use `--filter` to target one workspace.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs every workspace in development mode |
| `pnpm build` | Builds every workspace |
| `pnpm format` | Formats the repository with Biome |
| `pnpm check:lint` | Lints every workspace |
| `pnpm check:types` | Type-checks every workspace |
| `pnpm check:architecture` | Checks dependency boundaries |
| `pnpm check:complexity` | Checks that a change does not raise complexity past the limits |
| `pnpm check:test-integrity` | Checks that tests were not weakened |
| `pnpm --filter server test` | Runs the server tests |
| `pnpm --filter web test` | Runs the web unit tests |
| `pnpm --filter @balcato/core test` | Runs the core tests |
| `pnpm --filter web exec playwright test <file>` | Runs one browser test file |

CI runs the complete browser suite. Locally, run only the files that cover your
change. The full command list is in
[`documentation/tooling.md`](documentation/tooling.md).

## Branches and releases

`main` is the integration branch, and each merge deploys staging. `production`
changes only through release pull requests cut from `release/vX.Y.Z`. See
[`documentation/github-flow.md`](documentation/github-flow.md) and
[`documentation/infrastructure.md`](documentation/infrastructure.md).

## Documentation

| Document | Read it for |
| --- | --- |
| [`architecture.md`](documentation/architecture.md) | System layers, invariants and integrations |
| [`modules.md`](documentation/modules.md) | Module ownership and boundaries |
| [`rules.md`](documentation/rules.md) | Which coding rules apply to a change |
| [`design.md`](documentation/design.md) | Design tokens and UI guidelines |
| [`tooling.md`](documentation/tooling.md) | Commands, tests and local infrastructure |
| [`sdd.md`](documentation/sdd.md) | The spec-driven delivery workflow |
| [`github-flow.md`](documentation/github-flow.md) | Branches, pull requests and releases |
| [`infrastructure.md`](documentation/infrastructure.md) | Environments and deployment |

AI coding agents should start with [`AGENTS.md`](AGENTS.md).
