---
feature: "analytics/dashboard-page/changes/reconciliation-failure-measurement"
spec: ./spec.md
spec_revision: 2
plan: ./plan.md
status: completed
updated_at: 2026-12-25
---

# Evaluation

Evaluation of Spec revision `2` against the current implementation.

Current result: revision 1 was delivered in PR 128. The automated PR review then led to revision 2, which
makes the read of many orders cheaper. Revision 2 is implemented, verified and independently
reviewed, and its PR CI passed.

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
| AC-14 | EV-02, EV-04 | passed |
| AC-15 | EV-12 | passed |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| EV-01 | Plan | `pnpm check:spec-implementation -- <spec> --plan-only --base origin/main` | 47 paths, 4 tasks, no error | passed |
| EV-02 | Core tests | `pnpm --filter @balcato/core exec vitest run --coverage` | 1567 of 1567 tests; changed lines 100%, changed branches 100% (revision 1: 1563 tests) | passed |
| EV-03 | Mutation | `pnpm --filter @balcato/core test:mutation --files src/analytics/use-cases/get-sales-analytics-use-case.ts` | 89.18% (base branch 80.95%, revision 1 87.34%): 271 killed, 1 timeout, 33 survived. No survivor in the comparison, recording or accumulation code, except one equivalent mutant: without the null check, a missing cancellation date still falls outside every period. The others are in presentation and calendar code whose logic did not change. Report: `packages/core/reports/mutation/index.html` | passed |
| EV-04 | Route tests | `pnpm --filter server exec vitest run src/analytics/rest/controllers/tests/get-sales-analytics.controller.test.ts --coverage` | 25 of 25 tests on PostgreSQL (Testcontainers); changed lines 96.49%, changed branches 90.91%; rerun after FND-10 and FND-11 | passed |
| EV-05 | Regression proof | Route tests with the cursor encoding and the savepoint temporarily removed | Both target cases failed with 503 instead of 200; the file was restored and compared | passed |
| EV-06 | Architecture | `pnpm --filter @balcato/core check:architecture` on the candidate and with one temporary import in each direction | Candidate: no violation. Temporary imports: `core-analytics-module-boundary` and `core-pdv-module-boundary` errors; files removed | passed |
| EV-07 | Static checks | The steps of `pnpm check:changed`, run one by one: Biome, complexity, types of all four workspaces, architecture of Core and server | No error. On revision 2, complexity first failed (FND-10) and passed after the correction | passed |
| EV-08 | Migration review | Generated `0039_analytics_reconciliation_failures.sql` read against section 3 | Two enums, one table with 14 columns, two checks and the unique index match; no order, product, channel, user or customer column | passed |
| EV-09 | Test integrity | `pnpm check:test-integrity --base origin/main` | Only the existing error for `seed-env.test.ts`; see FND-02 | failed |
| EV-10 | Consumers | Server route tests for cancel, get, list and register order, and stock attention | 70 of 70 tests in all order and stock-attention controllers, on revision 2 | passed |
| EV-11 | Seed | Migrations and `db:seed` on a disposable PostgreSQL container holding one failure record | Seed finished; 62 orders, 0 failure records | passed |
| EV-12 | Read cost | Temporary route measurement on a disposable PostgreSQL: 2,000 orders in 90 days, fixed clock, same seeded data on `9789cb5a` and on revision 2, median of 3 loads after a warm-up; measurement file removed | Connection held 282 ms before and 129 ms after; response bodies have the same SHA-256. A light request during four heavy loads went from 748 ms to 385 ms. Every order had a different product, which is the worst case for the product lookup | passed |

## Manual evidence

| ID | Scenario | Criteria | Expected | Observed | Status |
| --- | --- | --- | --- | --- | --- |
| MV-01 | Dashboard with a failing recording | AC-09 | See Spec section 4 | With the trigger: 200 in both loads, no record, one safe log line per load, refresh reached by keyboard, no console error. Without it: two refreshes left one summary record with 2 occurrences (205120 and 53 expected, 201380 and 52 actual). Same headings, controls and messages as the reference, which was captured on this candidate before the temporary edit (no web file changes in this delivery). Captures: `mv01-reference-desktop.png`, `mv01-trigger-desktop.png` and `mv01-trigger-narrow.png` in `apps/web/.playwright-cli/screenshots/`. Cleanup confirmed | passed |

## PR CI

Pull Request: https://github.com/JohnPetros/balcato/pull/128. All 42 checks passed on the implementation
candidate `5b75b085f8aca9d5f3c943f24d46fc4f1877980f` (revision 1) and again on
`e7a08a159392406edea273cf603935c30833007a` (revision 2).

