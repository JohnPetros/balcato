---
issue: https://github.com/JohnPetros/balcato/issues/120
report: ./bug-report.md
status: ready
updated_at: 2026-12-25
branch: fix/limited-production-ranking
---

# Evaluation

Evaluation of the limited-production ranking correction for issue #120.

Current result: limited-production products are ordered from lowest to highest
remaining capacity before the list is limited to five. Focused tests and Core
checks pass after merging `origin/main` at `e60c5bbb`. The correction was not
exercised in the browser or against a database.

## Acceptance matrix

| Criterion | Evidence | Status |
| --- | --- | --- |
| `AC-01` Limited-production products are ranked by lowest capacity before the five-item limit. | `EV-001`, `EV-002`, `EV-003` | `passed` |
| `AC-02` Zero-stock and below-ideal products stay first, and equal capacity falls back to product ID. | `EV-002` | `passed` |
| `AC-03` The limited-production classification and displayed capacity are preserved. | `EV-002` | `passed` |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| `EV-001` | Core, before the correction | New ranking tests against the original calculation | The capacity-order and tie tests failed, reproducing the defect. | `passed` |
| `EV-002` | Core unit | `pnpm --filter core exec vitest run src/mrp/use-cases/tests/list-stock-attention-use-case.test.ts src/analytics/use-cases/tests/get-stock-attention-use-case.test.ts` | 2 files and 10 tests passed. | `passed` |
| `EV-003` | Core use cases with in-memory facts | Six products with capacities 15, 12, 10, 8, 5 and 2 passed through both real use cases | The product with capacity 2 is listed first. Before the correction it was omitted. | `passed` |
| `EV-004` | Core static | `biome check` on both changed files; `check:types`, `check:architecture`, `check:complexity` | All passed. | `passed` |
| `EV-005` | Core mutation | `pnpm --filter core test:mutation --files src/mrp/use-cases/list-stock-attention-use-case.ts` | Score 82.72%, above the required 70%. | `passed` |
| `EV-006` | Server controller | `pnpm --filter server exec vitest run src/analytics/rest/controllers/tests/get-stock-attention.controller.test.ts` | 1 file and 2 tests passed. This confirms the response mapping, not ranking from persisted data. | `passed` |
| `EV-007` | Repository | `pnpm check:test-integrity` | Failed only for `apps/server/src/shared/database/tests/seed-env.test.ts`, which this branch does not change. | `failed` |
| `EV-008` | Core review correction | Tie test against a severity calculated from the raw negative capacity, then restored | The strengthened test fails with that fault. With the delivered code, all 10 focused tests, the static checks and the 82.72% mutation score still hold. | `passed` |

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| `FND-01` | Pre-existing check failure | `EV-007` | None | `accepted_non_blocking` | The same error was recorded on `main` in pull request #118. |
| `FND-02` | Evidence limit | Browser and database not exercised | None | `accepted_non_blocking` | The correction changes only a pure Core calculation; the query, REST contract and screen are unchanged. |
| `FND-03` | Review: weak test | https://github.com/JohnPetros/balcato/pull/124#discussion_r5056622036 | `EV-002` | `resolved` | The tie test now gives the negative capacity to the product that must come first, so it fails if negative capacity is no longer treated as zero (`EV-008`). |
| `FND-04` | Review: Rule violation | https://github.com/JohnPetros/balcato/pull/124#discussion_r5056622178 | `EV-002` | `resolved` | `StockAttentionSourceFactFaker` replaces the builder that was private to the test file. |

## Lessons learned

- Structure builders belong in the module's `fakers` directory. `documentation/rules/use-case-testing-rules.md` already states this, so no documentation change is needed.
- A tie-break test must give the value that could sort differently to the item expected first. This is specific to this test; no documentation change is needed.
