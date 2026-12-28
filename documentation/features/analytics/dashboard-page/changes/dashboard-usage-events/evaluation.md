---
feature: "analytics/dashboard-page/changes/dashboard-usage-events"
spec: ./spec.md
spec_revision: 1
plan: ./plan.md
status: completed
updated_at: 2026-12-27
---

# Evaluation

Evaluation of Spec revision `1` against the current implementation.

Current result: completed. All criteria pass after merging `origin/main` (`7bc28ed2`) in `11c41803`, and no blocking finding remains.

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
| EV-04 | Code | `pnpm check:changed` | Lint, complexity, types (core, validation, server, web), architecture (core, validation, web), related core and web tests passed. Test integrity failed for FND-01 only. Rerun after the pull request review corrections against `origin/main` with the same result | passed |
| EV-05 | Unit and component | `vitest run src/ui/analytics src/ui/shared/widgets/layouts/root-layout/application-providers` (web, `NODE_OPTIONS=--no-experimental-webstorage`) | 92 of 92 tests passed after the pull request review corrections. 8 untouched files with no tests reported as failed suites (FND-02) | passed |
| EV-06 | Browser | `playwright test tests/analytics/pages/dashboard.page.test.ts` | 23 of 23 passed after the pull request review corrections, including no server-function request on period, refresh and coverage details | passed |
| EV-07 | Browser, real SDK | Same file with `BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE=1 --grep "product telemetry"` | 6 of 6 passed after the pull request review corrections, with exact payload keys checked for every captured Dashboard event. PostHog transport is intercepted; no event reaches a real project | passed |
| EV-08 | Source | Search of `apps` and `packages` for the removed hook, schema and type | No reference | passed |
| EV-09 | Coverage | `scripts/check-changed-coverage.mjs web ... --base origin/main` | Changed lines 100% (56/56), branches 94.12% (32/34), after the pull request review corrections. Core changes are types only | passed |
| EV-10 | Build | `pnpm --filter web build` | Built on the merged candidate | passed |
| EV-11 | Plan | `pnpm check:spec-implementation -- <spec> --require-plan` | 36 contracted paths, 36 rows and 6 tasks completed, on the merged candidate | passed |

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
| FND-01 | pre-existing, not blocking | EV-04 | none | open | Test integrity rejects `apps/server/src/shared/database/tests/seed-env.test.ts`, added before this branch and not changed here. The same failure reproduces on a clean copy of `origin/main` (`7bc28ed2`) |
| FND-02 | pre-existing, not blocking | EV-05 | none | open | Eight untouched Analytics test files contain only a placeholder and fail a direct folder run |
| FND-04 | correction, was blocking | Implementation Reviewer | EV-07 | fixed and re-reviewed | Payload checks allowed extra keys and skipped drill-down and source events. Every captured Dashboard event now has its exact keys, context and values checked |
| FND-05 | correction, was blocking | Implementation Reviewer | EV-05, EV-07 | fixed and re-reviewed | No test ran a section retry. Added a page component case and a browser step |
| FND-06 | correction | Implementation Reviewer | EV-07 | fixed and re-reviewed | A sales response for another period, received after the Manager left it, did not count as recovery. The sales query hook now reports the latest response across periods; a browser case covers it |
| FND-07 | correction | Implementation Reviewer | EV-05, EV-06, EV-07 | fixed and re-reviewed | Coverage waits used network idle, failing and disabled transport were not asserted, the page hook test did not assert returned state, and the guide omitted the other-tab gap |
| FND-08 | low, accepted | Implementation Reviewer re-check | none | open | If a slow response for another period arrives after the period on screen failed again, the next render can count that same failure twice. It needs a response slower than the retries, about 7 seconds. Accepted: the failure is still shown after the source recovered |
| FND-03 | integration | `git fetch` | EV-04 to EV-11 | resolved | `origin/main` changed files of this delivery. Merged in `11c41803`: main's markup kept, the drill-down handler and tests re-applied, browser cases moved to main's fixtures. Checks rerun. The independent review was not repeated, since the telemetry rules did not change |
| FND-09 | exclusion, needs product decision | Merge of `origin/main` | none | open | Main added a link on each existing channel name. The Spec excludes individual channel links, so only "Ver canais de venda" records a `sales_channels` drill-down. The Spec allows reusing that pair later |
| FND-10 | review, P2 | [PR review](https://github.com/JohnPetros/balcato/pull/131#discussion_r5068712176) | EV-05 | fixed and re-reviewed | CI ran no test of the recovery time the query hooks report. Two page hook cases use the real query hooks. Each fails when its hook stops reporting the response time |
| FND-11 | review, P3 | [PR review](https://github.com/JohnPetros/balcato/pull/131#discussion_r5068712329) | EV-05 | fixed and re-reviewed | CI sent only the drill-down event through the real adapter. All seven events are now sent through the real adapter with exact payloads |
| FND-12 | review, P3 | [PR review](https://github.com/JohnPetros/balcato/pull/131#discussion_r5068712489) | EV-05 | fixed and re-reviewed | Anchor mocks built made-up addresses instead of using `ROUTES`. The mocks build addresses from `ROUTES` |
| FND-13 | review, P3 | [PR review](https://github.com/JohnPetros/balcato/pull/131#discussion_r5068712620) | EV-05 | fixed and re-reviewed | Shared test fixtures were not named as module constants. Renamed; interaction spies also renamed to end in `Mock` |
| FND-14 | review, P3 | [PR review](https://github.com/JohnPetros/balcato/pull/131#discussion_r5068712784) | EV-06, EV-07 | fixed and re-reviewed | Request counters lacked the `count` suffix. Renamed |

## Lessons learned

- A test for a bounded payload must compare the exact key set of every event. The Spec already said so, so no Rule change is needed.

## Delivery disposition

| Requirement | Disposition | Evidence |
| --- | --- | --- |
| Issue #123: the listed Dashboard interactions are measurable and distinguishable | full, where PostHog collection is enabled | AC-01 to AC-07, AC-09 |
| Issue #123: no other establishment's facts, no added steps, no interruption when recording fails | full | AC-09, AC-10 |
| Analytics PRQ-09 | partial: reconciliation failure measurement is not part of this delivery | AC-01 to AC-07 |
| Analytics PRQ-08 | full for the observed unavailable and outdated states | AC-05, AC-06 |

## Documentation disposition

| Findings | Authority | Disposition | Reason |
| --- | --- | --- | --- |
| FND-04 to FND-07 | Spec, Widget Testing rules | No change | The Spec and rules already required the missing checks and behavior |
| FND-10, FND-11 | Widget Testing rules | No change | Consumer tests that CI runs were already allowed; they were missing |
| FND-12 to FND-14 | Widget Testing and Code Conventions rules | No change | The rules are clear; the tests did not follow them |
| FND-09 | Spec | No change | The delivery follows the Spec exclusion. Counting channel name links is a separate product decision |

## PR CI quality gate

| ID | Workflow | Head SHA | Result | Run |
| --- | --- | --- | --- | --- |
| CI-01 | Core CI: architecture, code, types, tests and coverage, complexity, mutation (4 shards, target and candidate) and score | `aeefa0cbcf11ce1cffae7a7dd82059b12986097e` | passed | [run](https://github.com/JohnPetros/balcato/actions/runs/52181011468) |
| CI-02 | Server CI: architecture, code, types, build, controller and job tests, coverage, complexity | `aeefa0cbcf11ce1cffae7a7dd82059b12986097e` | passed | [run](https://github.com/JohnPetros/balcato/actions/runs/52181011475) |
| CI-03 | Web CI: architecture, code, types, build, widget tests with coverage (1717 passed), route tests (4 shards, 605 passed, no retry), complexity | `aeefa0cbcf11ce1cffae7a7dd82059b12986097e` | passed | [run](https://github.com/JohnPetros/balcato/actions/runs/52181011473) |
| CI-04 | Validation CI: architecture, code, types, complexity | `aeefa0cbcf11ce1cffae7a7dd82059b12986097e` | passed | [run](https://github.com/JohnPetros/balcato/actions/runs/52181011470) |

All 42 checks passed. Email package CI did not apply: `packages/email` is unchanged.

## Continuation handoff

- **Branch/candidate:** `fix/dashboard-usage-events`, pull request 131, includes `origin/main` `7bc28ed2`
- **Progress:** delivery completed; not merged
- **Interrupted/uncommitted paths:** none
- **Unfinished criteria:** none
- **Blockers and stale evidence:** none
- **Latest checkers:** EV-04 to EV-11 and CI-01 to CI-04
- **Next useful action:** review and merge the pull request; decide FND-09 (count channel name links or not)

## History

| Date/Time | Event |
| --- | --- |
| 2026-12-25 | Implementation started; Spec set to `in_progress` |
| 2026-12-25 | T1 to T6 integrated; checks EV-04 to EV-11 recorded |
| 2026-12-25 | Implementation Reviewer found FND-04 to FND-07; corrected and checks rerun |
| 2026-12-25 | Re-review closed FND-04 to FND-07; Evaluation set to `ready` |
| 2026-12-27 | Merged `origin/main`; EV-04 to EV-11 rerun and passed |
| 2026-12-27 | Review cycle 1 of pull request 131: FND-10 to FND-14 reopened the delivery |
| 2026-12-27 | FND-10 to FND-14 corrected, re-reviewed and checks rerun; Evaluation set to `ready` |
| 2026-12-27 | CI passed on `aeefa0cb`; Spec, Plan and Evaluation set to `completed` |
