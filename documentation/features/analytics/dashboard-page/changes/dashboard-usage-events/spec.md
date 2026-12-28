---
title: Dashboard usage and data-quality events
status: completed
revision: 1
source:
  type: issue
  ref: https://github.com/JohnPetros/balcato/issues/123
scope:
  - packages/core/src/shared/interfaces
  - packages/validation/src
  - apps/web/src/provision/telemetry
  - apps/web/src/ui/shared/contexts/analytics-context
  - apps/web/src/ui/shared/widgets/layouts/root-layout/application-providers/tests
  - apps/web/src/ui/analytics
  - apps/web/tests
  - documentation/architecture.md
  - documentation/features/shared/feature-usage-analytics/native-insights.md
last_updated_at: 2026-12-27
---

# Dashboard usage and data-quality events

**Outcome:** delivered in [pull request 131](https://github.com/JohnPetros/balcato/pull/131). The seven Dashboard events are recorded where PostHog collection is enabled. Results are in the [Evaluation](./evaluation.md).

## 1. Context and scope

**Objective:** Balcato can measure how Managers use the Dashboard and how often its data is
incomplete, unavailable or outdated, without exposing another establishment's facts or
interrupting the Manager.

**Baseline and gap:** The Dashboard sends some observations to a TanStack Start server
function that validates them, returns `{ accepted: true }` and discards them. The structured
log write it replaced was deleted in commit `36159d92`. Drill-down selections and missing
cost coverage are never observed. The source effect depends on both sources at once, so a
change in one source or in the period can repeat the other source's observation. Dashboard
visits are already recorded through PostHog as `feature_visited` with `feature: 'dashboard'`.

**Depth:** compact. One cohesive outcome reuses an existing telemetry boundary. There is no
persistence, server, permission or visual change.

**Scope:** Seven Dashboard events sent through the existing `ProductTelemetryProvider`
boundary, their counting rules, removal of the discarding path, and PostHog insight guidance.

**Exclusions:**

- Enabling PostHog in production. It stays off there, so this delivery first produces records
  in staging. Enabling it would start every existing product event and needs its own decision.
- Measuring reconciliation failures. PRQ-09 names them, Issue #123 does not, and no
  reconciliation check exists in the code. Tracked in
  [Issue #126](https://github.com/JohnPetros/balcato/issues/126).
- Dashboard visits, which are already recorded.
- Automatic refreshes, including refresh on focus, and the "Tentar novamente" actions.
- The "Registrar primeira venda" link, which starts a sale instead of exploring Dashboard data.
- The cause of a source failure: no failure category, status or message is sent.
- Issue #121 (margin card and product coverage) and Issue #122 (update time, mobile order and
  individual channel links). A later individual channel link may reuse the `sales_channels`
  drill-down defined here.
- PRD, API server, database, route and visual changes, and creating insights in PostHog.

**Resolved decisions and accepted assumptions:**

- PostHog product telemetry is the only destination. Server logs are not restored.
- Each situation has its own event name.
- Opening the coverage details and showing sales without complete cost are separate events.
- Lasting problems count once per occurrence, as defined in FR-06 and FR-07.
- Proof is automated tests in CI plus one local browser run that intercepts the real PostHog
  SDK requests. It does not prove that PostHog received or stored an event.
- Measurement is best-effort. Blocked, delayed or disabled collection leaves gaps. Opening,
  reloading or signing in to Balcato in another tab, or changing account there, pauses events in
  this tab until its access is resolved again. A cached failure or missing-coverage state shown at the instant access is restored can also be
  missed.

| Source requirement | Coverage | Boundary |
| --- | --- | --- |
| Issue #123: period changes, manual refreshes, drill-down destinations, missing cost coverage, source unavailability and stale-data presentations are measurable and distinguishable | full | Where PostHog collection is enabled |
| Issue #123: no other establishment's facts, no added steps, no interruption when recording fails | full | All seven events |
| Analytics PRQ-09 | partial | Visits already exist. Reconciliation failure is deferred |
| Analytics PRQ-08 | full for observed states | Existing unavailable and "Dados desatualizados" behavior is observed, not changed |

## 2. Behavior Contract

| ID | PRQ/source coverage | Required behavior |
| --- | --- | --- |
| FR-01 | Issue #123; PRQ-09 | When the Manager selects a period different from the current one, `dashboard_period_changed` is recorded once with the new period. Selecting the current period again records nothing. |
| FR-02 | Issue #123; PRQ-09 | When the Manager's manual refresh control starts an update, `dashboard_refreshed` is recorded once with the current period. Activations while an update started by that control is running, section retries and automatic refreshes record nothing. |
| FR-03 | Issue #123 | Each closed-to-open transition of the cost-coverage details records `dashboard_cost_coverage_opened` with the current period. |
| FR-04 | Issue #123; PRQ-09 | Activating an analysis link records `dashboard_drill_down_selected` with one allowed section and destination pair and keeps the link's navigation unchanged. The pairs are listed in the event contract. |
| FR-05 | Issue #123; PRQ-08; PRQ-09 | When a source has failed and has no data to show, `dashboard_source_unavailable` is recorded with that source. When a source has failed and earlier data stays visible, `dashboard_stale_data_presented` is recorded with that source. Sales and stock are independent. |
| FR-06 | Issue #123 | Within one Dashboard visit, each FR-05 condition counts once per source until that source recovers. Recovery is a successful response received after the condition was recorded. Retries, renders, the other source, period changes and earlier successful data loaded from cache are not recovery. |
| FR-07 | Issue #123; PRQ-03; PRQ-09 | When the displayed sales data contains sales without complete cost, `dashboard_cost_coverage_missing` is recorded with the period, at most once per period in each Dashboard visit. A period without sales, whose coverage is zero, records nothing. |
| FR-08 | Issue #123; PRQ-09 | Events carry only the contracted properties and the existing event context: establishment, role, environment and schema version. The internal account identifier stays the PostHog distinct ID. Product, brand and channel names or identifiers, amounts, counts, percentages and error details never leave the browser. |
| FR-09 | Issue #123 | A disabled, blocked, failing or invalid recording attempt never changes navigation, refresh, period, dialog or displayed state, and shows the Manager nothing. |
| FR-10 | Issue #123 | The discarding server function, its schema and its extra request per interaction no longer exist. |

A successful sales response for any period counts as recovery of the sales source.

A Dashboard visit starts when the Dashboard page mounts and ends when it unmounts. React
StrictMode's development effect replay belongs to the same visit and must not repeat an event.

| ID | FR coverage | Requirement | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | FR-01 | Period change | Dashboard on the default 30 days | "7 dias" is selected twice | One `dashboard_period_changed` with `last-7-days`, and the period changes as before | Page hook test; analytics fixture run |
| AC-02 | FR-02 | Manual refresh | Dashboard with data | The refresh control is activated twice during one update, then a section retry runs | One `dashboard_refreshed` with the current period; both sources still refetch | Page hook test; analytics fixture run |
| AC-03 | FR-03 | Coverage details | Details closed | They are opened, closed and opened | Two `dashboard_cost_coverage_opened`; closing records nothing | Page hook test; analytics fixture run |
| AC-04 | FR-04 | Drill-down selection | A ranked product, an affected product, stock items for Stock and Recipe, and the sales channels link | Each link is activated by pointer or Enter | Each reports its exact section and destination pair and still navigates; a deleted product has no link and reports nothing | Widget tests; page component test; analytics fixture run |
| AC-05 | FR-05 | Failure states are distinct | One source fails without data, and the other fails with retained data | The Dashboard shows both states | One `dashboard_source_unavailable` and one `dashboard_stale_data_presented`, each with its own source | Page hook test; analytics fixture run |
| AC-06 | FR-06 | One count per occurrence | A recorded failure | A retry fails, the other source changes, the period changes to cached data and back, then the source succeeds and fails again | Nothing is recorded before the success; one new event is recorded after the later failure | Page hook test; analytics fixture run |
| AC-07 | FR-07 | Missing cost coverage | A period with uncovered sales, a fully covered period and a period without sales | Each is shown, and the first is shown again | One `dashboard_cost_coverage_missing`, for the first period only | Page hook test; analytics fixture run |
| AC-08 | FR-06, FR-07 | A new visit starts fresh | A recorded lasting condition | The Manager leaves and reopens the Dashboard while the condition remains | The condition is recorded once in the new visit | Page hook test |
| AC-09 | FR-08 | Bounded payload | Fixtures with product names, identifiers, amounts and an error message | Every event is sent through the real SDK | Each payload contains only allowed keys and the signed-in Manager's context, and none of the fixture's commercial or error values | Provider analytics test; analytics fixture run |
| AC-10 | FR-09 | Failure containment | PostHog requests fail, or collection is off | The Manager changes period, refreshes, opens the details and follows a link | Every action completes normally, without a new visible message | Provider analytics test; analytics fixture run; CI Dashboard browser tests |
| AC-11 | FR-10 | Old path removed | The integrated candidate | Dashboard interactions run and the source is searched | Period, refresh and coverage-details interactions make no server-function request, and no reference to the removed hook or schema remains in source | CI Dashboard browser test; type check; source search |

### Cross-cutting restrictions

| Concern | Contract |
| --- | --- |
| Tenancy | `establishment_id` and `role` come only from the resolved account inside the adapter. Dashboard code cannot supply them. |
| Session change | No observation is sent with the identity of an account other than the one signed in when it was made. |
| Storage | Dashboard observations and counting state live in memory only. |
| Accessibility and layout | Links, focus, keyboard behavior, copy and layout stay unchanged. |
| SSR | Nothing is recorded during server rendering. |

There is no Design Contract because no rendered state changes.

## 3. Technical Contract

### packages/core

#### Interfaces

`ProductTelemetryDashboardObservation` is a new exported type in its own file. It is a union
discriminated by `event`, reuses `AnalyticsPeriod` from the Analytics domain structures and
contains no event context.

| `event` | Properties |
| --- | --- |
| `dashboard_period_changed` | `period: AnalyticsPeriod` |
| `dashboard_refreshed` | `period: AnalyticsPeriod` |
| `dashboard_cost_coverage_opened` | `period: AnalyticsPeriod` |
| `dashboard_cost_coverage_missing` | `period: AnalyticsPeriod` |
| `dashboard_drill_down_selected` | One `section` and `destination` pair below |
| `dashboard_source_unavailable` | `source: 'sales' \| 'stock'` |
| `dashboard_stale_data_presented` | `source: 'sales' \| 'stock'` |

| `section` | `destination` | Link |
| --- | --- | --- |
| `product_ranking` | `product_details` | Ranked product |
| `cost_coverage` | `product_details` | Affected product in the coverage details |
| `stock_attention` | `product_stock` | Stock item whose destination is Stock |
| `stock_attention` | `product_recipe` | Stock item whose destination is Recipe |
| `sales_channels` | `sales_channels` | "Ver canais de venda" |

`ProductTelemetryEventName` gains the seven names. `ProductTelemetryEvent` gains the same seven
members with the existing event base (`schema_version: 1`, `environment`) and the required
identity context. `ProductTelemetryProvider` gains one operation:

```ts
recordDashboardObservation(input: ProductTelemetryDashboardObservation): void
```

Existing events, operations and `schema_version` stay unchanged.

### packages/validation

`dashboardTelemetryPayloadSchema` is a strict union with one member per event, and one member
per allowed drill-down pair, built with `createProductTelemetryEventSchema` and the required
`productTelemetryContextSchema` shape. An unknown key, a mixed pair or a missing context is
rejected. It is exported from the package root and joins `productTelemetryPayloadSchema` for
consistency.

`analyticsPeriodSchema` is a new shared primitive with the four `AnalyticsPeriod` values and no
default, so an event without a period is rejected. `analyticsPeriodQuerySchema` composes it and
keeps its `last-30-days` default and its public behavior. The primitive is internal to the package
and has no root export.

`analyticsInteractionSchema` and `AnalyticsInteraction` are removed with their export. Their
only consumers are the removed hook and the Dashboard page hook.

### apps/web

#### Provision

The PostHog adapter implements `recordDashboardObservation`.

- `period`, `section`, `destination` and `source` join the allowed application properties. The
  seven names join the supported events. Dashboard names select the Dashboard schema both
  before capture and after SDK enrichment.
- The adapter adds the event base and identity context as it does for `feature_visited`.
- Only an authenticated identity can send. Any other identity state drops the observation, as the
  existing PostHog contract requires. Observations are never queued. The authenticated route
  renders the Dashboard only after the account is resolved, so ordinary visits are unaffected.
- The operation never throws. The adapter does not own counting rules.

#### UI

- `useAnalyticsContextProvider` exposes the bound operation in the existing context value.
- A Dashboard-owned telemetry hook, colocated with the page, owns FR-01 to FR-07 counting and
  consumes `useAnalyticsContext`. `useDashboardPage` composes it and returns one drill-down
  handler for the page.
- Both Analytics query hooks expose the time of their last successful response, taken from
  TanStack Query's `dataUpdatedAt` and returned under a domain name. The telemetry hook compares
  it with the `Date.now()` time at which a condition was recorded to detect recovery. A
  query error that is cleared while a retry is pending is not recovery.
- Missing coverage is `uncoveredNetSalesCents > 0` or a non-empty `affectedProducts`.
  `coveragePercentage < 100` must not be used, because it is zero for a period without sales.
- `ProductPerformance`, `ChannelPerformance`, `StockAttentionWidget` and `CostCoverageDialog`
  receive a callback and call it from the link's click event with their pair. Each exports a
  widget-specific props type. They do not consume the telemetry context. Pointer activation,
  Enter and modified clicks that open a new tab count. Middle clicks and the browser context menu
  do not raise that event and do not count.
- Query keys, stale time, focus refresh, retry count and visible states stay unchanged.

### Path map

New internal file names may be adjusted under the Rules with a Path map correction.

#### packages/core

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/core/src/shared/interfaces/product-telemetry-dashboard-drill-down.ts` | Create | FR-04, FR-08, AC-04 | Allowed section and destination pairs, shared by observation and event types |
| `packages/core/src/shared/interfaces/product-telemetry-dashboard-observation.ts` | Create | FR-01, FR-02, FR-03, FR-04, FR-05, FR-07, FR-08, AC-09 | Seven observations and allowed drill-down pairs |
| `packages/core/src/shared/interfaces/product-telemetry-event-name.ts` | Modify | FR-01, FR-02, FR-03, FR-04, FR-05, FR-07 | Seven event names |
| `packages/core/src/shared/interfaces/product-telemetry-event.ts` | Modify | FR-08, AC-09 | Seven events with required identity context |
| `packages/core/src/shared/interfaces/product-telemetry-provider.ts` | Modify | FR-08, FR-09 | `recordDashboardObservation` operation |
| `packages/core/src/shared/interfaces/index.ts` | Modify | FR-08 | Export the observation type |

#### packages/validation

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/validation/src/web/dashboard-telemetry-payload-schema.ts` | Create | FR-04, FR-08, AC-09 | Strict schema for the seven events |
| `packages/validation/src/web/product-telemetry-payload-schema.ts` | Modify | FR-08, AC-09 | Include the Dashboard union |
| `packages/validation/src/analytics/analytics-period-schema.ts` | Create | FR-08, AC-09 | Shared period values without a default |
| `packages/validation/src/analytics/analytics-period-query-schema.ts` | Modify | FR-08 | Compose the shared period without changing behavior |
| `packages/validation/src/analytics/analytics-interaction-schema.ts` | Remove | FR-10, AC-11 | Unused envelope of the discarding path |
| `packages/validation/src/index.ts` | Modify | FR-08, FR-10, AC-11 | Export the new schema and drop the removed one |

#### apps/web

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `apps/web/src/provision/telemetry/posthog-product-telemetry-provider.ts` | Modify | FR-08, FR-09, AC-09, AC-10 | Accept, validate and send Dashboard observations |
| `apps/web/src/ui/shared/contexts/analytics-context/use-analytics-context-provider.ts` | Modify | FR-08, FR-09 | Expose the bound operation |
| `apps/web/src/ui/shared/widgets/layouts/root-layout/application-providers/tests/application-providers.test.tsx` | Modify | FR-08 | Keep the typed runtime mock complete and prove the operation reaches consumers |
| `apps/web/src/ui/shared/widgets/layouts/root-layout/application-providers/tests/application-providers-analytics.test.tsx` | Modify | FR-08, FR-09, AC-09, AC-10 | Real adapter with a fake PostHog client in CI |
| `apps/web/src/ui/analytics/hooks/use-logs-analytics-interaction-action.ts` | Remove | FR-10, AC-11 | Discarding server function |
| `apps/web/src/ui/analytics/hooks/use-sales-analytics-query.ts` | Modify | FR-06, AC-06 | Expose the last successful response time |
| `apps/web/src/ui/analytics/hooks/use-stock-attention-query.ts` | Modify | FR-06, AC-06 | Expose the last successful response time |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/use-dashboard-telemetry.ts` | Create | FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, FR-07, AC-08 | Dashboard counting rules |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/use-dashboard-page.ts` | Modify | FR-01, FR-02, FR-03, FR-04, FR-05, FR-07, FR-10 | Compose the telemetry hook and drop the old envelope |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/index.tsx` | Modify | FR-04, AC-04 | Pass the drill-down handler to the four sections |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/tests/use-dashboard-page.test.ts` | Modify | AC-01, AC-02, AC-03, AC-05, AC-06, AC-07, AC-08 | Events and counting through the page hook |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/tests/dashboard-page.test.tsx` | Modify | AC-04 | Handler reaches the four real sections |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/product-performance/index.tsx` | Modify | FR-04, AC-04 | Report ranked product links |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/product-performance/tests/product-performance.test.tsx` | Modify | AC-04 | Existing and deleted product rows |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/channel-performance/index.tsx` | Modify | FR-04, AC-04 | Report the sales channels link |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/channel-performance/tests/channel-performance.test.tsx` | Modify | AC-04 | Sales channels link |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/stock-attention/index.tsx` | Modify | FR-04, AC-04 | Report Stock and Recipe links |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/stock-attention/tests/stock-attention.test.tsx` | Modify | AC-04 | Stock and Recipe destinations |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/cost-coverage-dialog/index.tsx` | Modify | FR-04, AC-04 | Report affected product links |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/cost-coverage-dialog/tests/cost-coverage-dialog.test.tsx` | Modify | AC-04 | Existing and deleted affected products |
| `apps/web/tests/analytics/pages/dashboard.page.test.ts` | Modify | AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-09, AC-10, AC-11 | CI browser behavior and gated real SDK cases |
| `apps/web/tests/fixtures/analytics-module-fixture.ts` | Modify | AC-04, AC-05, AC-06, AC-07, AC-09 | Failure, recovery, uncovered cost and linked product responses |

#### documentation

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `documentation/architecture.md` | Modify | FR-08 | Approved PostHog scope wording, applied before this Spec |
| `documentation/features/shared/feature-usage-analytics/native-insights.md` | Modify | FR-01, FR-02, FR-03, FR-04, FR-05, FR-07 | How to read the seven events, their counting rules and known gaps |

### Cross-layer flow and decisions

A Dashboard interaction or displayed state reaches the Dashboard telemetry hook, which applies
the counting rules. The hook calls the context operation. The adapter adds the event base and
identity, validates the event, and hands it to the lazily loaded PostHog SDK. The adapter's
existing outgoing filter validates it again before the request leaves the browser.

| Decision | Chosen approach | Alternative | Reason and accepted trade-off |
| --- | --- | --- | --- |
| Destination | Existing PostHog boundary | Restore server logs | Reuses privacy, identity and failure containment. Production has no records until PostHog is enabled there. |
| Event shape | One name per situation | Two event families with a property | Each event accepts only its own properties. There are more definitions to maintain. |
| Failure detail | Source only | Safe failure category | A lost connection and an unreachable server share the same status, and `RestResponse.throwError` drops most codes. The cause is not measured. |
| Counting owner | Dashboard page boundary | PostHog adapter | The rules depend on Dashboard state. The adapter stays limited to infrastructure. |

## 4. Verification Contract

The PostHog adapter and query hooks are `indirect` sources and get no test file of their own.
The Dashboard page hook test mocks `useAnalyticsContext` and both query hooks. The page component
test mocks `useDashboardPage`. The four section widgets are rendered directly with `Anchor`
mocked: `ProductPerformance` keeps its ordering state in its own component and does not use the
hook beside it, and that structure stays unchanged. The product, channel and stock widget suites
are empty placeholders today and are written from scratch.

`application-providers-analytics.test.tsx` already drives the real adapter with a fake PostHog
client. It gives the new adapter code permitted consumer coverage in CI.

The gated browser cases follow the existing pattern in `products.page.test.ts`: a block that
runs only with `BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE=1`, uses `analyticsTransportFixture` and
applies `hideBrowserAutomationSignals`. Its title here is `product telemetry`, because
`--grep analytics` would also match this file's own path. CI does not run that mode. Failure
cases must allow for TanStack Query's default retries.

| Acceptance | Checker and permitted boundary | Expected assertion | Evidence target |
| --- | --- | --- | --- |
| AC-01, AC-02, AC-03 | `use-dashboard-page.test.ts`; gated Dashboard browser cases | Exact observations and counts; period, refetch and dialog state unchanged | `evaluation.md` |
| AC-04 | Four widget tests; `dashboard-page.test.tsx`; gated Dashboard browser cases | Exact pair per link, final URL, and no report for a deleted product | `evaluation.md` |
| AC-05, AC-07 | `use-dashboard-page.test.ts`; gated Dashboard browser cases | Exact event, source or period, and no event for covered or empty periods | `evaluation.md` |
| AC-06 | `use-dashboard-page.test.ts`; gated Dashboard browser case for one source: load, fail a refresh, recover, fail a refresh again | Hook counts across retries, period switches, recovery and StrictMode replay; exactly two `dashboard_stale_data_presented` events for that source in the browser. Repeating the same condition proves the real recovery time reaches the hook | `evaluation.md` |
| AC-08 | `use-dashboard-page.test.ts` | One new count after unmount and remount | `evaluation.md` |
| AC-09 | `application-providers-analytics.test.tsx`; gated Dashboard browser cases | In CI, a valid Dashboard event is sent with the resolved context, and one with an unknown property or mixed pair is dropped. In the browser, captured payload keys equal the allowed set; fixture names, identifiers, amounts and errors are absent; context matches the mocked Manager | `evaluation.md` |
| AC-10 | `application-providers-analytics.test.tsx` with a client that cannot start; gated Dashboard browser cases with a failed transport; CI Dashboard browser tests with collection off | Interactions finish with the expected URL and visible state; no PostHog request when collection is off | `evaluation.md` |
| AC-11 | CI Dashboard browser test; type check; source search | No server-function request during period, refresh and coverage-details interactions, and no remaining reference under `apps` or `packages`. Drill-downs are left out because route access checks legitimately call server functions. | `evaluation.md` |

| Command | Purpose and prerequisites |
| --- | --- |
| `pnpm check:changed` | Lint, complexity, types, architecture, test integrity, related tests, changed-lines coverage and changed Playwright files. Run `git fetch origin` first. |
| `pnpm --filter web exec vitest run src/ui/analytics src/ui/shared/widgets/layouts/root-layout/application-providers` | Focused Dashboard and provider wiring tests |
| `pnpm --filter web exec playwright test tests/analytics/pages/dashboard.page.test.ts` | CI-equivalent mocked Dashboard browser behavior with collection off |
| `BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE=1 pnpm --filter web exec playwright test tests/analytics/pages/dashboard.page.test.ts --grep "product telemetry"` | Required local run with the real PostHog SDK and intercepted requests. No external service is contacted. |
| `pnpm --filter web build` | The production build succeeds without the removed server function |
| `pnpm check:spec-implementation -- documentation/features/analytics/dashboard-page/changes/dashboard-usage-events/spec.md` | Path map parity at delivery |

The two browser runs use mocked APIs. They are not evidence of a real authenticated flow or of
PostHog ingestion. No Core use case changes, so no mutation check applies. No rendered state
changes, so no screenshot or manual scenario is required.

## 5. Documentation alignment and revision history

| Authority | Applies to | Alignment |
| --- | --- | --- |
| [Analytics PRD](../../../../../prds/analytics.md) PRQ-03, PRQ-08, PRQ-09 | Measured situations and Dashboard states | Confirmed; no change |
| [Architecture](../../../../../architecture.md) integrations table and product-usage telemetry | PostHog scope | Approved change applied: Dashboard usage and data-quality observations |
| [Modules](../../../../../modules.md) | Analytics owns Dashboard counting; shared provision owns transport | Confirmed |
| [Tooling](../../../../../tooling.md) and [Infrastructure](../../../../../infrastructure.md) | Commands and PostHog enablement per environment | Confirmed; production stays off |
| [Dashboard Spec](../../spec.md) FR-15, AC-16 | Earlier server-log measurement | Replaced for the seven situations in this Spec. The concluded document stays as history. |
| [Feature usage analytics Spec](../../../../shared/feature-usage-analytics/spec.md) | PostHog privacy, identity and transport contract | Extended with seven events; its rules still apply |
| [Code Conventions](../../../../../rules/code-conventions-rules.md) | All changed TypeScript | Rule Pack |
| [Core Package](../../../../../rules/core-package-rules.md) | Telemetry types and provider contract | Rule Pack |
| [Validation Package](../../../../../rules/validation-package-rules.md) | Dashboard payload schema | Rule Pack |
| [Provision Layer](../../../../../rules/provision-layer-rules.md) | PostHog adapter | Rule Pack |
| [UI Layer](../../../../../rules/ui-layer-rules.md) | Hooks, context and widgets | Rule Pack |
| [Widget Testing](../../../../../rules/widget-testing-rules.md) | Hook, component and browser tests | Rule Pack |

| Revision | Date | Material change and reason |
| --- | --- | --- |
| 1 | 2026-12-25 | Initial contract from Issue #123 and the confirmed decisions |

Path map correction, 2026-12-25 (non-material, revision 1): added the drill-down pair type file, so
that the observation type, the event type and the widgets share one definition with one exported type
per file.
