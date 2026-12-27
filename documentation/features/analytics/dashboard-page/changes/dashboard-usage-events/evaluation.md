---
feature: "analytics/dashboard-page/changes/dashboard-usage-events"
spec: ./spec.md
spec_revision: 1
plan: ./plan.md
status: ready
updated_at: 2026-12-25
---

# Evaluation

Evaluation of Spec revision `1` against the current implementation.

Current result: ready on the branch base `7d275c20`. All criteria pass and no blocking finding remains. The branch must take `origin/main` before publication (FND-03).

## Acceptance matrix

| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-01 | EV-05, EV-07 | passed |
| AC-02 | EV-05, EV-07 | passed |
| AC-03 | EV-05, EV-07 | passed |
| AC-04 | EV-05, EV-07 | passed |
| AC-05 | EV-05, EV-07 | passed |
| AC-06 | EV-05, EV-07 | passed |
| AC-07 | EV-05, EV-07 | passed |
| AC-08 | EV-05 | passed |
| AC-09 | EV-05, EV-07 | passed |
| AC-10 | EV-05, EV-06, EV-07 | passed |
| AC-11 | EV-04, EV-06, EV-08 | passed |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| EV-01 | Environment | Preflight: variables, secrets, services, seeds | None needed. Dependencies installed with `pnpm install --frozen-lockfile`; lockfile unchanged | passed |
| EV-02 | Environment | `pnpm --filter web check:playwright` | 1 health test passed with Playwright 1.62.1 | passed |
| EV-03 | Plan | `pnpm check:spec-implementation -- <spec> --plan-only` | 35 contracted paths, 6 tasks (36 after the Path map correction) | passed |
| EV-04 | Code | `pnpm check:changed` | Lint, complexity, types (core, validation, server, web), architecture (core, validation, web), related core and web tests passed. Test integrity failed for FND-01 only. Rerun after the review corrections with the same result | passed |
| EV-05 | Unit and component | `vitest run src/ui/analytics src/ui/shared/widgets/layouts/root-layout/application-providers` (web, `NODE_OPTIONS=--no-experimental-webstorage`) | 43 of 43 tests passed after the review corrections. 8 untouched files with no tests reported as failed suites (FND-02) | passed |
| EV-06 | Browser | `playwright test tests/analytics/pages/dashboard.page.test.ts` | 9 of 9 passed, including no server-function request on period, refresh and coverage details | passed |
| EV-07 | Browser, real SDK | Same file with `BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE=1 --grep "product telemetry"` | 6 of 6 passed after the review corrections, with exact payload keys checked for every captured Dashboard event. PostHog transport is intercepted; no event reaches a real project | passed |
| EV-08 | Source | Search of `apps` and `packages` for the removed hook, schema and type | No reference | passed |
| EV-09 | Coverage | `scripts/check-changed-coverage.mjs web ... --base 7d275c20 --working-tree` | Changed lines 94.64% (53/56), branches 94.12% (32/34), after the review corrections. Core changes are types only | passed |
| EV-10 | Build | `pnpm --filter web build` | Built | passed |
| EV-11 | Plan | `pnpm check:spec-implementation -- <spec> --require-plan` | 36 contracted paths, 36 rows and 6 tasks completed | passed |

## Manual evidence

| ID | Scenario | Criteria | Expected | Observed | Status |
| --- | --- | --- | --- | --- | --- |
| — | None contracted | — | — | — | not_applicable |

## Visual evidence

Visual evidence uses `EV-*` identifiers with `Type = visual`.

| ID | Type | Surface and state | Viewport | Reference | Implementation | Differences | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| — | visual | No rendered state changes | — | — | — | — | not_applicable |

## Rule and documentation compliance

| Authority | Reference | Result | Notes |
| --- | --- | --- | --- |
| Rules | Code Conventions, Core, Validation, Provision, UI, Widget Testing | passed | Automated checks in EV-04; Implementation Reviewer found no violation |
| Architecture | `documentation/architecture.md` | passed | Approved PostHog scope wording |
| Mutation testing | Tooling | not_applicable | No Core use case changed |
| REST client examples | Tooling | not_applicable | No HTTP route changed |

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| FND-01 | pre-existing, not blocking | EV-04 | none | open | Test integrity rejects `apps/server/src/shared/database/tests/seed-env.test.ts`, added before this branch and not changed here |
| FND-02 | pre-existing, not blocking | EV-05 | none | open | Eight untouched Analytics test files contain only a placeholder and fail a direct folder run |
| FND-04 | correction, was blocking | Implementation Reviewer | EV-07 | fixed and re-reviewed | Payload checks allowed extra keys and skipped drill-down and source events. Every captured Dashboard event now has its exact keys, context and values checked |
| FND-05 | correction, was blocking | Implementation Reviewer | EV-05, EV-07 | fixed and re-reviewed | No test ran a section retry. Added a page component case and a browser step |
| FND-06 | correction | Implementation Reviewer | EV-07 | fixed and re-reviewed | A sales response for another period, received after the Manager left it, did not count as recovery. The sales query hook now reports the latest response across periods; a browser case covers it |
| FND-07 | correction | Implementation Reviewer | EV-05, EV-06, EV-07 | fixed and re-reviewed | Coverage waits used network idle, failing and disabled transport were not asserted, the page hook test did not assert returned state, and the guide omitted the other-tab gap |
| FND-08 | low, accepted | Implementation Reviewer re-check | none | open | If a slow response for another period arrives after the period on screen failed again, the next render can count that same failure twice. It needs a response slower than the retries, about 7 seconds. Accepted: the failure is still shown after the source recovered |
| FND-03 | integration, needs user decision | `git fetch` | EV-04 to EV-11 for the overlapping files, once merged | open | `origin/main` (`a7163014`) changed six files of this delivery after the branch base. Merging needs a commit, which was not requested |

## Lessons learned

- A test for a bounded payload must compare the exact key set of every event. The Spec already said so, so no Rule change is needed.

## PR CI quality gate

| ID | Workflow | Head SHA | Result | Run |
| --- | --- | --- | --- | --- |

## Continuation handoff

- **Branch/candidate:** `claude/balcato-issue-123-spec-a2e7b2`, uncommitted, based on `7d275c20`
- **Progress:** T1 to T6 completed, verified and reviewed
- **Interrupted/uncommitted paths:** all Path map paths and the Spec folder
- **Unfinished criteria:** none
- **Blockers and stale evidence:** none
- **Latest checkers:** EV-04 to EV-11
- **Next useful action:** decide FND-03 (commit and merge `origin/main`, rerun checks on the overlapping files), then `conclude-spec`

## History

| Date/Time | Event |
| --- | --- |
| 2026-12-25 | Implementation started; Spec set to `in_progress` |
| 2026-12-25 | T1 to T6 integrated; checks EV-04 to EV-11 recorded |
| 2026-12-25 | Implementation Reviewer found FND-04 to FND-07; corrected and checks rerun |
| 2026-12-25 | Re-review closed FND-04 to FND-07; Evaluation set to `ready` |
