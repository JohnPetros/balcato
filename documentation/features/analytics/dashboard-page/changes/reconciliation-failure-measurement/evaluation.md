---
feature: "analytics/dashboard-page/changes/reconciliation-failure-measurement"
spec: ./spec.md
spec_revision: 1
plan: ./plan.md
status: completed
updated_at: 2026-12-25
---

# Evaluation

Evaluation of Spec revision `1` against the current implementation.

Current result: the four tasks are integrated and every criterion has current evidence. The independent
implementation review has no open blocker. The implementation
candidate passed the PR CI gate, so the delivery is completed.

## Acceptance matrix

| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-01 | EV-02, EV-04 | passed |
| AC-02 | EV-02 | passed |
| AC-03 | EV-02 | passed |
| AC-04 | EV-02 | passed |
| AC-05 | EV-02, EV-04 | passed |
| AC-06 | EV-04 | passed |
| AC-07 | EV-04 | passed |
| AC-08 | EV-08 | passed |
| AC-09 | EV-02, EV-04, MV-01 | passed |
| AC-10 | EV-02, EV-04, EV-05 | passed |
| AC-11 | EV-04 | passed |
| AC-12 | EV-04, EV-05 | passed |
| AC-13 | EV-06 | passed |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| EV-01 | Plan | `pnpm check:spec-implementation -- <spec> --plan-only --base origin/main` | 47 paths, 4 tasks, no error | passed |
| EV-02 | Core tests | `pnpm --filter @balcato/core exec vitest run --coverage` | 1563 of 1563 tests; changed lines 100%, changed branches 100% | passed |
| EV-03 | Mutation | `pnpm --filter @balcato/core test:mutation --files src/analytics/use-cases/get-sales-analytics-use-case.ts` | 87.34% (previously 80.95%): 268 killed, 1 timeout, 39 survived. No survivor in the comparison or recording code. The one survivor in the edited region puts an invalid text value in the initial facts list, which was there before and is type-invalid. The other 38 are in aggregation code this delivery did not change. Report: `packages/core/reports/mutation/index.html` | passed |
| EV-04 | Route tests | `pnpm --filter server exec vitest run src/analytics/rest/controllers/tests/get-sales-analytics.controller.test.ts --coverage` | 24 of 24 tests on PostgreSQL (Testcontainers); changed lines 94.74%, changed branches 100% | passed |
| EV-05 | Regression proof | Route tests with the cursor encoding and the savepoint temporarily removed | Both target cases failed with 503 instead of 200; the file was restored and compared | passed |
| EV-06 | Architecture | `pnpm --filter @balcato/core check:architecture` on the candidate and with one temporary import in each direction | Candidate: no violation. Temporary imports: `core-analytics-module-boundary` and `core-pdv-module-boundary` errors; files removed | passed |
| EV-07 | Static checks | The steps of `pnpm check:changed`, run one by one: Biome, complexity, types of all four workspaces, architecture of Core and server | No error | passed |
| EV-08 | Migration review | Generated `0039_analytics_reconciliation_failures.sql` read against section 3 | Two enums, one table with 14 columns, two checks and the unique index match; no order, product, channel, user or customer column | passed |
| EV-09 | Test integrity | `pnpm check:test-integrity --base origin/main` | Only the existing error for `seed-env.test.ts`; see FND-02 | failed |
| EV-10 | Consumers | Server route tests for cancel, get, list and register order, and stock attention | 48 of 48 tests | passed |
| EV-11 | Seed | Migrations and `db:seed` on a disposable PostgreSQL container holding one failure record | Seed finished; 62 orders, 0 failure records | passed |

## Manual evidence

| ID | Scenario | Criteria | Expected | Observed | Status |
| --- | --- | --- | --- | --- | --- |
| MV-01 | Dashboard with a failing recording | AC-09 | See Spec section 4 | With the trigger: 200 in both loads, no record, one safe log line per load, refresh reached by keyboard, no console error. Without it: two refreshes left one summary record with 2 occurrences (205120 and 53 expected, 201380 and 52 actual). Same headings, controls and messages as the reference, which was captured on this candidate before the temporary edit (no web file changes in this delivery). Captures: `mv01-reference-desktop.png`, `mv01-trigger-desktop.png` and `mv01-trigger-narrow.png` in `apps/web/.playwright-cli/screenshots/`. Cleanup confirmed | passed |

