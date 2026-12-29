---
title: PDV sale and order cancellation usage analytics
status: completed
revision: 2
source:
  type: issue
  ref: https://github.com/JohnPetros/balcato/issues/132
scope:
  - packages/core shared product-telemetry contracts
  - packages/validation web telemetry payload schemas
  - apps/web shared PostHog provision
  - apps/web PDV New sale page and order cancellation dialog
  - documentation/prds/pdv.md success metric
last_updated_at: 2026-12-29
---

# PDV sale and order cancellation usage analytics

**Outcome:** delivered in [pull request 135](https://github.com/JohnPetros/balcato/pull/135). Every acceptance criterion passed; the PRD requirements
are covered partially, as scoped. Evidence: [Evaluation](./evaluation.md).

## 1. Context and scope

**Objective:** Let the Balcato team see how many sales and order cancellations Operators and
Managers start, complete or leave unfinished, how long they take, and what gets in the way.

**Baseline and gap:** The completed
[usage analytics feature](../../spec.md) records feature visits and the onboarding, product
creation, stock and production workflows. The delivered
[Dashboard usage events](../../../../analytics/dashboard-page/changes/dashboard-usage-events/spec.md)
add Dashboard observations through the same adapter. PDV records only visits to its pages. Nothing shows
whether a sale or a cancellation was started, finished, stopped or failed.

**Depth:** compact. One observational outcome in existing browser boundaries, with no server,
database, route or screen change.

**Scope:**

- Sale start, completion, blocks and failures on `New sale`, including carts restored from the
  browser.
- Cancellation start, completion, invalid input and failures in the order-details dialog.
- Typed and strictly validated event contents for both workflows.
- The PDV PRD 60-second metric and the native-insights setup guide.

**Exclusions:**

- Analytics for Combo management (PRQ-13), channel management (PRQ-01), order search (PRQ-10),
  printing (PRQ-16), sale type, buyer identification and invoice status (PRQ-17, PRQ-18 and Tax).
- Dashboard events (https://github.com/JohnPetros/balcato/issues/123, delivered), PostHog charts,
  server-side tracking, and any use of these events as sales or audit records.
- Failures while the cart recalculates its values. Only confirmation results are recorded.
- The privacy policy text, owned by Identity. It must describe these details before production.
- The confirmation screen that may stay stuck after two connection losses. It is tracked as a
  separate bug, and this delivery neither fixes nor changes it.
- The outdated PostHog environment statements in Tooling and Infrastructure, corrected
  separately. This Spec follows the real settings: collection is off in staging, on in production.

**Resolved decisions and accepted assumptions:**

| Topic | Decision |
| --- | --- |
| Changed values | Two reasons: prices changed (catalog or channel) and Combos changed. |
| Several problems at once | One block per confirmation, listing every reason that applied. |
| HTTP 400 or 404 at confirmation | A block with the shared reason "order out of date". |
| Other rejections | HTTP 422 and a 409 without a review result are failures. |
| Automatic retry | Only its final result is recorded. A manual retry is a new attempt. |
| Restored cart | Same sale, no second start and no duration. This includes leaving `New sale` and returning. |
| Another user continues the cart | Same sale. Events carry the role of the current user. No user data is stored with the cart. |
| Cart without a sale ID | Nothing is recorded for it. The next sale is measured normally. |
| Number of items | Cart lines, not units. |
| Stock outcome | Comes from the per-line choices submitted by the Manager, even if a deleted stock target skips a return. |
| Cancellation dialog | Each opening is a new start. |

**Accepted limits:** Two tabs that share a saved cart share one sale ID, so they can each record
a completion. Attempt numbers restart when a cart is restored. Events are best effort and may be
lost. In particular, the existing identity protection pauses recording in a tab when another tab
signs in or loads the account, until the first tab resolves its account again.

| Source requirement | Coverage | Boundary |
| --- | --- | --- |
| PDV PRQ-05 | partial | Observes the first item, emptying and restoring the cart. |
| PDV PRQ-06 | partial | Observes only whether a channel was used. |
| PDV PRQ-07 | partial | Observes the reasons that stop a confirmation. |
| PDV PRQ-08 | partial | Observes confirmation results. |
| PDV PRQ-11 | partial | Applies current role and establishment to the events. |
| PDV PRQ-12 | partial | Keeps performance and interaction unchanged; clarifies the 60-second metric. |
| PDV PRQ-14 | partial | Observes only whether a Combo applied. |
| PDV PRQ-15 | partial | Observes cancellation without changing it. |

"Partial" means that this delivery only observes the requirement. Its product behavior stays as
it is.

## 2. Behavior Contract

| ID | PRQ/source coverage | Required behavior |
| --- | --- | --- |
| FR-01 | PRQ-05 | A sale starts once, when the first item enters an empty cart. Opening `New sale`, choosing a product or configuring it without adding records nothing. Emptying the cart ends the sale without completion, and the next item starts a new sale. |
| FR-02 | PRQ-05, PRQ-08 | A cart restored after a reload or later visit continues its original sale. It records no second start and its completion has no duration. A cart without a valid sale ID records nothing. |
| FR-03 | PRQ-05, PRQ-06, PRQ-08, PRQ-14 | A sale completes once, when the server confirms the order. The completion reports payment method, number of cart lines, whether a channel was used and whether a Combo applied. An uninterrupted sale also reports its duration. |
| FR-04 | PRQ-07 | A confirmation stopped by changed prices, changed Combos, insufficient stock, invalid configuration or an out-of-date order records one block with every applicable reason. |
| FR-05 | PRQ-08 | A confirmation that ends in a connection, permission, server or other request error records one failure, separate from blocks. The automatic retry contributes only its final result. A manual retry is a new attempt. |
| FR-06 | PRQ-15 | A cancellation starts each time a Manager opens the dialog and completes when the server confirms it. The completion reports duration and whether the stock was all returned, all loss or mixed. Closing the dialog records no completion. |
| FR-07 | PRQ-15 | Each invalid cancellation submission records the names of the invalid fields. Each failed request records one failure. A new submission is a new attempt of the same cancellation. |
| FR-08 | PRQ-08, PRQ-11, PRQ-15 | Events carry only allowed details plus the current establishment and role. Cancellation events exist only for Managers. Money values, product, channel or Combo names, order numbers or identifiers, and the cancellation reason are never sent. |
| FR-09 | PRQ-08, PRQ-12, PRQ-15 | Recording is observational. Screens, rules, permissions, requests, messages and timing stay the same when it works, fails or is disabled. |
| FR-10 | Issue 132 scope; PRQ-12 | The PDV PRD explains how analytics measures the 60-second goal, and the setup guide covers both workflows. |

| ID | FR coverage | Requirement | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | FR-01 | One start per sale | An empty cart | The user opens `New sale`, configures without adding, then adds two items | Nothing is recorded before the first item; exactly one start is recorded | Page hook and browser tests |
| AC-02 | FR-03, FR-05 | One completion per order | A cart ready to confirm | The server confirms, directly or on the automatic retry | Exactly one completion and no failure are recorded | Page hook and browser tests |
| AC-03 | FR-03 | Completion details | A confirmed order | The completion is recorded | It has the submitted payment method, the line count, and correct channel and Combo flags | Page hook and browser tests |
| AC-04 | FR-02, FR-03 | Duration rules | One uninterrupted sale and one restored after reload or return | Each order is confirmed | The first reports elapsed time; the second keeps its original ID, has no second start and omits duration | Hook and browser tests |
| AC-05 | FR-01 | Emptied cart | A started sale | The user clears the cart or removes its last item, then adds another | No completion is recorded for the first sale; the second start has a new ID | Hook and browser tests |
| AC-06 | FR-04 | Distinct block reasons | A cart ready to confirm | The server returns changed values, shortages, invalid configurations, HTTP 400 or HTTP 404 | One block lists every applicable reason and no failure is recorded | Hook test for every reason; browser test for a combined result |
| AC-07 | FR-05 | Failures separate from blocks | A cart ready to confirm | The result is a connection loss after the automatic retry, 401, 403, 422, 429, 5xx, or a 409 without a review result | One failure with its safe code is recorded and no block; a manual retry has the next attempt number | Hook test for every class; browser test for connection and server errors |
| AC-08 | FR-06 | Cancellation start and completion | A Manager on a registered order | The Manager opens the dialog and the server confirms | One start and one completion with stock outcome and duration are recorded | Dialog hook and browser tests |
| AC-09 | FR-06, FR-07 | Cancellation problems | An open dialog | The input is invalid, the request fails, or the dialog closes | Invalid fields or one safe failure are recorded; closing records no completion; reopening records a new start | Dialog hook and browser tests |
| AC-10 | FR-08 | Actor and tenant context | An Operator and a Manager session | Each uses the available PDV actions | Events carry only the current establishment and role; an Operator produces no cancellation event | Hook and browser tests |
| AC-11 | FR-08 | Forbidden contents | Real flows and malformed candidates with private values | Events leave the browser | No forbidden value or unknown property is sent; malformed candidates are dropped | Browser consumer-fixture and flow tests |
| AC-12 | FR-09 | No effect on users | Recording is off, or PostHog rejects requests | The user completes or fails a sale or cancellation | Requests, messages, focus and results match current behavior, with no added message or wait | Existing PDV suites, browser tests, MV-01 and MV-02 |
| AC-13 | FR-02, FR-09 | Saved carts stay valid | A cart saved without a sale ID, or with a malformed one | The user opens `New sale` | The cart is restored in full, no event is recorded for it, and the next sale starts normally | Page hook and browser tests |
| AC-14 | FR-10 | Documentation | The approved metric wording | The delivery is reviewed | The PRD has that wording and the guide names both workflows, their details and the missing-duration rule | Documentation inspection |

### Design Contract

No Doop frame changes. No screen, dialog, text or state changes. MV-01 and MV-02 confirm this.

## 3. Technical Contract

### packages/core

#### Interfaces

Shared interfaces stay provider-neutral and describe types only. No entity, event or use case
changes. Event names and `schema_version: 1` are reused.

```ts
// Illustrative; proposed names are marked (new).
type ProductTelemetryWorkflow = /* existing */ | 'sale' | 'order_cancellation'

type ProductTelemetryBlockReason = // (new)
  | 'prices_changed'
  | 'combos_changed'
  | 'insufficient_stock'
  | 'invalid_configuration'
  | 'order_outdated'

type ProductTelemetryStockOutcome = 'all_returned' | 'all_loss' | 'mixed' // (new)
```

`ProductTelemetryProvider` keeps its method names. These inputs change:

| Method | Contract |
| --- | --- |
| `startWorkflow` | `restoredOccurrenceId` is also accepted for `sale`. |
| `recordBlock` | For `sale`, takes the `attempt` and a non-empty list of reasons, with no fields. `order_cancellation` has no block. |
| `recordValidationFailure` | Accepts `order_cancellation` with `reason` or `lineDispositions`. `sale` has no fields. |
| `recordFailure` | Accepts both workflows with phase `submission`. `insufficient_stock` is not a valid failure code for either. |
| `completeWorkflow` | Requires payment method, item count, channel flag and Combo flag for `sale`, and the stock outcome for `order_cancellation`. |

Existing workflows keep their current types and payloads. The field-name type must gain an
explicit branch for each new workflow, because its final branch currently means `production`.

Exact event contents, in addition to `schema_version`, `environment`, `workflow`, `workflow_id`,
`establishment_id` and `role`:

| Workflow | Event | Properties |
| --- | --- | --- |
| `sale` | `workflow_started` | none |
| `sale` | `workflow_completed` | `attempt`, `payment_method`, `item_count`, `channel_used`, `combo_applied`, optional `duration_ms` |
| `sale` | `workflow_blocked` | `attempt`, `phase: 'submission'`, `block_reasons` |
| `sale` | `workflow_failed` | `attempt`, `phase: 'submission'`, `failure_code`, optional `status_class` |
| `order_cancellation` | `workflow_started` | none |
| `order_cancellation` | `workflow_completed` | `attempt`, `stock_outcome`, optional `duration_ms` |
| `order_cancellation` | `workflow_validation_failed` | `attempt`, `fields` |
| `order_cancellation` | `workflow_failed` | `attempt`, `phase: 'submission'`, `failure_code`, optional `status_class` |

### packages/validation

Add one strict payload schema per workflow and include both in the existing workflow union. Use
the shared envelope and context schemas. The schemas check safe shape, not business rules:

- `payment_method` accepts only the four Core payment methods.
- `item_count` is a positive integer; both flags are booleans.
- `block_reasons` and `fields` are non-empty, have no duplicates and accept only known values.
- Both schemas reuse the shared context schema, which accepts any known role. The Manager-only
  limit is not a schema rule; the dialog hook and the adapter apply it.
- Unknown properties are rejected.

### apps/web

#### UI

**Sale.** The New sale page owns the sale lifecycle through a page-local telemetry hook.

| Moment | Observation |
| --- | --- |
| A line is added while the cart is empty | Start a sale and keep its ID with the cart |
| Restored cart with a valid ID | Continue that sale |
| Cart cleared, last line removed or page left | End the local occurrence; leaving keeps the saved cart and ID |
| Confirmation submitted, or manual retry | Start one attempt |
| Final result of that attempt | Record exactly one completion, block or failure |

Editing, repricing, changing channel and changing payment method keep the same sale. The first
connection loss triggers the existing automatic retry and records nothing by itself.

| Confirmation result | Recorded as |
| --- | --- |
| `registered`, including `replayed` | Completion. Flags and line count come from the returned order; payment method comes from the submitted request. |
| Change of kind `catalog` or `channel` | Block reason `prices_changed` |
| Change of kind `combo` | Block reason `combos_changed` |
| Any shortage | Block reason `insufficient_stock` |
| Any invalid configuration | Block reason `invalid_configuration` |
| HTTP 400 or 404 | Block reason `order_outdated` |
| No response after the automatic retry, or on a manual retry | Failure `network_error` |
| Any other unsuccessful response | Failure mapped from its status |
| Review result with no recognized reason | Failure `unknown` |
| Exception thrown by the request itself, with no response | Failure `unknown` |

Reasons come from both HTTP 200 and HTTP 409 review bodies. A review result is a body with a
recognized `kind` (`repriced`, `review-required` or `correction-required`). Telemetry checks this by
itself, because the page's current 409 branch also accepts an ordinary error body. A 409 without a
recognized `kind` is a `conflict` failure. The page's own handling does not change.

**Saved cart.** The version 3 envelope gains one optional sale ID. The storage version does not
change, so existing carts stay valid. An absent or malformed ID is dropped without discarding the
cart. The ID is a random analytics identifier, not an order identifier or idempotency key. When the
cart is saved again, a valid ID is kept even if analytics is unavailable during that visit. No start
time or user data is stored.

**Cancellation.** The dialog hook starts an occurrence when `open` becomes true for a Manager and
ends it when the dialog closes or unmounts. Each submission starts an attempt. The completion is
recorded only after a successful response and before the dialog closes. The stock outcome comes
from the submitted per-line choices. The cancel action exposes the response status to its consumer
before throwing the existing error, and its mutation, cache refresh and message stay the same.

**Failure codes.** A PDV status mapping follows the existing MRP pattern:

| Status | Code |
| --- | --- |
| 0 | `network_error` |
| 400 (cancellation only), 422 | `invalid_input` |
| 401 / 403 | `unauthorized` / `forbidden` |
| 409 | `conflict` |
| 429 | `rate_limited` |
| 5xx | `server_error` |
| Other, including 404 on cancellation | `unknown` |

Consumers use only `useAnalyticsContext`. No telemetry call is awaited, changes state that affects
rendering, or decides a business branch. The telemetry hooks also isolate their own work, including
reading a response and mapping its reasons: an unreadable result drops the observation and never
reaches the page's error handling.

#### Provision

The PostHog adapter keeps ownership of identity, validation, allowlisting and sending.

- **Restore:** a `sale` started with a valid `restoredOccurrenceId` reuses that ID, emits no start
  and never reports a duration. An invalid ID gives an inert handle.
- **Identity order:** the page restores its cart before the provider above it resolves the
  identity. The restored handle must therefore stay usable instead of becoming inert. It has no
  start to emit, so nothing is sent until a confirmation.
- **Identity of an observation:** each attempt keeps the existing rule. It is recorded only while
  the identity that was current when it started is still current, and it carries that role and
  establishment. A sale may continue under another user of the same establishment. When the page's
  establishment changes, it ends the occurrence and loads that establishment's own cart.
- **Manager only:** an `order_cancellation` start without a current Manager identity gives an inert
  handle, and no cancellation event is sent under another role.
- **New sale without a ready identity:** the handle stays inert and has no ID, as for other
  authenticated workflows. Nothing is saved or recorded.
- **Sale block:** recorded at most once per attempt. Two confirmations with the same reasons record
  two blocks. The signature-based deduplication of existing workflows does not change.
- **Allowlist:** add `payment_method`, `item_count`, `channel_used`, `combo_applied`,
  `block_reasons` and `stock_outcome`. Outgoing events must pass both the schema and the allowlist.
- **Dashboard events:** their names, schema, allowlisted properties and method stay unchanged. Both new
  workflows use the workflow schema, never the Dashboard one.
- **Failure isolation:** every method keeps swallowing its errors.

### Path map

#### packages/core

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/core/src/shared/interfaces/product-telemetry-block-reason.ts` | Create | FR-04, AC-06 | Sale block reasons |
| `packages/core/src/shared/interfaces/product-telemetry-stock-outcome.ts` | Create | FR-06, AC-08 | Cancellation stock outcomes |
| `packages/core/src/shared/interfaces/product-telemetry-workflow.ts` | Modify | FR-01, FR-06, AC-01, AC-08 | Add both workflows |
| `packages/core/src/shared/interfaces/product-telemetry-field-name.ts` | Modify | FR-07, AC-09 | Cancellation fields; explicit branches |
| `packages/core/src/shared/interfaces/product-telemetry-event.ts` | Modify | FR-03, FR-04, FR-06, FR-08, AC-03, AC-11 | Event contents |
| `packages/core/src/shared/interfaces/product-telemetry-provider.ts` | Modify | FR-02, FR-03, FR-04, FR-05, FR-06, FR-07, AC-04 | Restore, block, failure and completion inputs |
| `packages/core/src/shared/interfaces/index.ts` | Modify | FR-04, FR-06, AC-06, AC-08 | Export the new types |

#### packages/validation

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/validation/src/web/sale-telemetry-payload-schema.ts` | Create | FR-03, FR-04, FR-05, FR-08, AC-03, AC-11 | Strict sale payloads |
| `packages/validation/src/web/order-cancellation-telemetry-payload-schema.ts` | Create | FR-06, FR-07, FR-08, AC-10, AC-11 | Strict cancellation payloads |
| `packages/validation/src/web/product-telemetry-workflow-schema.ts` | Modify | FR-08, AC-11 | Accept both workflow names |
| `packages/validation/src/web/product-telemetry-workflow-payload-schema.ts` | Modify | FR-08, AC-11 | Include both schemas in the union |
| `packages/validation/src/index.ts` | Modify | FR-08, AC-11 | Export both schemas |

#### apps/web

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `apps/web/src/provision/telemetry/posthog-product-telemetry-provider.ts` | Modify | FR-02, FR-03, FR-04, FR-08, FR-09, AC-04, AC-11, AC-12 | Restore, block, completion details and allowlist |
| `apps/web/src/ui/pdv/hooks/pdv-action-telemetry-failure.ts` | Create | FR-05, FR-07, AC-07, AC-09 | Map status to safe failure code |
| `apps/web/src/ui/pdv/hooks/use-cancel-order-action.ts` | Modify | FR-07, AC-09 | Expose the failure status |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/use-sale-telemetry.ts` | Create | FR-01, FR-02, FR-03, FR-04, FR-05, AC-01, AC-02, AC-06, AC-07 | Sale lifecycle and result classification |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/use-new-sale-page.ts` | Modify | FR-01, FR-02, FR-03, FR-04, FR-05, FR-09, AC-05, AC-12 | Report cart and confirmation moments |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart-storage.ts` | Modify | FR-02, AC-04, AC-13 | Optional sale ID in the saved cart |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/tests/use-sale-telemetry.test.ts` | Create | AC-01, AC-03, AC-06, AC-07 | Lifecycle, reasons and failures |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/tests/use-new-sale-page.test.ts` | Modify | AC-02, AC-04, AC-05, AC-12, AC-13 | Page integration and unchanged behavior |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/use-cancel-order-telemetry.ts` | Create | FR-06, FR-07, AC-08, AC-09, AC-10 | Cancellation lifecycle |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/use-cancel-order-dialog.ts` | Modify | FR-06, FR-07, FR-09, AC-08, AC-09, AC-12 | Report dialog and submission moments |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/tests/use-cancel-order-telemetry.test.ts` | Create | AC-08, AC-09, AC-10 | Lifecycle, stock outcomes and roles |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/tests/use-cancel-order-dialog.test.ts` | Modify | AC-08, AC-09, AC-12 | Dialog integration and unchanged behavior |
| `apps/web/src/ui/shared/widgets/layouts/root-layout/application-providers/tests/application-providers-analytics.test.tsx` | Modify | AC-04, AC-06, AC-08, AC-10, AC-11, AC-12 | Real adapter with a fake PostHog client, in CI |
| `apps/web/tests/fixtures/analytics-consumer-fixture.tsx` | Modify | AC-10, AC-11 | Valid and malformed candidates for both workflows, on their own buttons |
| `apps/web/tests/fixtures/analytics-transport-fixture.ts` | Modify | AC-03, AC-08, AC-11 | Read the captured workflow events without SDK properties |
| `apps/web/tests/mrp/pages/products.page.test.ts` | Modify | FR-08, AC-11 | Remove a timing race from the existing completion retry case |
| `apps/web/tests/pdv/pages/new-sale.page.test.ts` | Modify | AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-10, AC-11, AC-12, AC-13 | Sale events through the real SDK and simulated PostHog |
| `apps/web/tests/pdv/pages/order.page.test.ts` | Modify | AC-08, AC-09, AC-10, AC-11, AC-12 | Cancellation events through the real SDK and simulated PostHog |

#### documentation

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `documentation/prds/pdv.md` | Modify | FR-10, AC-14 | Approved explanation of the 60-second measurement |
| `documentation/features/shared/feature-usage-analytics/native-insights.md` | Modify | FR-10, AC-14 | Cover both workflows and their new details |
| `documentation/features/shared/feature-usage-analytics/changes/pdv-sale-and-cancellation/spec.md` | Create | FR-10, AC-14 | This contract |

### Cross-layer flow and decisions

The PDV server response remains the only source of truth. The page or dialog observes the response,
the shared context forwards a typed observation, and the adapter adds identity, validates and sends
it. Nothing flows back except the opaque sale ID saved with the cart.

| Decision | Chosen approach | Alternative | Reason and accepted trade-off |
| --- | --- | --- | --- |
| Event names | Reuse the generic workflow events with two workflow names | New PDV event names | Existing insights and validation keep working; completion details differ per workflow. |
| Sale continuity | Optional ID in the saved cart | Separate storage entry | The ID and cart cannot drift apart; tabs that share a cart share the ID. |
| Restored duration | Omit it | Save the start time | Idle time between visits would distort the metric; those sales have no duration. |
| Sale blocks | One per attempt with a list of reasons | One event per reason, or signature deduplication | Counts match confirmations; charts must break down a list. |

**Shared changes already on `main`:** https://github.com/JohnPetros/balcato/pull/131 added Dashboard
events to the adapter, the Core telemetry contracts and barrel, the Validation barrel and
`native-insights.md`. This delivery builds on them and must keep them working.

**Release condition:** the Identity-owned privacy policy must describe the new details before this
reaches production, where collection is on. No feature flag separates this delivery from existing
collection.

## 4. Verification Contract

`apps/web/src/provision/**` and `ui/**/hooks/*-action.ts` are `indirect`: they must not get direct
tests. `packages/validation` has no test script. The adapter, schemas and cancel action are
therefore proved through their consumers. Hook tests with a mocked analytics context prove what the
UI reports. Two boundaries prove what the adapter does:

- `application-providers-analytics.test.tsx` already drives the real adapter with a fake PostHog client
  through a small `useAnalyticsContext` consumer, and it runs in CI. This delivery extends it to cover
  IDs, durations, blocks per attempt, allowed contents, roles and a client that cannot start. New
  cases act only through `useAnalyticsContext`.
- Browser tests with the real SDK and simulated PostHog cover the same contents in complete flows.

Widget component tests keep mocking their owning hook. No eligible Core use case changes, so mutation
checks do not apply.

| Acceptance | Checker and permitted boundary | Expected assertion | Evidence target |
| --- | --- | --- | --- |
| AC-01 | `use-sale-telemetry.test.ts`; `new-sale.page.test.ts` | No event before the first item, then one start | `evaluation.md` |
| AC-02 | `use-new-sale-page.test.ts`; `new-sale.page.test.ts` | One completion for direct success and for loss followed by automatic retry | `evaluation.md` |
| AC-03 | `use-sale-telemetry.test.ts`; `new-sale.page.test.ts` | Exact details with and without channel and Combo; lines counted, not units | `evaluation.md` |
| AC-04 | `use-new-sale-page.test.ts`; `application-providers-analytics.test.tsx`; `new-sale.page.test.ts` | Hook: the saved ID is passed back. CI adapter: a sale restored on mount, before the account resolves, and confirmed afterwards reuses its ID with no start and no duration; an invalid ID records nothing. Browser: same ID after reload and return, one start in total, no duration; duration present otherwise | `evaluation.md` |
| AC-05 | `use-new-sale-page.test.ts`; `new-sale.page.test.ts` | Hook: clear and last-line removal both end the sale. Browser: the next ID differs | `evaluation.md` |
| AC-06 | `use-sale-telemetry.test.ts`; `application-providers-analytics.test.tsx`; `new-sale.page.test.ts` | Hook: every reason and combined reasons. CI adapter and browser: the same reason in two confirmations sends two blocks | `evaluation.md` |
| AC-07 | `use-sale-telemetry.test.ts`; `use-new-sale-page.test.ts`; `new-sale.page.test.ts` | Correct code per class, including a 409 without a recognized `kind` and a review without reasons; one result per attempt; next number on manual retry | `evaluation.md` |
| AC-08 | `use-cancel-order-telemetry.test.ts`; `application-providers-analytics.test.tsx`; `order.page.test.ts` | Hook: each stock outcome. CI adapter and browser: one start, one completion and a duration | `evaluation.md` |
| AC-09 | `use-cancel-order-dialog.test.ts`; `use-cancel-order-telemetry.test.ts`; `order.page.test.ts` | Invalid fields without values, one failure per attempt, no completion on close, new start on reopen. The UI limits the reason length, so invalid input is proved at the hook boundary. | `evaluation.md` |
| AC-10 | `use-cancel-order-telemetry.test.ts`; `application-providers-analytics.test.tsx`; `new-sale.page.test.ts`; `order.page.test.ts` | Current role and establishment; no Operator cancellation event, including a direct candidate from the CI adapter test and the consumer fixture | `evaluation.md` |
| AC-11 | `application-providers-analytics.test.tsx`; `new-sale.page.test.ts` and `order.page.test.ts` with the consumer fixture | Exact property names; private sentinels, unknown properties and invalid values never leave | `evaluation.md` |
| AC-12 | Existing PDV suites in normal mode; both page suites with a rejecting PostHog route; `application-providers-analytics.test.tsx` with a client that cannot start; both hook suites with an unreadable result; MV-01; MV-02 | Same requests, messages and results; an order registered with an unreadable body still shows success; no PostHog request when disabled | `evaluation.md` |
| AC-13 | `use-new-sale-page.test.ts`; `new-sale.page.test.ts` | Full cart restored, no event, next sale recorded | `evaluation.md` |
| AC-14 | Inspection of `pdv.md` and `native-insights.md` | Approved wording and both workflows present | `evaluation.md` |

Gated browser event cases run only with `BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE=1`, inside the same
environment guard used by the Products page suite. The CI workflow does not set that variable, so
their evidence must come from a recorded local run. The new fixture candidates use their own
buttons, so existing event counts do not change.

**Coverage gate:** CI requires 80% of lines and 70% of branches on changed Web lines, measured by
Vitest only. `application-providers-analytics.test.tsx` and the hook tests must cover the changed adapter
and hook lines. Check the gate locally before the pull request. Do not add a direct adapter test or
lower the threshold.

Simulated PostHog proves what leaves the browser, not arrival in the real project. Committed browser
tests capture no screenshots.

| Command | Purpose and prerequisites |
| --- | --- |
| `pnpm --filter web exec vitest run src/ui/pdv/widgets/pages/new-sale-page src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog src/ui/shared/widgets/layouts/root-layout/application-providers` | Changed page and dialog hooks, and the adapter in CI |
| `pnpm --filter web exec playwright test tests/pdv/pages/new-sale.page.test.ts tests/pdv/pages/order.page.test.ts` | Existing behavior with analytics off; mocked transport |
| `BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE=1 pnpm --filter web exec playwright test tests/pdv/pages/new-sale.page.test.ts tests/pdv/pages/order.page.test.ts --grep analytics` | New event cases with the real SDK and simulated PostHog |
| `BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE=1 pnpm --filter web exec playwright test tests/mrp/pages/products.page.test.ts tests/mrp/pages/new-product.page.test.ts tests/identity/pages/account.page.test.ts --grep analytics` | Existing workflows after the shared adapter and fixture change |
| `BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE=1 pnpm --filter web exec playwright test tests/analytics/pages/dashboard.page.test.ts --grep "product telemetry"` | Dashboard events after the shared adapter change |
| `pnpm --filter @balcato/core check:types` | Core contracts |
| `pnpm --filter @balcato/validation check:types` | Schemas and their exports |
| `pnpm --filter web check:types` | Web consumers |
| `pnpm check:changed` | Lint, complexity, architecture, test integrity and changed-lines coverage for the changed scope |
| `pnpm check:spec-implementation -- documentation/features/shared/feature-usage-analytics/changes/pdv-sale-and-cancellation/spec.md --base origin/main` | Path map against the delivered files, after fetching `main` |

### Manual setup with simulated PostHog

Issue 132 asks for the manual check with a simulated PostHog. Start the web app in `stg` mode with
the fake `VITE_POSTHOG_*`, Sentry and release values from `apps/web/playwright.config.ts`, but without
`BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE`, so that no test buttons appear. Keep the real local server.
In the Playwright CLI session, answer every request to `posthog.invalid` and `sentry.invalid` locally,
hide the browser automation signals as `analytics-transport-fixture.ts` does, and use a normal Chrome
user agent, because PostHog drops headless browsers. Keep `BALCATO_PLAYWRIGHT_MOCK_SSR_AUTH` unset, so
that sign-in is real. No event may reach a real project.

### MV-01 — Operator completes a sale

- **Acceptance:** AC-01, AC-04, AC-05, AC-12.
- **Prerequisites:** PostgreSQL, server (`http://localhost:4444`) and web app
  (`http://localhost:4000`) healthy; local Operator seed account; one sellable product with stock;
  the simulated PostHog setup above.
- **Viewport and frame:** 1440 × 900 and 390 × 844. No frame, because nothing visual changes.

1. Sign in as the Operator and open `New sale`.
2. Using only the keyboard, add an item, choose a payment method and open the confirmation.
3. Return to the cart, reload the page and check that the cart is restored.
4. Confirm the order, then start another sale and clear it.

**Expected proof:** the order appears in `Orders` with the right lines; one registration request is
sent; focus, messages and layout match current behavior. The simulated PostHog receives one start and
one completion without duration for the first sale, and only a start for the cleared sale. No new
console error appears.

**Capture and comparison:** fresh screenshots of the cart and confirmation at both viewports in
`apps/web/.playwright-cli/screenshots/`, compared with the same screens on the base revision.

**Cleanup:** sign out and stop the processes started for the check. Keep shared services running.

### MV-02 — Manager cancels an order

- **Acceptance:** AC-08, AC-09, AC-10, AC-12.
- **Prerequisites:** the MV-01 services; local Manager seed account; the order from MV-01.
- **Viewport and frame:** 1440 × 900 and 390 × 844. No frame, because nothing visual changes.

1. Sign in as the Manager and open the order details.
2. Open `Cancel order` with the keyboard, close it and reopen it.
3. Choose `Record as loss` for one line, enter a reason and confirm.
4. Sign in as the Operator and open the same order.

**Expected proof:** the order shows `Canceled` with the chosen stock outcome after a reload; one
cancellation request is sent; focus returns correctly when the dialog closes; the Operator has no
cancel action. The simulated PostHog receives two starts with different IDs and one completion with the
stock outcome, without the reason, all for the Manager. No new console error appears.

**Capture and comparison:** fresh screenshots of the dialog at both viewports in
`apps/web/.playwright-cli/screenshots/`, compared with the base revision.

**Cleanup:** sign out and stop the processes started for the check. Keep shared services running.

## 5. Documentation alignment and revision history

| Authority | Applies to | Alignment |
| --- | --- | --- |
| [PDV PRD](../../../../../prds/pdv.md) | Sale and cancellation behavior, 60-second metric | Metric explanation approved by the user and applied before this Spec; no other change |
| [Architecture](../../../../../architecture.md) | Browser telemetry boundary, stored metadata, privacy and failure isolation | Confirmed, no change |
| [Modules](../../../../../modules.md) | PDV owns the observed moments; shared provision owns sending | Confirmed, no change |
| [Tooling](../../../../../tooling.md) and [Infrastructure](../../../../../infrastructure.md) | Commands and PostHog environments | Commands confirmed. Their PostHog environment statements differ from the real settings and are corrected separately |
| [Code conventions](../../../../../rules/code-conventions-rules.md) | All TypeScript changes | Selected Rule |
| [Core package](../../../../../rules/core-package-rules.md) | Shared telemetry contracts | Selected Rule |
| [Validation package](../../../../../rules/validation-package-rules.md) | Payload schemas and exports | Selected Rule |
| [Provision layer](../../../../../rules/provision-layer-rules.md) | PostHog adapter | Selected Rule |
| [UI layer](../../../../../rules/ui-layer-rules.md) | PDV hooks and saved cart | Selected Rule |
| [Widget testing](../../../../../rules/widget-testing-rules.md) | Hook and browser tests | Selected Rule |

| Revision | Date | Material change and reason |
| --- | --- | --- |
| 1 | 2026-12-28 | Initial contract from issue 132 and the ten decisions accepted by the user |
| 2 | 2026-12-28 | Aligned with `main` after https://github.com/JohnPetros/balcato/pull/131: Dashboard events must be preserved, and the existing provider test proves the adapter in CI, which replaces the accepted coverage risk. Behavior is unchanged. |
| 2 | 2026-12-28 | Non-material Path map correction: added `analytics-transport-fixture.ts`, where both page suites share one event reader. |
| 2 | 2026-12-29 | Non-material Path map correction: added `products.page.test.ts`, whose existing analytics case had a timing race. |
