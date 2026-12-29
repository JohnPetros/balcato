---
feature: "shared/feature-usage-analytics/changes/pdv-sale-and-cancellation"
spec: ./spec.md
spec_revision: 2
plan: ./plan.md
status: completed
updated_at: 2026-12-29
---

# Evaluation

Evaluation of Spec revision `2` against the current implementation.

Current result: every criterion has passing evidence. PR CI passed on the first candidate and on the corrected one. The five comments of the automated review are corrected, answered and resolved.

## Acceptance matrix

| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-01 | EV-03, EV-05, MV-01 | passed |
| AC-02 | EV-03, EV-05 | passed |
| AC-03 | EV-03, EV-04, EV-05 | passed |
| AC-04 | EV-03, EV-04, EV-05, MV-01 | passed |
| AC-05 | EV-03, EV-05, MV-01 | passed |
| AC-06 | EV-03, EV-04, EV-05 | passed |
| AC-07 | EV-03, EV-05 | passed |
| AC-08 | EV-03, EV-04, EV-05, MV-02 | passed |
| AC-09 | EV-03, EV-04, EV-05, MV-02 | passed |
| AC-10 | EV-03, EV-04, EV-05, MV-02 | passed |
| AC-11 | EV-04, EV-05, EV-07 | passed |
| AC-12 | EV-03, EV-04, EV-05, EV-06, MV-01, MV-02 | passed |
| AC-13 | EV-03, EV-05 | passed |
| AC-14 | EV-10 | passed |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| EV-01 | All changed code | `pnpm check:changed` | Lint, complexity, types, architecture, Core tests, Web tests, coverage and changed Playwright files (59) pass. Test integrity fails only on FND-01, which is already on `main` | passed |
| EV-02 | Web coverage | Changed-lines report in EV-01 | Lines 96.49% (165/171), branches 95.45% (105/110) | passed |
| EV-03 | Web hooks | `vitest run` on `new-sale-page`, `cancel-order-dialog` and `application-providers` | 201 passed after the pull request corrections | passed |
| EV-04 | Web provider in CI | `application-providers-analytics.test.tsx`, real adapter with a simulated PostHog | Passed within EV-03; exact properties, including a failed cancellation, no duration after restore, Manager-only cancellation, invalid and private values dropped | passed |
| EV-05 | Browser, analytics on, mocked API | `BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE=1 playwright test` on `new-sale.page.test.ts` and `order.page.test.ts` with `--grep analytics` | 11 passed, and 11 passed again after the pull request corrections | passed |
| EV-06 | Browser, analytics off, mocked API | `new-sale.page.test.ts` and `order.page.test.ts` | 59 passed, including no PostHog request while collection is off; the 27 Order cases passed again after FND-07 | passed |
| EV-07 | Browser, existing analytics | Products, New product and Account with `--grep analytics`; Dashboard with `--grep "product telemetry"` | 10 passed and 6 passed. The Dashboard run predates the hook split, which it does not use | passed |
| EV-08 | Path conformance | `pnpm check:spec-implementation -- <spec> --base origin/main --require-plan` | 33 of 33 paths | passed |
| EV-10 | Documentation | Inspection of `pdv.md` and `native-insights.md` by the Orchestrator and the reviewer | Both describe the implemented behavior; the PRD has the approved explanation | passed |
| EV-11 | Independent review | `implementation-reviewer-agent` on the complete candidate | No blocking finding; seven low or informational ones, recorded as FND-06 to FND-11 | passed |
| EV-12 | Checks after the review corrections | Web types, Biome on the changed folders and `check-complexity.mjs` | Passed | passed |
| EV-13 | Checks after the pull request corrections | Web and Validation types and lint, Validation architecture, `pnpm check:complexity` | Passed | passed |
| EV-14 | Sensitivity of the new tests | Removed the failure status assignment, then `status_class` from the cancellation schema, one at a time, and restored both | Each new test failed for its own defect and passes on the real code | passed |
| EV-15 | Independent review of the pull request corrections | `implementation-reviewer-agent` on the correction diff | No blocking, high or medium finding; the two counters it found were renamed under FND-16 | passed |

