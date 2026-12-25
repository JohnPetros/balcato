---
issue: https://github.com/JohnPetros/balcato/issues/121
report: ./bug-report.md
status: ready
updated_at: 2026-12-25
branch: fix/incomplete-estimated-margin
---

# Evaluation

Evaluation of the estimated-margin correction for issue #121.

Current result: the margin card shows the amount, percentage, variation and cost coverage
together. A partially covered product shows its real coverage and a margin estimated only
from its covered sales. The result was checked on the real authenticated Dashboard against
a temporary database.

## Acceptance matrix

| Criterion | Evidence | Status |
| --- | --- | --- |
| `AC-01` The margin card shows amount, percentage, variation and coverage together. | `EV-002`, `EV-003`, `EV-004`, `EV-005`, `EV-006` | `passed` |
| `AC-02` A partially covered product shows its real coverage and a margin from covered sales only. | `EV-001`, `EV-002`, `EV-004`, `EV-006` | `passed` |
| `AC-03` A missing cost is never treated as zero, and an explicit zero cost stays covered. | `EV-002` | `passed` |
| `AC-04` Margin is unavailable only without covered sales, and an unavailable margin is not compared as zero. | `EV-002`, `EV-004`, `EV-006` | `passed` |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| `EV-001` | Core, before the correction | New margin tests against the original calculation | A product with 80% covered sales received 0% coverage and no margin, reproducing the defect. | `passed` |
| `EV-002` | Core unit | Analytics tests of the `core` package | 13 tests passed. | `passed` |
| `EV-003` | Server controller | `get-sales-analytics.controller.test.ts` | 17 tests passed, including the margin comparison in the response. | `passed` |
| `EV-004` | Web widgets | `estimated-margin`, `metric-comparison`, `product-performance` and `cost-coverage-dialog` tests | 18 tests passed after the review corrections. | `passed` |
| `EV-005` | Web browser, mocked transport | `pnpm --filter web exec playwright test tests/analytics/pages/dashboard.page.test.ts` | 8 tests passed. | `passed` |
| `EV-006` | Real screen | Manager signed in through the Playwright CLI, with the real server and a temporary database where 13 of 39 lines of one product had no cost | The 7-day card showed R$ 273,54, -46,7%, 92,6% and 77% coverage. The partially covered product showed 96% margin and 57% coverage. Both match a direct SQL calculation. The 30-day card showed "Variação indisponível". | `passed` |
| `EV-007` | Real screen, layout and keyboard | 1481, 390 and 320 px; "Detalhes da cobertura" opened with Enter | No horizontal overflow, and the dialog opened. The only console error was the expected 401 before sign-in. | `passed` |
| `EV-008` | Static | `check:types`, `check:lint`, `check:complexity`, web `check:architecture` | All exited with 0. | `passed` |
| `EV-009` | Core mutation | Mutation test of `get-sales-analytics-use-case.ts` | Score 80.95%, above the required 70%. | `passed` |
| `EV-010` | Repository | `pnpm check:test-integrity` | Failed only for `apps/server/src/shared/database/tests/seed-env.test.ts`, which this branch does not change. | `failed` |
| `EV-011` | Real screen, after the review | Same setup as `EV-006`, at 1481, 390 and 320 px | The values did not change. The coverage button has a 44 px tap area, a visible keyboard focus ring and no overlap, and Enter opens the dialog. | `passed` |
| `EV-012` | Pull request CI | Head `df0ad474`, with the review corrections | All 42 checks passed. | `passed` |

Screenshots are local and ignored by Git, under `apps/web/.playwright-cli/screenshots/`
with the prefix `issue-121-`.

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| `FND-01` | Pre-existing check failure | `EV-010` | None | `accepted_non_blocking` | The evaluation of issue #120 records the same failure. |
| `FND-02` | Pre-existing empty test files | `EV-004` | None | `accepted_non_blocking` | Several Analytics widget test files contain only `export {}`, so Vitest reports "No test suite found" for them. |
| `FND-03` | Layout defect | `EV-007` | `EV-004`, `EV-005`, `EV-007` | `resolved` | At 320 px the coverage button wrapped with an indent and its focus outline covered the line above. The layout was corrected, then the tests and screenshots were repeated. |
| `FND-04` | Design review | Doop frames | None | `accepted_non_blocking` | No P0 or P1 remains. Open P2: the mobile frames do not draw "Variação indisponível", and the 320 px frame is tight. |
| `FND-05` | Evidence limit | `EV-006` | `AC-04` | `accepted_non_blocking` | A period with sales but no covered cost was checked only by automated tests, not on the real screen. |
| `FND-06` | Review: defect | https://github.com/JohnPetros/balcato/pull/125#discussion_r5056903540 | `EV-004` | `resolved` | A partial coverage of 99.5% or more was displayed as 100%. One shared formatter now keeps partial coverage between 1% and 99% in the ranking, the card and the dialog. |
| `FND-07` | Review: disputed | https://github.com/JohnPetros/balcato/pull/125#discussion_r5056903660 | `AC-02` | `accepted_non_blocking` | The request to show 100% coverage for a fully costed product with no revenue conflicts with `PRQ-03`: "Zero eligible net sales produces no margin amount or percentage and zero cost coverage". The maintainer confirmed on 2026-12-25 that it stays at 0%, so the PRD and the code do not change. |
| `FND-08` | Review: Rule violation | https://github.com/JohnPetros/balcato/pull/125#discussion_r5056903886 | `EV-004` | `resolved` | The `MetricComparison` test mocks its hook, and the values are covered by a hook test. |
| `FND-09` | Review: Rule violation | https://github.com/JohnPetros/balcato/pull/125#discussion_r5056904007 | `EV-004` | `resolved` | The new tests assert the text content instead of `toBeTruthy()`. |
| `FND-10` | Review: Rule violation | https://github.com/JohnPetros/balcato/pull/125#discussion_r5056904187 | `EV-004` | `resolved` | Both widgets use the shared `useFormatFixedPercentage`. |
| `FND-11` | Review: Rule violation | https://github.com/JohnPetros/balcato/pull/125#discussion_r5056904355 | `EV-011` | `resolved` | The coverage details control uses the shared `Button`, with a 44 px tap area. |
| `FND-12` | Review: Rule violation | https://github.com/JohnPetros/balcato/pull/125#discussion_r5056904478 | `EV-004` | `resolved` | The test helpers are declared with `function`. |
| `FND-13` | Review: Rule violation | https://github.com/JohnPetros/balcato/pull/125#discussion_r5056904603 | `EV-005` | `resolved` | The fixture constant is named `PRODUCTS_JSON`. |

## Lessons learned

- Rounding a percentage for display can hide a partial state. The shared coverage formatter now protects this, so no documentation change is needed.
- The testing, formatting and naming findings repeat existing Rules. No documentation change is needed.
