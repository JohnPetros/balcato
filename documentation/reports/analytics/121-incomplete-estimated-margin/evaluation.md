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
| `EV-004` | Web widgets | `estimated-margin`, `metric-comparison`, `product-performance` and `cost-coverage-dialog` tests | 13 tests passed. The command exits with an error because `use-cost-coverage-dialog.test.ts` is empty (`FND-02`). | `passed` |
| `EV-005` | Web browser, mocked transport | `pnpm --filter web exec playwright test tests/analytics/pages/dashboard.page.test.ts` | 8 tests passed. | `passed` |
| `EV-006` | Real screen | Manager signed in through the Playwright CLI, with the real server and a temporary database where 13 of 39 lines of one product had no cost | The 7-day card showed R$ 273,54, -46,7%, 92,6% and 77% coverage. The partially covered product showed 96% margin and 57% coverage. Both match a direct SQL calculation. The 30-day card showed "Variação indisponível". | `passed` |
| `EV-007` | Real screen, layout and keyboard | 1481, 390 and 320 px; "Detalhes da cobertura" opened with Enter | No horizontal overflow, and the dialog opened. The only console error was the expected 401 before sign-in. | `passed` |
| `EV-008` | Static | `check:types`, `check:lint`, `check:complexity`, web `check:architecture` | All exited with 0. | `passed` |
| `EV-009` | Core mutation | Mutation test of `get-sales-analytics-use-case.ts` | Score 80.95%, above the required 70%. | `passed` |
| `EV-010` | Repository | `pnpm check:test-integrity` | Failed only for `apps/server/src/shared/database/tests/seed-env.test.ts`, which this branch does not change. | `failed` |

Screenshots are local and ignored by Git, under `apps/web/.playwright-cli/screenshots/`
with the prefix `issue-121-`.

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| `FND-01` | Pre-existing check failure | `EV-010` | None | `accepted_non_blocking` | The evaluation of issue #120 records the same failure. |
| `FND-02` | Pre-existing empty test files | `EV-004` | None | `accepted_non_blocking` | Several Analytics widget test files contain only `export {}`, so Vitest reports "No test suite found" for them. |
| `FND-03` | Layout defect | `EV-007` | `EV-004`, `EV-005`, `EV-007` | `resolved` | At 320 px the coverage button wrapped with an indent and its focus outline covered the line above. The layout was corrected, then the tests and screenshots were repeated. |
| `FND-04` | Design review | Doop frames | None | `accepted_non_blocking` | No P0 or P1 remains. Open P2: the coverage link is smaller than the 44 px touch target, the mobile frames do not draw "Variação indisponível", and the 320 px frame is tight. |
| `FND-05` | Evidence limit | `EV-006` | `AC-04` | `accepted_non_blocking` | A period with sales but no covered cost was checked only by automated tests, not on the real screen. |