| ID | Workflow | Result | Run |
| --- | --- | --- | --- |
| CI-01 | Core CI | passed: 1563 tests; lines 92.59% (floor 83.9%), branches 88.5% (floor 79.8%); changed lines and branches 100%. Mutation gate passed: Analytics 87.80% (target branch 82.06%), use case 87.34% (target branch 80.95%) | [51856354410](https://github.com/JohnPetros/balcato/actions/runs/51856354410) |
| CI-02 | Server CI | passed: 846 tests; lines 85.82% (floor 80%), branches 70.07% (floor 61.4%); changed lines 94.74%, changed branches 100% | [51856354486](https://github.com/JohnPetros/balcato/actions/runs/51856354486) |
| CI-03 | Web CI | passed: 1662 widget tests and 590 route tests; lines 72.6% (floor 58.3%), branches 67.21% (floor 54.3%); no changed Web line | [51856354405](https://github.com/JohnPetros/balcato/actions/runs/51856354405) |
| CI-04 | Validation CI | passed | [51856354470](https://github.com/JohnPetros/balcato/actions/runs/51856354470) |
| CI-05 | Core CI, revision 2, head `e7a08a15` | passed: 1567 tests; lines 92.59%, branches 88.51%; changed lines and branches 100%. Mutation gate passed: Analytics 89.49% (target branch 82.06%), use case 89.18% (target branch 80.95%) | [51865688132](https://github.com/JohnPetros/balcato/actions/runs/51865688132) |
| CI-06 | Server CI, revision 2, head `e7a08a15` | passed: 847 tests; lines 85.87%, branches 70.07%; changed lines 96.49%, changed branches 90.91% | [51865688106](https://github.com/JohnPetros/balcato/actions/runs/51865688106) |
| CI-07 | Web CI, revision 2, head `e7a08a15` | passed: 1678 widget tests and 602 route tests; no changed Web line | [51865688050](https://github.com/JohnPetros/balcato/actions/runs/51865688050) |
| CI-08 | Validation CI, revision 2, head `e7a08a15` | passed | [51865688030](https://github.com/JohnPetros/balcato/actions/runs/51865688030) |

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
| FND-07 | Performance | [PR comment](https://github.com/JohnPetros/balcato/pull/128#discussion_r5057563548), P2: complete orders are loaded and kept in memory while a connection is held | AC-14, AC-15 | resolved | Confirmed by measurement. The user chose to fix it here: Spec revision 2, lean batches and running totals |
| FND-08 | Rule violation | [PR comment](https://github.com/JohnPetros/balcato/pull/128#discussion_r5057563701), P3: the controller test calls the repository with an empty input | EV-04 | resolved | The assertion and the unreachable empty-input branch were removed; the contract no longer defines it |
| FND-09 | Rule violation | [PR comment](https://github.com/JohnPetros/balcato/pull/128#discussion_r5057563839), P3: three test helpers are arrow constants | EV-04 | resolved | Declared with `function` |
| FND-10 | Complexity | `findActivityBatch` grew above its allowed size (Halstead volume 1614, limit 1532) | EV-07, EV-04 | resolved | Cursor condition moved to a private method; complexity, types and route tests rerun |
| FND-11 | Missing proof | Implementation Reviewer, not blocking: no route test proved lines of a second batch, and the `addOccurrences` comment omitted the minimum of one input | EV-04 | resolved | The case with more than 500 orders now asserts the product of its oldest order; comment completed |

## Rule and documentation compliance

| Authority | Reference | Result | Notes |
| --- | --- | --- | --- |
| Analytics PRD | PRQ-09 | aligned | Two approved sentences added before the Spec opened |
| REST client | `GET /analytics/sales` | unchanged | Route, query, response and errors did not change |

## Delivery disposition

| Requirement | Disposition | Reason |
| --- | --- | --- |
| PRQ-09 | partially delivered | FR-01 to FR-07 deliver the reconciliation failure measurement; its other measurements belong to other issues |
| PRQ-02 | contribution delivered | FR-08 and FR-10 correct periods with more than 500 orders and their reading cost (user-absorbed); no other part changed |
| PRQ-04, PRQ-06 | unchanged | FR-02 only compares their totals; their behavior did not change |

## Lessons learned

- No durable lesson identified

## Continuation handoff

- **Branch/candidate:** `feat/dashboard-reconciliation-failures`, over `a7163014`
- **Progress:** T1 to T5 integrated and verified
- **Interrupted/uncommitted paths:** none
- **Unfinished criteria:** none
- **Blockers and stale evidence:** none. CI-01 to CI-04 prove revision 1; CI-05 to CI-08 prove revision 2
- **Latest checkers:** EV-02 to EV-04, EV-06, EV-07, EV-10 and EV-12
- **Next useful action:** none; the user decides the merge

## History

| Date/Time | Event |
| --- | --- |
| 2026-12-25 | Spec set to `in_progress` and preflight executed |
| 2026-12-25 | T1 to T4 implemented, integrated and verified |
| 2026-12-25 | Independent review: one blocker (FND-05), corrected and EV-04 rerun |
| 2026-12-25 | Reviewer confirmed the correction; Evaluation set to `ready` |
| 2026-12-25 | PR 128 opened; CI passed on the implementation candidate; delivery completed |
| 2026-12-25 | Automated PR review: three findings (FND-07 to FND-09). Spec revision 2 reviewed by the Spec Reviewer, corrected and implemented |
| 2026-12-25 | Independent review of revision 2: no blocker, three low findings (FND-10 record and FND-11), all corrected. PR candidate published |
| 2026-12-25 | PR CI passed on revision 2 (CI-05 to CI-08); delivery completed |