## PR CI

Pull Request: https://github.com/JohnPetros/balcato/pull/128. All 42 checks passed on the implementation
candidate `5b75b085f8aca9d5f3c943f24d46fc4f1877980f`.

| ID | Workflow | Result | Run |
| --- | --- | --- | --- |
| CI-01 | Core CI | passed: 1563 tests; lines 92.59% (floor 83.9%), branches 88.5% (floor 79.8%); changed lines and branches 100%. Mutation gate passed: Analytics 87.80% (target branch 82.06%), use case 87.34% (target branch 80.95%) | [51856354410](https://github.com/JohnPetros/balcato/actions/runs/51856354410) |
| CI-02 | Server CI | passed: 846 tests; lines 85.82% (floor 80%), branches 70.07% (floor 61.4%); changed lines 94.74%, changed branches 100% | [51856354486](https://github.com/JohnPetros/balcato/actions/runs/51856354486) |
| CI-03 | Web CI | passed: 1662 widget tests and 590 route tests; lines 72.6% (floor 58.3%), branches 67.21% (floor 54.3%); no changed Web line | [51856354405](https://github.com/JohnPetros/balcato/actions/runs/51856354405) |
| CI-04 | Validation CI | passed | [51856354470](https://github.com/JohnPetros/balcato/actions/runs/51856354470) |

Email CI does not apply: no path in its filter changed. CD and release workflows are not PR checks.

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| FND-01 | Environment | Preflight: the worktree has no `.env.local` for server and web | MV-01 | resolved | The user authorized the agent to copy both files; they stay ignored by Git |
| FND-02 | Pre-existing | EV-09 | EV-09 | accepted_non_blocking | `seed-env.test.ts` tests an unlisted source on the unmodified base too; outside this scope, as the Spec records |
| FND-03 | Coverage | First run of the changed-lines check: 57.14% of branches | EV-04 | resolved | Unreachable fallbacks removed; checks rerun |
| FND-04 | Pre-existing | MV-01 server log: `EventValidationError: establishmentId: Invalid UUID` at startup | none | accepted_non_blocking | An older event in the local Inngest queue; no Analytics function exists |
| FND-05 | Missing proof | Implementation Reviewer: no route test covered canceled orders in the stored totals | EV-04, AC-05 | resolved | An order canceled inside the period was added to the route case. The case fails without the status filter; 24 of 24 pass with it |
| FND-06 | Pre-existing | Implementation Reviewer: the top-level `describe` of the controller test uses the class identifier | none | accepted_non_blocking | Same line on the base; wider cleanup of the file is excluded |

## Rule and documentation compliance

| Authority | Reference | Result | Notes |
| --- | --- | --- | --- |
| Analytics PRD | PRQ-09 | aligned | Two approved sentences added before the Spec opened |
| REST client | `GET /analytics/sales` | unchanged | Route, query, response and errors did not change |

## Delivery disposition

| Requirement | Disposition | Reason |
| --- | --- | --- |
| PRQ-09 | partially delivered | FR-01 to FR-07 deliver the reconciliation failure measurement; its other measurements belong to other issues |
| PRQ-02 | contribution delivered | FR-08 corrects periods with more than 500 orders (user-absorbed); no other part changed |
| PRQ-04, PRQ-06 | unchanged | FR-02 only compares their totals; their behavior did not change |

## Lessons learned

- No durable lesson identified

## Continuation handoff

- **Branch/candidate:** `feat/dashboard-reconciliation-failures`, over `a7163014`
- **Progress:** T1 to T4 integrated and verified
- **Interrupted/uncommitted paths:** none
- **Unfinished criteria:** none
- **Blockers and stale evidence:** none
- **Latest checkers:** EV-02 to EV-11, MV-01 and CI-01 to CI-04
- **Next useful action:** none; merge is the user's decision

## History

| Date/Time | Event |
| --- | --- |
| 2026-12-25 | Spec set to `in_progress` and preflight executed |
| 2026-12-25 | T1 to T4 implemented, integrated and verified |
| 2026-12-25 | Independent review: one blocker (FND-05), corrected and EV-04 rerun |
| 2026-12-25 | Reviewer confirmed the correction; Evaluation set to `ready` |
| 2026-12-25 | PR 128 opened; CI passed on the implementation candidate; delivery completed |