## Manual evidence

Both scenarios used the real server and seed accounts on a temporary database (FND-04), the web app
in `stg` mode and local answers for `posthog.invalid` and `sentry.invalid`. No event left the machine.

| ID | Scenario | Criteria | Expected | Observed | Status |
| --- | --- | --- | --- | --- | --- |
| MV-01 | Operator completes a sale by keyboard | AC-01, AC-04, AC-05, AC-12 | One start and one completion without duration, then only a start | Exactly that, with the same ID across the reload; one `POST /orders` (201, one line); order 00070 opened; focus matches the base revision; the only console error is the signed-out session check, also on the base revision | passed |
| MV-02 | Manager cancels that order | AC-08, AC-09, AC-10, AC-12 | Two starts with different IDs, one completion without the reason, no Operator action | Exactly that, with `all_loss`; one `PATCH`; status, loss and reason remain after a reload; focus returns to the button; the Operator has no cancel action and sends no cancellation event | passed |

## Visual evidence

| ID | Type | Surface and state | Viewport | Reference | Implementation | Differences | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EV-09 | visual | Cart, confirmation and cancellation dialog | 1440 × 900 and 390 × 844 | Base revision `0a0840b4` | `mv-new-*.png` beside `mv-base-*.png` in `apps/web/.playwright-cli/screenshots/` | No visible difference: no channel differs by more than 16 of 255 in any of the six pairs | passed |

## Rule and documentation compliance

| Authority | Reference | Result | Notes |
| --- | --- | --- | --- |
| Provision layer and Widget testing Rules | Test ownership | compliant | The adapter and `use-cancel-order-action.ts` have no direct tests |
| PDV PRD | `documentation/prds/pdv.md` | updated | Usage measurement |
| Analytics guide | `native-insights.md` | updated | Event details, 60-second metric and known gaps |

## Delivery disposition

Each PRD requirement below is delivered partially: this change only observes the behavior.

