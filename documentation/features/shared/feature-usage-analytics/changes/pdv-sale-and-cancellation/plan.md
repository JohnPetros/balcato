---
title: PDV sale and order cancellation usage analytics — plan
spec: ./spec.md
spec_revision: 2
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-29
---

# Plan — PDV sale and order cancellation usage analytics

<!-- Created by plan-spec from the Spec's Path map. Keep headings and the first cells of
each row exactly as below: pnpm check:spec-implementation reads Tasks by position (Task,
Outcome, Builder, Depends on, Status, Notes) and Progress rows by position (Path, Change,
Task, FR/AC, Status, Notes). Statuses: pending, in_progress, completed. Builder: Direct,
unassigned or a kebab-case <responsibility>-builder name. -->

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| T1 | Shared telemetry types describe sales and cancellations | Direct | none | completed | none |
| T2 | Strict schemas validate both workflows | Direct | T1 | completed | none |
| T3 | The PostHog adapter and shared web helpers support both workflows, proved in CI | Direct | T1, T2 | completed | Implemented directly by the Orchestrator instead of a Builder, because the three flows share one small contract |
| T4 | New sale reports starts, completions, blocks and failures | Direct | T3 | completed | Implemented directly by the Orchestrator instead of a Builder, because the three flows share one small contract |
| T5 | The cancellation dialog reports starts, completions, invalid input and failures | Direct | T3 | completed | Implemented directly by the Orchestrator instead of a Builder, because the three flows share one small contract |
| T6 | Product and analytics guides describe the new measurements | Direct | T1 | completed | none |

## Progress

### packages/core

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/shared/interfaces/product-telemetry-block-reason.ts` | Create | T1 | FR-04, AC-06 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-stock-outcome.ts` | Create | T1 | FR-06, AC-08 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-workflow.ts` | Modify | T1 | FR-01, FR-06, AC-01, AC-08 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-field-name.ts` | Modify | T1 | FR-07, AC-09 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-event.ts` | Modify | T1 | FR-03, FR-04, FR-06, FR-08, AC-03, AC-11 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-provider.ts` | Modify | T1 | FR-02, FR-03, FR-04, FR-05, FR-06, FR-07, AC-04 | completed | none |
| `packages/core/src/shared/interfaces/index.ts` | Modify | T1 | FR-04, FR-06, AC-06, AC-08 | completed | none |

### packages/validation

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/src/web/sale-telemetry-payload-schema.ts` | Create | T2 | FR-03, FR-04, FR-05, FR-08, AC-03, AC-11 | completed | FND-14 |
| `packages/validation/src/web/order-cancellation-telemetry-payload-schema.ts` | Create | T2 | FR-06, FR-07, FR-08, AC-10, AC-11 | completed | FND-14 |
| `packages/validation/src/web/product-telemetry-workflow-schema.ts` | Modify | T2 | FR-08, AC-11 | completed | none |
| `packages/validation/src/web/product-telemetry-workflow-payload-schema.ts` | Modify | T2 | FR-08, AC-11 | completed | none |
| `packages/validation/src/index.ts` | Modify | T2 | FR-08, AC-11 | completed | none |

### apps/web

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/provision/telemetry/posthog-product-telemetry-provider.ts` | Modify | T3 | FR-02, FR-03, FR-04, FR-08, FR-09, AC-04, AC-11, AC-12 | completed | none |
| `apps/web/src/ui/pdv/hooks/pdv-action-telemetry-failure.ts` | Create | T3 | FR-05, FR-07, AC-07, AC-09 | completed | none |
| `apps/web/src/ui/pdv/hooks/use-cancel-order-action.ts` | Modify | T5 | FR-07, AC-09 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/use-sale-telemetry.ts` | Create | T4 | FR-01, FR-02, FR-03, FR-04, FR-05, AC-01, AC-02, AC-06, AC-07 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/use-new-sale-page.ts` | Modify | T4 | FR-01, FR-02, FR-03, FR-04, FR-05, FR-09, AC-05, AC-12 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart-storage.ts` | Modify | T4 | FR-02, AC-04, AC-13 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/tests/use-sale-telemetry.test.ts` | Create | T4 | AC-01, AC-03, AC-06, AC-07 | completed | FND-15 |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/tests/use-new-sale-page.test.ts` | Modify | T4 | AC-02, AC-04, AC-05, AC-12, AC-13 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/use-cancel-order-telemetry.ts` | Create | T5 | FR-06, FR-07, AC-08, AC-09, AC-10 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/use-cancel-order-dialog.ts` | Modify | T5 | FR-06, FR-07, FR-09, AC-08, AC-09, AC-12 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/tests/use-cancel-order-telemetry.test.ts` | Create | T5 | AC-08, AC-09, AC-10 | completed | FND-15 |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/tests/use-cancel-order-dialog.test.ts` | Modify | T5 | AC-08, AC-09, AC-12 | completed | FND-12 |
| `apps/web/src/ui/shared/widgets/layouts/root-layout/application-providers/tests/application-providers-analytics.test.tsx` | Modify | T3 | AC-04, AC-06, AC-08, AC-10, AC-11, AC-12 | completed | FND-13 |
| `apps/web/tests/fixtures/analytics-consumer-fixture.tsx` | Modify | T3 | AC-10, AC-11 | completed | none |
| `apps/web/tests/fixtures/analytics-transport-fixture.ts` | Modify | T3 | AC-03, AC-08, AC-11 | completed | none |
| `apps/web/tests/mrp/pages/products.page.test.ts` | Modify | T3 | FR-08, AC-11 | completed | FND-03 |
| `apps/web/tests/pdv/pages/new-sale.page.test.ts` | Modify | T4 | AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-10, AC-11, AC-12, AC-13 | completed | none |
| `apps/web/tests/pdv/pages/order.page.test.ts` | Modify | T5 | AC-08, AC-09, AC-10, AC-11, AC-12 | completed | FND-16 |

### documentation

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `documentation/prds/pdv.md` | Modify | T6 | FR-10, AC-14 | completed | none |
| `documentation/features/shared/feature-usage-analytics/native-insights.md` | Modify | T6 | FR-10, AC-14 | completed | none |
| `documentation/features/shared/feature-usage-analytics/changes/pdv-sale-and-cancellation/spec.md` | Create | T6 | FR-10, AC-14 | completed | none |

## Criteria without a contracted path

- None
