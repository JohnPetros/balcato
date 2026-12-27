---
title: Dashboard usage and data-quality events — plan
spec: ./spec.md
spec_revision: 1
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-27
---

# Plan — Dashboard usage and data-quality events

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| T1 | Core contract for the seven Dashboard observations and their provider operation | Direct | none | completed | none |
| T2 | Dashboard payload schema, shared period schema and removal of the unused envelope | Direct | T1 | completed | none |
| T3 | PostHog adapter sends Dashboard observations and the analytics context exposes the operation | Direct | T1, T2 | completed | Review corrections applied |
| T4 | Dashboard UI records the events with their counting rules and drops the discarding path | Direct | T1, T3 | completed | Review corrections applied |
| T5 | Browser tests and fixtures prove the Dashboard events and the removed request | Direct | T3, T4 | completed | Review corrections applied |
| T6 | Architecture wording and PostHog insight guidance describe the events | Direct | none | completed | none |

## Progress

### packages/core

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/shared/interfaces/product-telemetry-dashboard-drill-down.ts` | Create | T1 | FR-04, FR-08, AC-04 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-dashboard-observation.ts` | Create | T1 | FR-01, FR-02, FR-03, FR-04, FR-05, FR-07, FR-08, AC-09 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-event-name.ts` | Modify | T1 | FR-01, FR-02, FR-03, FR-04, FR-05, FR-07 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-event.ts` | Modify | T1 | FR-08, AC-09 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-provider.ts` | Modify | T1 | FR-08, FR-09 | completed | none |
| `packages/core/src/shared/interfaces/index.ts` | Modify | T1 | FR-08 | completed | none |

### packages/validation

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/src/web/dashboard-telemetry-payload-schema.ts` | Create | T2 | FR-04, FR-08, AC-09 | completed | none |
| `packages/validation/src/web/product-telemetry-payload-schema.ts` | Modify | T2 | FR-08, AC-09 | completed | none |
| `packages/validation/src/analytics/analytics-period-schema.ts` | Create | T2 | FR-08, AC-09 | completed | none |
| `packages/validation/src/analytics/analytics-period-query-schema.ts` | Modify | T2 | FR-08 | completed | none |
| `packages/validation/src/analytics/analytics-interaction-schema.ts` | Remove | T2 | FR-10, AC-11 | completed | none |
| `packages/validation/src/index.ts` | Modify | T2 | FR-08, FR-10, AC-11 | completed | none |

### apps/web

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/provision/telemetry/posthog-product-telemetry-provider.ts` | Modify | T3 | FR-08, FR-09, AC-09, AC-10 | completed | none |
| `apps/web/src/ui/shared/contexts/analytics-context/use-analytics-context-provider.ts` | Modify | T3 | FR-08, FR-09 | completed | none |
| `apps/web/src/ui/shared/widgets/layouts/root-layout/application-providers/tests/application-providers.test.tsx` | Modify | T3 | FR-08 | completed | none |
| `apps/web/src/ui/shared/widgets/layouts/root-layout/application-providers/tests/application-providers-analytics.test.tsx` | Modify | T3 | FR-08, FR-09, AC-09, AC-10 | completed | FND-11 |
| `apps/web/src/ui/analytics/hooks/use-logs-analytics-interaction-action.ts` | Remove | T4 | FR-10, AC-11 | completed | none |
| `apps/web/src/ui/analytics/hooks/use-sales-analytics-query.ts` | Modify | T4 | FR-06, AC-06 | completed | none |
| `apps/web/src/ui/analytics/hooks/use-stock-attention-query.ts` | Modify | T4 | FR-06, AC-06 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/use-dashboard-telemetry.ts` | Create | T4 | FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, FR-07, AC-08 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/use-dashboard-page.ts` | Modify | T4 | FR-01, FR-02, FR-03, FR-04, FR-05, FR-07, FR-10 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/index.tsx` | Modify | T4 | FR-04, AC-04 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/tests/use-dashboard-page.test.ts` | Modify | T4 | AC-01, AC-02, AC-03, AC-05, AC-06, AC-07, AC-08 | completed | FND-10 |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/tests/dashboard-page.test.tsx` | Modify | T4 | AC-04 | completed | FND-12 |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/product-performance/index.tsx` | Modify | T4 | FR-04, AC-04 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/product-performance/tests/product-performance.test.tsx` | Modify | T4 | AC-04 | completed | FND-12 |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/channel-performance/index.tsx` | Modify | T4 | FR-04, AC-04 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/channel-performance/tests/channel-performance.test.tsx` | Modify | T4 | AC-04 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/stock-attention/index.tsx` | Modify | T4 | FR-04, AC-04 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/stock-attention/tests/stock-attention.test.tsx` | Modify | T4 | AC-04 | completed | FND-12, FND-13 |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/cost-coverage-dialog/index.tsx` | Modify | T4 | FR-04, AC-04 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/cost-coverage-dialog/tests/cost-coverage-dialog.test.tsx` | Modify | T4 | AC-04 | completed | FND-12 |
| `apps/web/tests/analytics/pages/dashboard.page.test.ts` | Modify | T5 | AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-09, AC-10, AC-11 | completed | FND-14 |
| `apps/web/tests/fixtures/analytics-module-fixture.ts` | Modify | T5 | AC-04, AC-05, AC-06, AC-07, AC-09 | completed | none |

### documentation

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `documentation/architecture.md` | Modify | T6 | FR-08 | completed | none |
| `documentation/features/shared/feature-usage-analytics/native-insights.md` | Modify | T6 | FR-01, FR-02, FR-03, FR-04, FR-05, FR-07 | completed | none |

## Criteria without a contracted path

- None