| Requirement | Criteria | Disposition |
| --- | --- | --- |
| PDV PRQ-05, PRQ-06, PRQ-07, PRQ-08 and PRQ-14 | AC-01 to AC-07, AC-13 | Partial: sale start, continuation, results, channel and Combo use are measured |
| PDV PRQ-11 | AC-10 | Partial: events carry the current role and establishment |
| PDV PRQ-12 | AC-12, AC-14 | Partial: interaction is unchanged and the 60-second metric is explained |
| PDV PRQ-15 | AC-08, AC-09, AC-10 | Partial: cancellation attempts and stock outcomes are measured |

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| FND-01 | Existing failure on `main` | EV-01 | None | accepted_non_blocking | `seed-env.test.ts` is not allowed by the test-integrity policy. This delivery does not touch it |
| FND-02 | Complexity | First EV-01 run | EV-01 | resolved | Split the sale and cancellation hooks; suites rerun |
| FND-03 | Existing test race | EV-07 | EV-07 | resolved | The Products retry case failed once under parallel load because completions of an earlier step could still arrive. It now compares only the completions of the retried workflow; six repeats passed |
| FND-04 | Environment | MV-01 | MV-01, MV-02 | resolved | The local shop's trial had expired. A temporary database was migrated, seeded, used and dropped; the shared one was not changed |
| FND-05 | Environment | First EV-06 run | EV-06 | resolved | A server from outside this session answered on port 4444 and rejected the test origin, adding console errors to the Order case. It passes with the port free |
| FND-06 | Evaluation gap | Review | Acceptance matrix | resolved | AC-14 was missing and is now recorded with EV-10 |
| FND-07 | UI layer Rule | Review | EV-03, EV-05, EV-06 | resolved | The dialog hook now destructures its telemetry hook. MV-02 ran before this mechanical change; the rerun browser cases cover the same flow |
| FND-08 | Test quality | Review | EV-04 | resolved | The provider test now waits for a new marker event at every step |
| FND-09 | Test gap | Review | EV-03 | resolved | Added a switch to an establishment with its own saved sale. StrictMode replay and unmount during a request were checked by reading only |
| FND-10 | Accepted limit, existing behavior | Review | None | accepted_non_blocking | If one account changes establishment or role during a request, the result carries the new context. A demotion to Operator still drops the cancellation |
| FND-11 | Informational | Review | None | accepted_non_blocking | A successful response with an empty body is recorded as an unknown failure, as the page also shows an error. `observeSafely` is repeated in both hooks |
| FND-12 | Test gap | [Pull request review](https://github.com/JohnPetros/balcato/pull/135#discussion_r5086826399) | EV-03 | resolved | CI replaced the cancel action with a mock, so AC-09 relied on the browser case that CI skips. A dialog hook test now uses the real action with a 503 response |
| FND-13 | Test gap | [Pull request review](https://github.com/JohnPetros/balcato/pull/135#discussion_r5086826684) | EV-04 | resolved | The provider test now sends a failed cancellation and checks its exact properties |
| FND-14 | Validation package Rule | [Pull request review](https://github.com/JohnPetros/balcato/pull/135#discussion_r5086827260) | EV-03, EV-05 | resolved | Both schemas now reuse the shared status class and failure code schemas. `insufficient_stock` stays excluded, so the accepted values are the same |
| FND-15 | Code conventions Rule | [Pull request review](https://github.com/JohnPetros/balcato/pull/135#discussion_r5086827704) | EV-03 | resolved | Module-level test constants are uppercase |
| FND-16 | Code conventions Rule | [Pull request review](https://github.com/JohnPetros/balcato/pull/135#discussion_r5086828258) | EV-05 | resolved | The counter is now `cancelAttemptsCount`; two similar counters in `new-sale.page.test.ts` are now `requestsCount` |

## Lessons learned

- FND-12 to FND-16: no authority change. The testing, validation and naming Rules already state each expectation; the code did not follow them.

## PR CI quality gate

| ID | Workflow | Head SHA | Result | Run |
| --- | --- | --- | --- | --- |
| CI-01 | Core CI | `15b3e8b5` | passed, including coverage and mutation score | [Run](https://github.com/JohnPetros/balcato/actions/runs/52537803847) |
| CI-02 | Validation CI | `15b3e8b5` | passed | [Run](https://github.com/JohnPetros/balcato/actions/runs/52537803803) |
| CI-03 | Web CI | `15b3e8b5` | passed, including coverage | [Run](https://github.com/JohnPetros/balcato/actions/runs/52537803760) |
| CI-04 | Server CI | `15b3e8b5` | passed, including coverage | [Run](https://github.com/JohnPetros/balcato/actions/runs/52537803744) |
| CI-05 | Core CI | `be089723` | passed, including coverage and mutation score | [Run](https://github.com/JohnPetros/balcato/actions/runs/52593657857) |
| CI-06 | Validation CI | `be089723` | passed | [Run](https://github.com/JohnPetros/balcato/actions/runs/52593658091) |
| CI-07 | Web CI | `be089723` | passed, including coverage | [Run](https://github.com/JohnPetros/balcato/actions/runs/52593657809) |
| CI-08 | Server CI | `be089723` | passed, including coverage | [Run](https://github.com/JohnPetros/balcato/actions/runs/52593657967) |

## Continuation handoff

- **Branch/candidate:** `feat/pdv-sale-cancellation-analytics`, [pull request 135](https://github.com/JohnPetros/balcato/pull/135)
- **Progress:** delivery closed; the corrected candidate passed PR CI
- **Interrupted/uncommitted paths:** none
- **Unfinished criteria:** none
- **Blockers and stale evidence:** none
- **Latest checkers:** EV-01 to EV-15, MV-01, MV-02 and CI-01 to CI-08 passed
- **Next useful action:** review and merge of the pull request

## History

| Date/Time | Event |
| --- | --- |
| 2026-12-28 | Implementation integrated, checks and manual scenarios executed |
| 2026-12-28 | Independent review completed, findings corrected and affected checks rerun |
| 2026-12-29 | Review cycle 1: the automated pull request review left five comments, recorded as FND-12 to FND-16 and corrected |
| 2026-12-29 | The corrected candidate passed PR CI, the five review threads were resolved and the delivery was closed |
