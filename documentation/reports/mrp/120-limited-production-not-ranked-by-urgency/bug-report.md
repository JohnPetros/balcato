---
title: Limited-production products not ranked by urgency
issue: https://github.com/JohnPetros/balcato/issues/120
prd: documentation/prds/analytics.md#prq-07--current-stock-attention
status: open
last_updated_at: 2026-12-25
---

# Bug Report: Limited-production products not ranked by urgency

## Diagnosis

### Observed Failure

In the Dashboard's "Estoque agora" section, limited-production products are ordered
by product ID instead of production capacity. When more than five products need
attention, the most constrained one can be left out.

The failure was reproduced on 2026-12-25 by running the real MRP and Analytics use
cases with in-memory facts. Six manufacturable products had 25 units in stock, an
ideal quantity of 20 and capacities of 15, 12, 10, 8, 5 and 2. Product IDs were
assigned in that order. Every product received severity `0`. The result contained
capacities 15, 12, 10, 8 and 5, in that order, and omitted the product with capacity
2. Reversing the input order gave the same result.

The failure was not reproduced in the browser or against a database.

### Expected Behavior

Analytics PRQ-07 places limited-production products after zero-stock and below-ideal
products. Within one priority, products are ordered by severity using authoritative
available and target or capacity facts, with a deterministic fallback order. Issue
#120 defines the most severe limited-production product as the one with the lowest
remaining production capacity.

### Root Cause

`packages/core/src/mrp/use-cases/list-stock-attention-use-case.ts` calculates the
severity of a limited-production product as `Math.max(0, -maximum)`, where `maximum`
is its production capacity. Any positive capacity becomes a negative number and is
then raised to `0`. Zero capacity also produces `0`. Only a negative capacity, caused
by a negative ingredient balance, produces a severity above `0`.

`compareAttention`, in the same file, orders by kind, then descending severity, then
product ID. With every severity equal, product ID decides the order. The use case then
keeps the first five products, so a more constrained product can be discarded.

`packages/core/src/analytics/use-cases/get-stock-attention-use-case.ts` applies the
same ordering to the products it receives. It cannot restore a product that MRP has
already discarded. The provider in
`apps/server/src/shared/provision/analytics/mrp-analytics-stock-facts-provider.ts`
passes severity through unchanged, and
`apps/web/src/ui/analytics/widgets/pages/dashboard-page/stock-attention/index.tsx`
renders items in the order received. Neither causes the defect.

The severity calculation has not changed since the Dashboard was added in commit
`d55b1bac`. Existing tests did not expose it. The MRP test contains no product
classified as limited production: its product named `limited` is classified as below
ideal. The Analytics test supplies severity values directly, so it does not exercise
the MRP calculation.

### Affected Areas

- `packages/core/src/mrp/use-cases/list-stock-attention-use-case.ts` — assigns the same severity to all non-negative capacities, then limits the list to five.
- `packages/core/src/mrp/use-cases/tests/list-stock-attention-use-case.test.ts` — does not cover limited-production classification, ordering or the five-item limit.
- `packages/core/src/analytics/use-cases/get-stock-attention-use-case.ts` — repeats the ordering using the severity supplied by MRP.

### Regression Risk

- Severity is sorted from highest to lowest, while lower capacity is more urgent.
  Using capacity directly as severity would reverse the intended order.
- MRP and Analytics both sort the list. Their ordering must remain consistent.
- The Dashboard Spec defines severity as finite and nonnegative. Capacity can be
  negative before it is limited to zero for display.
- Severity also orders zero-stock and below-ideal products, whose current order is
  not part of this defect.

## Correction Boundary

Correct how MRP ranks limited-production products so that lower capacity comes first
before the list is limited to five. Close the coverage gap for limited-production
ordering and selection.

Preserve the classification rules, the order of the three priorities, the order within
zero-stock and below-ideal products, the product ID fallback, the five-item limit and
the displayed capacity. Classification and severity remain owned by MRP. The correction
does not change product intent, the REST contract, the database schema or the Dashboard
layout.
