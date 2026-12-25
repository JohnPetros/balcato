---
title: Dashboard Reconciliation Failure Measurement — plan
spec: ./spec.md
spec_revision: 2
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-25
---

# Plan — Dashboard Reconciliation Failure Measurement

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| T1 | Core contracts, comparison use case with its tests, and Analytics boundary check | Direct | none | completed | Reassigned from core-reconciliation-builder: implemented directly, small cohesive scope |
| T2 | PDV batch reading above 500 orders and isolated source totals through the facts adapter | Direct | T1 | completed | Reassigned from pdv-sales-facts-builder: implemented directly, small cohesive scope |
| T3 | Analytics persistence, module wiring, seed reset and migration | Direct | T1 | completed | Reassigned from analytics-persistence-builder: implemented directly, small cohesive scope |
| T4 | Route integration with database-backed proof, and PRD alignment | Direct | T2, T3 | completed | none |
| T5 | Lean order batches, with their row types and mapping | Direct | T1 | completed | Revision 2, FND-07 |

## Progress

### packages/core

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/package.json` | Modify | T1 | FR-03, AC-12 | completed | none |
| `packages/core/src/analytics/domain/entities/analytics-reconciliation-failure.ts` | Create | T1 | FR-03, FR-05 | completed | none |
| `packages/core/src/analytics/domain/entities/analytics-reconciliation-failure-create.ts` | Create | T1 | FR-03, FR-05 | completed | none |
| `packages/core/src/analytics/domain/entities/index.ts` | Create | T1 | FR-03 | completed | none |
| `packages/core/src/analytics/domain/entities/fakers/analytics-reconciliation-failure-faker.ts` | Create | T1 | AC-01 | completed | none |
| `packages/core/src/analytics/domain/entities/fakers/index.ts` | Create | T1 | AC-01 | completed | none |
| `packages/core/src/analytics/domain/structures/analytics-reconciliation-failure-kind.ts` | Create | T1 | FR-03 | completed | none |
| `packages/core/src/analytics/domain/structures/analytics-sales-source-totals.ts` | Create | T1 | FR-01 | completed | none |
| `packages/core/src/analytics/domain/structures/index.ts` | Modify | T1 | FR-01, FR-03 | completed | none |
| `packages/core/src/analytics/interfaces/analytics-reconciliation-failures-repository.ts` | Create | T1 | FR-03 | completed | none |
| `packages/core/src/analytics/interfaces/analytics-sales-facts-provider.ts` | Modify | T1 | FR-01, FR-06 | completed | none |
| `packages/core/src/analytics/interfaces/index.ts` | Modify | T1 | FR-03 | completed | none |
| `packages/core/src/analytics/use-cases/get-sales-analytics-use-case.ts` | Modify | T1 | FR-01, FR-02, FR-03, FR-04, FR-06, FR-10, AC-14 | completed | Reopened by FND-07 |
| `packages/core/src/analytics/use-cases/tests/get-sales-analytics-use-case.test.ts` | Modify | T1 | AC-01, AC-02, AC-03, AC-04, AC-05, AC-09, AC-10, AC-14 | completed | Reopened by FND-07 |
| `packages/core/src/pdv/domain/structures/order-activity.ts` | Create | T5 | FR-10 | completed | none |
| `packages/core/src/pdv/domain/structures/order-totals.ts` | Create | T1 | FR-01 | completed | none |
| `packages/core/src/pdv/domain/structures/index.ts` | Modify | T1 | FR-01, FR-10 | completed | Reopened by FND-07 |
| `packages/core/src/pdv/interfaces/orders-repository.ts` | Modify | T1 | FR-01, FR-10 | completed | Reopened by FND-07 |

### apps/server

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/analytics/analytics.module.ts` | Modify | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/constants/analytics-repositories.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/constants/index.ts` | Modify | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/analytics-database.module.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/analytics-seeder.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/index.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/drizzle/index.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/drizzle/models/analytics-period-model.ts` | Create | T3 | FR-03, AC-08 | completed | none |
| `apps/server/src/analytics/database/drizzle/models/analytics-reconciliation-failure-kind-model.ts` | Create | T3 | FR-03, AC-08 | completed | none |
| `apps/server/src/analytics/database/drizzle/models/analytics-reconciliation-failure-model.ts` | Create | T3 | FR-03, FR-05, AC-08 | completed | none |
| `apps/server/src/analytics/database/drizzle/models/index.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/drizzle/types/entities/drizzle-analytics-reconciliation-failure.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/drizzle/types/entities/index.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/drizzle/types/index.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/drizzle/mappers/drizzle-analytics-reconciliation-failure-mapper.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/drizzle/mappers/index.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/database/drizzle/repositories/drizzle-analytics-reconciliation-failures-repository.ts` | Create | T3 | FR-03, FR-07 | completed | Reopened by FND-08 |
| `apps/server/src/analytics/database/drizzle/repositories/index.ts` | Create | T3 | FR-03 | completed | none |
| `apps/server/src/analytics/fixtures/analytics-module-fixture.ts` | Modify | T4 | AC-01, AC-06, AC-12 | completed | none |
| `apps/server/src/analytics/rest/controllers/get-sales-analytics.controller.ts` | Modify | T4 | FR-03 | completed | none |
| `apps/server/src/analytics/rest/controllers/tests/get-sales-analytics.controller.test.ts` | Modify | T4 | AC-01, AC-05, AC-06, AC-07, AC-09, AC-10, AC-11, AC-12, AC-14 | completed | Reopened by FND-08 and FND-09 |
| `apps/server/src/pdv/database/drizzle/types/entities/order-activity.ts` | Create | T5 | FR-10 | completed | none |
| `apps/server/src/pdv/database/drizzle/types/entities/index.ts` | Modify | T5 | FR-10 | completed | none |
| `apps/server/src/pdv/database/drizzle/mappers/drizzle-order-mapper.ts` | Modify | T5 | FR-10 | completed | none |
| `apps/server/src/pdv/database/drizzle/repositories/drizzle-orders-repository.ts` | Modify | T2 | FR-01, FR-06, FR-08, FR-10, AC-15 | completed | Reopened by FND-07 |
| `apps/server/src/shared/provision/analytics/pdv-analytics-sales-facts-provider.ts` | Modify | T2 | FR-01, FR-06, FR-07, FR-10 | completed | Reopened by FND-07 |
| `apps/server/src/shared/database/seed.ts` | Modify | T3 | FR-03 | completed | none |
| `apps/server/src/shared/database/drizzle/schema.ts` | Modify | T3 | FR-03 | completed | none |
| `apps/server/src/shared/database/drizzle/migrations/0039_analytics_reconciliation_failures.sql` | Generate | T3 | FR-03, AC-08 | completed | none |
| `apps/server/src/shared/database/drizzle/migrations/meta/0039_snapshot.json` | Generate | T3 | FR-03 | completed | none |
| `apps/server/src/shared/database/drizzle/migrations/meta/_journal.json` | Generate | T3 | FR-03 | completed | none |

### Repository root and documentation

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `.dependency-cruiser.mjs` | Modify | T1 | FR-09, AC-13 | completed | none |
| `documentation/prds/analytics.md` | Modify | T4 | FR-03, FR-06 | completed | none |

## Criteria without a contracted path

- None
