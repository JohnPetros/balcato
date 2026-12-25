---
title: Dashboard Reconciliation Failure Measurement
status: completed
revision: 2
source:
  type: issue
  ref: https://github.com/JohnPetros/balcato/issues/126
scope:
  - packages/core
  - apps/server
  - .dependency-cruiser.mjs
  - documentation/prds/analytics.md
last_updated_at: 2026-12-25
---

# Dashboard Reconciliation Failure Measurement

**Outcome:** delivered in [Pull Request 128](https://github.com/JohnPetros/balcato/pull/128). Dashboard
mismatches are recorded, and sales load for periods with more than 500 orders at less than half of the
previous database connection time. Evidence: [Evaluation](./evaluation.md).

## 1. Context and scope

**Objective:** Balcato can tell when Dashboard totals do not match the orders they come from, and
how often this happens, without any change for the Manager.

**Baseline and gap:** `GetSalesAnalyticsUseCase` derives the summary, the evolution and the channel
groups from one in-memory list of orders. If an order is lost, duplicated or wrongly converted while
that list is loaded, all three sections are wrong together and still agree with each other. Nothing
compares them with the stored orders and nothing records a mismatch. The
`reconciliation-failure` value in `packages/validation` is never emitted, and Analytics owns no
table.

`DrizzleOrdersRepository.findActivityBatch` also fails when it needs a second batch. Its raw SQL sort
value is returned as a string, so building the cursor throws, and the raw `Date` parameters of the
cursor filter cannot be serialized. The selected and preceding periods together may hold at most 500
matching orders; above that, sales analytics are unavailable. Both failing operations were reproduced
in isolation against PostgreSQL, not through the endpoint.

**Depth:** complete. The delivery crosses Core, PDV and Analytics persistence, adds a migration and
changes a transaction-sensitive read.

**Scope:**

- Source scope (Issue 126): compare the selected period's totals with the stored orders, compare the
  evolution and channel groups with the summary, and record each mismatch.
- Absorbed by user decision: the batch reading defect above 500 orders.
- Absorbed by user decision: Analytics joins the Core module boundary check.
- Absorbed by user decision after the PR review (revision 2): the cost of reading many orders. Each
  batch loaded complete orders and the use case kept all of them in memory, while the read held one of
  the server's 3 database connections. On a disposable PostgreSQL, 2,000 simple orders held it for
  about 200 ms, growing in proportion to the orders.

**Exclusions:**

- Reconciliation of the preceding period, margin, product ranking or cancellations.
- Usage, missing-cost, unavailable-source and outdated-data events
  ([Issue 123](https://github.com/JohnPetros/balcato/issues/123)).
- Any screen, endpoint, report or alert that shows recorded failures.
- The share of loads that fail: successful loads are not counted.
- Detection of an order whose stored total disagrees with its lines, or of wrong period boundaries.
  Both sides of the comparison read the same `orders.total` and use the same instants.
- Accounting, cash-flow or payment reconciliation, and PostHog in production.
- Cleanup of the existing controller test cases that call providers directly, beyond the two cases
  this delivery replaces, and boundary checks for `apps/server` modules.

**Resolved decisions and accepted assumptions:**

- A mismatch is internal. The Manager sees the same Dashboard.
- One record represents one establishment, period, local day and kind of mismatch. Repeated
  detections increase its number of occurrences.
- Records have no expiry.
- When a mismatch exists, the response waits for the recording, without a time limit. A slow database
  can delay that response.
- With correct code, real data produces no mismatch, and the evolution and channel comparisons cannot
  fail. They guard against future changes. Tests force mismatches at the facts boundary.
- Staging is seeded again on every deployment, so its records are cleared then. Production records
  are the lasting measurement.

| Source requirement | Coverage | Boundary |
| --- | --- | --- |
| PRQ-02 | partial | Reconciliation of net sales and valid orders for the selected period, and complete reading of its orders. |
| PRQ-04 | partial | Evolution totals agree with the summary. |
| PRQ-06 | partial | Channel totals agree with the summary. |
| PRQ-09 | partial | Only the reconciliation-failure measurement. The other measurements belong to Issue 123. |

## 2. Behavior Contract

| ID | PRQ/source coverage | Required behavior |
| --- | --- | --- |
| FR-01 | PRQ-02, PRQ-09 | On every successful load of Dashboard sales, the System compares the summary's net sales and valid orders with the sum and count of the stored eligible orders. Eligible orders belong to the same establishment, were registered inside the selected period and are not canceled. Both sides describe the same instant of the data. |
| FR-02 | PRQ-04, PRQ-06, PRQ-09 | On the same load, the System compares the evolution totals and the channel totals, each in net sales and valid orders, with the summary. |
| FR-03 | PRQ-09 | Each kind of mismatch found is recorded as a reconciliation failure, separate from the other kinds. The first detection creates the record. A later detection for the same establishment, period, local day and kind increases its occurrences and updates the last detection and the compared values. |
| FR-04 | PRQ-09 | Matching totals record nothing. This includes a period without orders. |
| FR-05 | PRQ-09 | A record belongs to one establishment and holds only its period, the kind, the compared values and counts, the occurrences and the detection times. It holds no order, product, channel, user or customer data. Another establishment's orders never influence a comparison. |
| FR-06 | PRQ-09 | The Manager gets the same response and the same screen with or without a mismatch. A failure of the comparison query or of the recording does not interrupt the Dashboard and adds no step. |
| FR-07 | PRQ-09 | When the comparison query or the recording fails, the server writes one log line per failure. The line identifies the failed operation and the error class. It contains no establishment, period, value, SQL text or query parameter. |
| FR-08 | PRQ-02 (absorbed) | Dashboard sales work for any number of orders in the selected and preceding periods. Every order is read exactly once. |
| FR-09 | User decision 11B (absorbed) | The Core architecture check rejects an import between Analytics and another business module, in either direction, unless it targets that module's domain structures. |
| FR-10 | PRQ-02 (absorbed) | Reading many orders stays economical. Each batch reads only the facts the calculation uses, and the calculation keeps accumulated totals instead of the orders. The sales response stays the same. |

| ID | FR coverage | Requirement | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | FR-01, FR-03 | A lost order is recorded | A Manager's shop with eligible orders, one of which does not reach the Dashboard calculation | The Manager loads sales | One summary mismatch is recorded with the stored totals as expected and the Dashboard totals as actual | Core use-case test and controller test |
| AC-02 | FR-01, FR-03 | A difference only in the count, or only in the value, is recorded | Stored and Dashboard totals that differ in just one of the two | Sales are loaded | One summary mismatch is recorded in each case | Core use-case test |
| AC-03 | FR-02, FR-03 | An evolution mismatch is recorded by itself | Facts whose summary matches the source and channel totals but not the evolution total | Sales are loaded | Exactly one evolution mismatch is recorded, with the summary as expected | Core use-case test |
| AC-04 | FR-02, FR-03 | A channel mismatch is recorded by itself | Facts whose summary matches the source and evolution totals but not the channel total | Sales are loaded | Exactly one channel mismatch is recorded, with the summary as expected | Core use-case test |
| AC-05 | FR-01, FR-02, FR-04 | Matching totals record nothing | Stored registered orders, canceled orders, orders of the preceding period, orders at both period boundaries and another shop's orders | Sales are loaded for each period, and also for a shop without orders | The response is correct and no record exists | Core use-case test and controller test |
| AC-06 | FR-03 | Repetition is one failure | The same mismatch on two loads, then on another period and on another local day | Sales are loaded | The first two loads leave one record with 2 occurrences, the original first detection, the latest detection and the latest compared values. Another period or day creates another record | Controller test |
| AC-07 | FR-05 | Establishments stay isolated | Two shops with different orders, one with a forced mismatch | Both Managers load sales | Only the affected shop has a record, with its own totals | Controller test |
| AC-08 | FR-05 | Records hold only allowed facts | The generated table | Its columns are inspected | They match the Database section exactly | Migration review recorded in Evaluation |
| AC-09 | FR-06, FR-07 | A failed recording is invisible to the Manager | A forced mismatch and a recording that fails | Sales are loaded | Status 200 with the same body as when the recording works, no record, and one safe log line | Core use-case test, controller test and MV-01 |
| AC-10 | FR-06, FR-07 | A failed comparison query is invisible to the Manager | A real PostgreSQL error in the comparison query, inside the read transaction | Sales are loaded | Status 200 with all sales sections, no summary mismatch, the group comparisons still run, and one safe log line | Core use-case test for the missing totals and controller test for the real error |
| AC-11 | FR-06 | Public behavior does not change | A Manager and an Operator | Each requests sales, with a mismatch forced | The Manager's body has no reconciliation field. The Operator gets 403 and nothing is recorded | Controller test |
| AC-12 | FR-08, FR-04 | More than 500 orders work | At least 501 matching orders, several sharing the same registration instant across the batch boundary, plus a canceled order | The Manager loads sales | Status 200, exact value and count, and no record | Controller test |
| AC-13 | FR-09 | The boundary check covers Analytics | The delivered Core package, and a temporary forbidden import in each direction | The architecture check runs | It passes for the delivered code and fails for each temporary import | Command output recorded in Evaluation |
| AC-14 | FR-10 | The lean, batched read does not change the result | The same facts in one batch and split across several; and a stored order with several lines, one without cost | Sales are loaded | Both results are identical in every section. The stored order gives exact product rows, affected products and channel | Core use-case test and controller test |
| AC-15 | FR-10 | The read costs less | The same 2,000 stored orders, on commit `9789cb5a` and on the revised code, with the same fixed clock | Sales are loaded for 90 days | The connection is held for less than half of the previous time, and both response bodies are equal | Measurement on a disposable PostgreSQL recorded in Evaluation |

There is no Design Contract: no screen, text or state changes.

## 3. Technical Contract

### packages/core

#### Domain

Proposed Analytics declarations, one exported type per file:

```ts
// domain/structures/analytics-reconciliation-failure-kind.ts
export const AnalyticsReconciliationFailureKind = {
  Summary: 'summary',
  Evolution: 'evolution',
  Channels: 'channels',
} as const

// domain/structures/analytics-sales-source-totals.ts
export type AnalyticsSalesSourceTotals = {
  readonly netSalesCents: number
  readonly validOrders: number
}

// domain/entities/analytics-reconciliation-failure.ts
export type AnalyticsReconciliationFailure = Entity & {
  establishmentId: string
  period: AnalyticsPeriod
  localDate: string
  periodStartAt: Date
  periodEndAt: Date
  kind: AnalyticsReconciliationFailureKind
  expectedNetSalesCents: number
  actualNetSalesCents: number
  expectedValidOrders: number
  actualValidOrders: number
  occurrences: number
  firstDetectedAt: Date
  lastDetectedAt: Date
}

// domain/entities/analytics-reconciliation-failure-create.ts
export type AnalyticsReconciliationFailureCreate = Omit<
  AnalyticsReconciliationFailure,
  'id' | 'occurrences' | 'firstDetectedAt' | 'lastDetectedAt'
> & { detectedAt: Date }
```

`localDate` is `selected.localEndDate`: the establishment's local day of the load, as `YYYY-MM-DD`.
For the summary kind, expected values come from the stored orders. For the group kinds, they come from
the summary.

PDV gains a structure `OrderTotals` with `totalCents` and `count`. Analytics does not import it; the
server adapter translates it.

PDV also gains `OrderActivity`, the lean read of one order for period activity:

```ts
// domain/structures/order-activity.ts
export type OrderActivity = {
  readonly orderId: string
  readonly createdAt: Date
  readonly status: OrderStatus
  readonly canceledAt: Date | null
  readonly total: number
  readonly channel: Pick<SalesChannelSnapshot, 'channelId' | 'name'> | null
  readonly lines: readonly {
    readonly productId: string
    readonly productName: string
    readonly quantity: number
    readonly allocatedNetSalesCents: number
    readonly cogsCents: number | null
  }[]
}
```

It is a view of an existing order, so it names the identifier `orderId` and is not an entity.

#### Use cases

`GetSalesAnalyticsUseCase` receives `AnalyticsReconciliationFailuresRepository` as a new constructor
dependency. Its request, result and authorization do not change. The comparison is private to this use
case, because no other use case shares it.

1. Authorization, the current instant, the intervals and the facts are resolved as today. The facts
   provider now also resolves with the source totals of the selected period, or `null`.
   Inside `consume`, each fact is added to running totals: the selected and preceding aggregates, the
   cancellations and the evolution buckets, whose limits are computed before the read. No fact is kept
   after its batch, so memory depends on distinct products, channels and buckets, not on orders.
2. The use case builds the `SalesAnalytics` result from those totals.
3. It compares net sales and valid orders for each kind, in the fixed order summary, evolution,
   channels. A `null` source total skips only the summary kind.
4. With no mismatch it calls no repository method. Otherwise it calls `addOccurrences` once with all
   mismatches, awaits it and ignores its rejection.
5. It returns the result from step 2 unchanged.

`detectedAt` is the instant already read from `DatetimeProvider`; the clock is not read again.
`establishmentId` is the resolved context's. The recording runs only after the facts provider has
resolved, never inside its `consume` callback.

#### Interfaces

| Contract | Change |
| --- | --- |
| `AnalyticsSalesFactsProvider.forEachBatch` | Resolves with `AnalyticsSalesSourceTotals \| null` for `selected`, taken from the same snapshot as the batches. `null` means the comparison query failed. Errors of the batches still reject. |
| `AnalyticsReconciliationFailuresRepository` (new) | `addOccurrences(inputs)`, `findMany(establishmentId)` and `removeAll()`. |
| `OrdersRepository` | New read `findRegisteredTotals({ establishmentId, startAt, endAt })` returning `OrderTotals` for registered orders in `[startAt, endAt)`. If it fails, the surrounding snapshot stays usable and the caller may continue reading or finish it. `findActivityBatch` keeps its input and opaque cursor, and resolves with `{ activities, nextCursor }`, where `activities` are `OrderActivity` values instead of complete `Order` entities. Analytics is its only consumer. |

`addOccurrences` is an accumulator, not an insert, so it does not use the name `addMany`. Each input
atomically adds one occurrence to its key: establishment, period, local day and kind. The first
occurrence creates the record. The call runs one statement and returns the resulting entities. Callers
send at least one input; the use case never calls it without a mismatch. One call never contains the same key twice. `findMany` supports the persistence
proof of the route tests; no product surface consumes it.

New package exports: `./analytics/domain/entities` for the server persistence layer and
`./pdv/domain/entities/fakers` for the server route tests.

The Core module list of `.dependency-cruiser.mjs` gains `analytics`. A trial run with that list passed
with no violation on the current code.

### apps/server

#### REST

`GET /analytics/sales` keeps its route, `period` query, Manager-only authorization, response and error
semantics, so no `.rest` example changes. The controller only injects the new repository through its
token and passes it to the use case.

#### Database

New Analytics-owned table `analytics_reconciliation_failures`:

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | Primary key, `defaultRandom()` |
| `establishment_id` | `uuid not null` | Plain identifier, without a foreign key to Identity |
| `period` | enum `analytics_period not null` | The four `AnalyticsPeriod` values |
| `local_date` | `date not null` | String mode |
| `period_start_at`, `period_end_at` | `timestamptz not null` | Selected interval of the latest detection |
| `kind` | enum `analytics_reconciliation_failure_kind not null` | Values of the Core kind |
| `expected_net_sales_cents`, `actual_net_sales_cents` | `bigint not null` | Number mode |
| `expected_valid_orders`, `actual_valid_orders` | `integer not null` | |
| `occurrences` | `integer not null default 1` | Check: greater than 0 |
| `first_detected_at`, `last_detected_at` | `timestamptz not null` | Check: last is not before first |

The unique index `analytics_reconciliation_failures_detection_unique` covers `establishment_id`,
`period`, `local_date` and `kind`. It also serves the lookup by establishment.

On a conflict with that index, the statement sets `occurrences` to its current value plus 1,
`last_detected_at` to the greater of the stored and new instants, and the compared values and interval
to the new ones. `first_detected_at` never changes. Concurrent loads therefore lose no occurrence, and
the fixed order of kinds keeps their row locks in the same sequence.

The repository uses the shared database client outside any transaction context. Recording inside the
PDV snapshot is forbidden: that transaction is read only, and a second connection taken while it is
held can exhaust the pool of 3.

`AnalyticsDatabaseModule` binds the repository to an `ANALYTICS_REPOSITORIES` symbol token and exports
it with `AnalyticsSeeder`. The seeder exposes `clear()` and `run()`. `seed.ts` calls its `clear()` with
the other modules before any `run()`; there are no development records to insert.

The migration only adds two enums and one table, and needs no backfill:

```bash
pnpm --filter server db:migration:generate --name analytics_reconciliation_failures
```

If the server runs before the migration is applied, recordings fail safely under FR-06.

PDV changes in `DrizzleOrdersRepository`:

- `findActivityBatch` decodes the sort value and encodes the cursor instant through the
  `orders.created_at` column type. Order, filters, tie-break by `id` and page size stay the same. The
  cursor has millisecond precision, which matches every application write to `created_at` and
  `canceled_at`.
- `findActivityBatch` reads each batch with two queries: the needed columns of `orders`, then the needed
  columns of `order_lines` for those orders, ordered by `position`. It no longer reads
  accompaniments, consumptions, cost components, discounts or restorations. `DrizzleOrderMapper` maps
  the rows. Filters, order, tie-break and page size stay the same. The consistency of cancellation
  fields now relies on the table's check constraint, and stray restoration rows, which affect no sales
  figure, no longer make sales unavailable.
- `findRegisteredTotals` runs one aggregate over `orders`, filtered by establishment, registered status
  and `[startAt, endAt)`. It converts the `numeric(18,2)` sum to cents in SQL and casts it to `bigint`, so the
  conversion is exact before any JavaScript number exists. The index `pdv_orders_establishment_status_created_page_idx` serves it.
- The aggregate runs in a nested transaction (a savepoint). A PostgreSQL error there leaves the outer
  snapshot usable. Without the savepoint, the same error makes the whole read fail even when it is
  caught. Both cases were verified against PostgreSQL.

#### Provision

`PdvAnalyticsSalesFactsProvider` calls `findRegisteredTotals` for `selected` inside the existing
`readSnapshot` callback, after the last batch, and returns the translated totals. It catches only that
call's error, writes the FR-07 log line and returns `null`. Every other failure still becomes
`ServiceUnavailableError`.

The FR-07 lines use the Nest `Logger`, as the other server adapters do. The bootstrap logger keeps
console output in every environment, as
[Server App Layer](../../../../../rules/server-app-layer-rules.md) requires, so the lines exist in
production. The provider logs a failed
comparison. The reconciliation repository logs a failed `addOccurrences` and rejects with a
`ServiceUnavailableError` with fixed text, so no query detail crosses into Core. Core does not log: its
telemetry contract has no field for this operation and reaches Sentry only in staging. Messages are fixed text plus the error class name. The Drizzle error message must never be
logged: it contains the query and its parameters.

### Path map

#### packages/core

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/core/package.json` | Modify | FR-03, AC-12 | Export the Analytics entities and the PDV entity fakers |
| `packages/core/src/analytics/domain/entities/analytics-reconciliation-failure.ts` | Create | FR-03, FR-05 | Recorded failure |
| `packages/core/src/analytics/domain/entities/analytics-reconciliation-failure-create.ts` | Create | FR-03, FR-05 | Input of one detection |
| `packages/core/src/analytics/domain/entities/index.ts` | Create | FR-03 | Barrel |
| `packages/core/src/analytics/domain/entities/fakers/analytics-reconciliation-failure-faker.ts` | Create | AC-01 | Test data for the use-case test |
| `packages/core/src/analytics/domain/entities/fakers/index.ts` | Create | AC-01 | Barrel |
| `packages/core/src/analytics/domain/structures/analytics-reconciliation-failure-kind.ts` | Create | FR-03 | Kinds of mismatch |
| `packages/core/src/analytics/domain/structures/analytics-sales-source-totals.ts` | Create | FR-01 | Totals of the stored orders |
| `packages/core/src/analytics/domain/structures/index.ts` | Modify | FR-01, FR-03 | Export the new structures |
| `packages/core/src/analytics/interfaces/analytics-reconciliation-failures-repository.ts` | Create | FR-03 | Persistence contract |
| `packages/core/src/analytics/interfaces/analytics-sales-facts-provider.ts` | Modify | FR-01, FR-06 | Resolve with the source totals or null |
| `packages/core/src/analytics/interfaces/index.ts` | Modify | FR-03 | Export the repository contract |
| `packages/core/src/analytics/use-cases/get-sales-analytics-use-case.ts` | Modify | FR-01, FR-02, FR-03, FR-04, FR-06, FR-10, AC-14 | Accumulate per batch, compare, record and ignore a failed recording |
| `packages/core/src/analytics/use-cases/tests/get-sales-analytics-use-case.test.ts` | Modify | AC-01, AC-02, AC-03, AC-04, AC-05, AC-09, AC-10, AC-14 | Behavior of the comparison and of the batches |
| `packages/core/src/pdv/domain/structures/order-activity.ts` | Create | FR-10 | Lean read of one order |
| `packages/core/src/pdv/domain/structures/order-totals.ts` | Create | FR-01 | Aggregate returned by PDV |
| `packages/core/src/pdv/domain/structures/index.ts` | Modify | FR-01, FR-10 | Export the aggregate and the lean read |
| `packages/core/src/pdv/interfaces/orders-repository.ts` | Modify | FR-01, FR-10 | New aggregate read and lean batches |

#### apps/server

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `apps/server/src/analytics/analytics.module.ts` | Modify | FR-03 | Import the Analytics database module |
| `apps/server/src/analytics/constants/analytics-repositories.ts` | Create | FR-03 | Repository token |
| `apps/server/src/analytics/constants/index.ts` | Modify | FR-03 | Export the token |
| `apps/server/src/analytics/database/analytics-database.module.ts` | Create | FR-03 | Bind and export the repository and seeder |
| `apps/server/src/analytics/database/analytics-seeder.ts` | Create | FR-03 | Module reset and seed entry point |
| `apps/server/src/analytics/database/index.ts` | Create | FR-03 | Barrel |
| `apps/server/src/analytics/database/drizzle/index.ts` | Create | FR-03 | Barrel |
| `apps/server/src/analytics/database/drizzle/models/analytics-period-model.ts` | Create | FR-03, AC-08 | Period enum |
| `apps/server/src/analytics/database/drizzle/models/analytics-reconciliation-failure-kind-model.ts` | Create | FR-03, AC-08 | Kind enum |
| `apps/server/src/analytics/database/drizzle/models/analytics-reconciliation-failure-model.ts` | Create | FR-03, FR-05, AC-08 | Table |
| `apps/server/src/analytics/database/drizzle/models/index.ts` | Create | FR-03 | Barrel |
| `apps/server/src/analytics/database/drizzle/types/entities/drizzle-analytics-reconciliation-failure.ts` | Create | FR-03 | Row type |
| `apps/server/src/analytics/database/drizzle/types/entities/index.ts` | Create | FR-03 | Barrel |
| `apps/server/src/analytics/database/drizzle/types/index.ts` | Create | FR-03 | Barrel |
| `apps/server/src/analytics/database/drizzle/mappers/drizzle-analytics-reconciliation-failure-mapper.ts` | Create | FR-03 | Row to entity |
| `apps/server/src/analytics/database/drizzle/mappers/index.ts` | Create | FR-03 | Barrel |
| `apps/server/src/analytics/database/drizzle/repositories/drizzle-analytics-reconciliation-failures-repository.ts` | Create | FR-03, FR-07 | Atomic recording and safe log line |
| `apps/server/src/analytics/database/drizzle/repositories/index.ts` | Create | FR-03 | Barrel |
| `apps/server/src/analytics/fixtures/analytics-module-fixture.ts` | Modify | AC-01, AC-06, AC-12 | Seed orders and read the recorded failures |
| `apps/server/src/analytics/rest/controllers/get-sales-analytics.controller.ts` | Modify | FR-03 | Inject the repository |
| `apps/server/src/analytics/rest/controllers/tests/get-sales-analytics.controller.test.ts` | Modify | AC-01, AC-05, AC-06, AC-07, AC-09, AC-10, AC-11, AC-12, AC-14 | Database-backed route proof |
| `apps/server/src/pdv/database/drizzle/types/entities/order-activity.ts` | Create | FR-10 | Row types of the lean read |
| `apps/server/src/pdv/database/drizzle/types/entities/index.ts` | Modify | FR-10 | Barrel |
| `apps/server/src/pdv/database/drizzle/mappers/drizzle-order-mapper.ts` | Modify | FR-10 | Rows to the lean read |
| `apps/server/src/pdv/database/drizzle/repositories/drizzle-orders-repository.ts` | Modify | FR-01, FR-06, FR-08, FR-10, AC-15 | Cursor correction, isolated aggregate and lean batches |
| `apps/server/src/shared/provision/analytics/pdv-analytics-sales-facts-provider.ts` | Modify | FR-01, FR-06, FR-07, FR-10 | Return the source totals and map the lean read |
| `apps/server/src/shared/database/seed.ts` | Modify | FR-03 | Clear the new table |
| `apps/server/src/shared/database/drizzle/schema.ts` | Modify | FR-03 | Re-export the Analytics models |
| `apps/server/src/shared/database/drizzle/migrations/0039_analytics_reconciliation_failures.sql` | Generate | FR-03, AC-08 | Table and enums; the number follows the journal at generation |
| `apps/server/src/shared/database/drizzle/migrations/meta/0039_snapshot.json` | Generate | FR-03 | Drizzle snapshot |
| `apps/server/src/shared/database/drizzle/migrations/meta/_journal.json` | Generate | FR-03 | Drizzle journal |

#### Repository root and documentation

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `.dependency-cruiser.mjs` | Modify | FR-09, AC-13 | Add Analytics to the Core business modules |
| `documentation/prds/analytics.md` | Modify | FR-03, FR-06 | Approved PRQ-09 statements, applied before this Spec |

### Cross-layer flow and decisions

One load runs in this order: authorize, open the PDV snapshot, read every batch, run the aggregate in
its savepoint, close the snapshot, build the result, compare, record only when something differs, and
respond. PDV stays the only owner of orders. Analytics decides what a mismatch is and owns its records.

| Decision | Chosen approach | Alternative | Reason and accepted trade-off |
| --- | --- | --- | --- |
| Where failures are kept | Analytics table in PostgreSQL | Sentry metric or server logs | Works in production and can be counted. It replaces, for this measurement only, the original Dashboard Spec's choice of keeping no measurement records. |
| What totals are compared with | Aggregate computed by PostgreSQL in the same snapshot | Recalculation over the loaded orders | Detects lost, duplicated or wrongly converted orders, at the cost of one more query per load. |
| How the aggregate reaches Core | `forEachBatch` resolves with it | Separate provider method | A separate method would use another snapshot and report false mismatches. |
| Repetition | One record with occurrences | One record per load | The Dashboard reloads stale data when the page regains focus, so records per load would count visits. The previous compared values are overwritten. |
| Cost of reading many orders | Lean batches and running totals in the use case | Group in SQL, or keep complete orders | SQL grouping would move the product, margin and time-zone rules out of the Core use case. The connection is still held in proportion to the orders, but for a fraction of the time. |
| Recording and the response | Await and ignore the error | Do not await, or limit the wait | Nothing is lost on shutdown and tests stay deterministic. A slow database delays only responses with a mismatch. |

## 4. Verification Contract

| Acceptance | Checker and permitted boundary | Expected assertion | Evidence target |
| --- | --- | --- | --- |
| AC-01 | `get-sales-analytics-use-case.test.ts` with mocked contracts; `get-sales-analytics.controller.test.ts` over HTTP and PostgreSQL | One summary mismatch with exact expected and actual values and counts | evaluation.md |
| AC-02 | Use-case test | Value-only and count-only differences each produce one summary mismatch | evaluation.md |
| AC-03 | Use-case test with fractional amounts whose sum depends on grouping | Only the evolution kind is sent to the repository | evaluation.md |
| AC-04 | Use-case test with the same technique across channels | Only the channels kind is sent to the repository | evaluation.md |
| AC-05 | Use-case test for all four periods and no orders; controller test with real orders | `addOccurrences` is not called; no stored record | evaluation.md |
| AC-06 | Controller test with a controlled clock | Occurrences, first and last detection, latest values, and separate records per period and day | evaluation.md |
| AC-07 | Controller test with two establishments | Records only for the affected one | evaluation.md |
| AC-08 | Review of the generated SQL | Columns, enums, checks and unique index match section 3 | evaluation.md |
| AC-09 | Use-case test with a rejected `addOccurrences`; controller test with a real database error; MV-01 | Same result and body, status 200, one log line without forbidden data | evaluation.md |
| AC-10 | Use-case test with `null` totals; controller test with a real database error | Status 200 and complete sections, group comparisons still run, one log line | evaluation.md |
| AC-11 | Controller test | Unchanged body keys; 403 and no record for the Operator | evaluation.md |
| AC-12 | Controller test over HTTP and PostgreSQL | Status 200, exact totals, no record | evaluation.md |
| AC-13 | `check:architecture` of Core on the candidate and on two temporary imports | Pass, then one violation per import; the imports are removed | evaluation.md |
| AC-14 | Use-case test with the same facts in one batch and in several; controller test over HTTP and PostgreSQL | Equal results; exact product names, quantities, values, costs, affected products and channel | evaluation.md |
| AC-15 | Temporary measurement over the real route and PostgreSQL, before and after; removed afterwards, because a time limit in the suite would be unstable | Time inside the snapshot, median of 3 loads after a warm-up | evaluation.md |

Test boundary constraints:

- Repositories, mappers, models and providers get no test file of their own.
- The route test forces a mismatch by wrapping the real facts provider and dropping one order from a
  batch. Everything else stays real. This exception carries a comment with its reason: correct code
  cannot produce a mismatch.
- The route test forces a failing recording with a temporary PostgreSQL trigger that rejects inserts into
  the new table, removed after the case even when an assertion fails, as the MRP controller tests already do. The real repository
  must run, because it writes the log line that AC-09 asserts. A mocked rejection belongs only to the
  use-case test.
- AC-10 needs an error raised by PostgreSQL inside the snapshot, because a mocked rejection would not
  prove the savepoint. Orders whose totals fit `numeric(18,2)` but whose sum in cents exceeds `bigint`
  produce it.
- The two existing cases of the controller test that this delivery breaks or makes redundant are
  replaced by route cases: the one that builds the controller directly and the one that mocks
  `findActivityBatch` pages. The file keeps at least its current number of cases and assertions.

Mutation scope is `get-sales-analytics-use-case.ts`, mapped to AC-01 through AC-05, AC-09, AC-10 and AC-14.
The file scored 80.95% in its last recorded run and must stay at or above 70%. No mutant may survive in
the choice of expected and actual values, the mismatch condition, the skipped summary comparison, the
ignored recording error or the condition that avoids an empty recording. Any other survivor in changed
lines needs a written justification.

| Command | Purpose and prerequisites |
| --- | --- |
| `pnpm --filter @balcato/core exec vitest run src/analytics/use-cases/tests/get-sales-analytics-use-case.test.ts` | Use-case behavior |
| `pnpm --filter @balcato/core test:mutation --files src/analytics/use-cases/get-sales-analytics-use-case.ts` | Targeted mutation check |
| `pnpm --filter server exec vitest run src/analytics/rest/controllers/tests/get-sales-analytics.controller.test.ts` | Route proof; needs Docker for Testcontainers |
| `pnpm --filter @balcato/core check:architecture` | Module boundaries, including Analytics |
| `pnpm check:test-integrity --base origin/main` | Test ownership and preserved number of cases. It already fails on the unmodified code for `apps/server/src/shared/database/tests/seed-env.test.ts`; this delivery must add no other error |
| `pnpm check:changed` | Remaining local checks for the changed scope. Its test-integrity step fails for the same existing reason; every other step must pass |
| `pnpm check:spec-implementation -- documentation/features/analytics/dashboard-page/changes/reconciliation-failure-measurement/spec.md --base origin/main` | Path map against the delivered files |

### MV-01 — Dashboard with a failing recording

- **Acceptance:** AC-09.
- **Prerequisites:** local PostgreSQL healthy and migrated, server at `http://localhost:4444`, web at
  `http://localhost:4000`, and the seeded Manager with orders in the last 30 days. If the seed accounts
  are missing, run `pnpm --filter server db:seed`, which resets local data. Use only the local database.
- **Temporary setup:** an uncommitted edit that drops one order in
  `pdv-analytics-sales-facts-provider.ts`, and a local trigger that raises an error on every insert into
  `analytics_reconciliation_failures`.
- **Viewport:** 1440 × 900 and 390 × 844. There is no Doop frame, because the screen does not change.

1. Sign in as the Manager with the Playwright CLI and open the Dashboard.
2. Reach the manual refresh control with the keyboard and activate it.
3. Remove the trigger and refresh twice.

**Expected proof:** with the trigger, `GET /analytics/sales` answers 200 in every load. The Dashboard
shows its sales sections without a warning or an extra step, the table stays empty, and the server
console has one safe line per load. Without the trigger, one summary record exists with 2 occurrences.
There are no new browser console errors or failed requests.

**Capture and comparison:** one fresh screenshot per viewport with the trigger active, under
`apps/web/.playwright-cli/screenshots/`, compared with the Dashboard of the unmodified code for the
presence of the same sections and messages. The totals differ by the dropped order. Record the paths in
Evaluation.

**Cleanup:** revert the temporary edit and confirm it left no difference, drop the trigger and its
function, remove the records created here, and stop the processes started for the check.

## 5. Documentation alignment and revision history

| Authority | Applies to | Alignment |
| --- | --- | --- |
| [Analytics PRD](../../../../../prds/analytics.md) | PRQ-02, PRQ-04, PRQ-06, PRQ-09 | PRQ-09 gained two user-approved statements: a failure is internal, and repeated detections count as one failure with occurrences. |
| [Original Dashboard Spec](../../spec.md) | Measurement without stored records | Concluded and unchanged. This Spec replaces that decision for reconciliation failures only. Revision 2 also replaces the `findActivityBatch` result and its loading of complete orders. |
| [Architecture](../../../../../architecture.md) and [Modules](../../../../../modules.md) | Ownership and boundaries | Confirmed. PDV facts reach Analytics through the shared provision adapter. |
| [Core Package](../../../../../rules/core-package-rules.md) and [Use Case Testing](../../../../../rules/use-case-testing-rules.md) | Entities, contracts, use case and tests | Confirmed |
| [Database Layer](../../../../../rules/database-layer-rules.md) | Table, repository, seeder and migration | Confirmed |
| [Provision Layer](../../../../../rules/provision-layer-rules.md) | Facts adapter | Confirmed |
| [REST Layer](../../../../../rules/rest-layer-rules.md) and [Controllers Testing](../../../../../rules/controllers-testing-rules.md) | Unchanged route and its tests | Confirmed |
| [Server App Layer](../../../../../rules/server-app-layer-rules.md) | Console output of the bootstrap logger only | Confirmed |
| [Code Conventions](../../../../../rules/code-conventions-rules.md) | All changed source | Confirmed |
| [Tooling](../../../../../tooling.md) | Commands, mutation and coverage policy | Confirmed |

| Revision | Date | Material change and reason |
| --- | --- | --- |
| 1 | 2026-12-25 | Initial contract from Issue 126, with the batch reading correction and the Analytics boundary check absorbed by user decision. |
| 2 | 2026-12-25 | [PR review comment](https://github.com/JohnPetros/balcato/pull/128#discussion_r5057563548): loading complete orders held a connection for too long. The user chose to fix it in this delivery: FR-10, AC-14 and AC-15. `addOccurrences` no longer defines an empty input, after [another comment](https://github.com/JohnPetros/balcato/pull/128#discussion_r5057563701): no flow sends one, and only a direct repository test could prove it. |
