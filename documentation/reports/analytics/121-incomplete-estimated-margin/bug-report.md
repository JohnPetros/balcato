---
title: Incomplete estimated margin on the Dashboard
issue: https://github.com/JohnPetros/balcato/issues/121
prd: documentation/prds/analytics.md#prq-03--estimated-gross-margin-and-cost-coverage
status: open
last_updated_at: 2026-12-25
---

# Bug Report: Incomplete estimated margin on the Dashboard

## Diagnosis

### Observed Failure

The Dashboard gives the Manager an incomplete estimated gross margin in two places:

- The "Margem bruta estimada" card shows the amount and the cost coverage, but not the
  margin percentage or the variation from the preceding period.
- A product with at least one sale without a complete cost shows "Cobertura 0% · margem
  indisponível" in the ranking, even when its other sales have complete costs.

The calculation failures were reproduced on 2026-12-25 with new tests of the Analytics
use case. A product with R$ 80,00 of covered sales and R$ 20,00 of uncovered sales
received 0% coverage and no margin, instead of 80% and 60%. The card was confirmed by
reading its source. Neither was reproduced in the browser or against a database.

### Expected Behavior

Analytics PRQ-03 requires the card to show the margin amount, margin percentage, period
variation and cost coverage together. It estimates margin only from sales with a complete
cost snapshot, never treats a missing cost as zero, and makes margin unavailable only when
there are no covered sales. PRQ-05 applies the same rules to each ranked product and
requires its coverage to be disclosed.

### Root Cause

There are two independent causes:

1. In `packages/core/src/analytics/use-cases/get-sales-analytics-use-case.ts`,
   `aggregateProducts` keeps only one `isCovered` flag per product. The first line without
   a cost sets it to `false`. `buildProductRows` then returns 0% coverage and no margin.
   The covered net sales of the product are not accumulated, so its real coverage cannot
   be calculated.
2. The period variation of the margin is never calculated. `buildMargin` receives only the
   selected period, and the `margin` contract in
   `packages/core/src/analytics/domain/structures/sales-analytics.ts` has no comparison.
   The margin percentage is calculated and returned, but the `DashboardSummary` widget
   does not render it.

The facts of the preceding period are already loaded and aggregated for the other
indicators, so the correction needs no new query.

The ranking row has a related presentation gap: `ProductPerformance` shows coverage only
when margin is unavailable. With the calculation corrected, a partially covered product
would show its margin without disclosing the coverage.

### Affected Areas

- `packages/core/src/analytics/use-cases/get-sales-analytics-use-case.ts` — reduces product coverage to all or nothing and does not compare margin.
- `packages/core/src/analytics/domain/structures/sales-analytics.ts` — has no margin comparison in its contract.
- `apps/server/src/analytics/rest/dtos/analytics-margin-response.dto.ts` — describes the same incomplete margin response.
- `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-summary/index.tsx` — omits the margin percentage and the variation.
- `apps/web/src/ui/analytics/widgets/pages/dashboard-page/product-performance/index.tsx` — discloses coverage only when margin is unavailable.

### Regression Risk

- An explicit zero cost is a known cost and must stay covered.
- An unavailable margin in either period must not be compared as if it were zero.
- A margin can be negative. Dividing by a negative preceding margin would invert the sign
  of the variation.
- Product net sales, quantity and ranking order include uncovered sales and must not change.

### Design Discrepancy

The exported Dashboard references `R1X3j.png` and `cmnYV.png`, under
`documentation/features/analytics/dashboard-page/design/`, already show the variation,
percentage and coverage in the margin card. Their ranking shows a product with 68%
coverage and an unavailable margin, which contradicts PRQ-03 and PRQ-05.

The current Doop frames had the same contradiction. They were corrected before the code:
`Analytics / Dashboard / Desktop`, `Analytics / Dashboard / Mobile`,
`Analytics / Dashboard / 320 px / Mobile` and `Analytics / Dashboard / States / Desktop`.
The exported PNG files were not regenerated and still show the old ranking row.

## Correction Boundary

Calculate product coverage and margin from the covered sales of each product, add the
margin variation to the Analytics contract, and present the complete information in the
margin card and in the ranking rows.

Preserve the sales indicators, the ranking order, the coverage details dialog, the cost
snapshots and the database schema. The correction does not change product intent.
