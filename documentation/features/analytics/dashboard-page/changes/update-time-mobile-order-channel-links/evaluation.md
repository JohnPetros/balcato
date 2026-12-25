---
feature: "analytics/dashboard-page/changes/update-time-mobile-order-channel-links"
spec: ./spec.md
spec_revision: 1
plan: ./plan.md
status: completed
updated_at: 2026-12-25
---

# Evaluation

Evaluation of Spec revision `1` against the current implementation.

Current result: completed. All twelve criteria have current evidence, both independent reviews and
the PR review findings are resolved, and PR CI passed on the implementation candidate (CI-02).

## Acceptance matrix

| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-01 | EV-02, EV-25, MV-01 | passed |
| AC-02 | EV-02 | passed |
| AC-03 | EV-02, EV-25, EV-26, MV-02 | passed |
| AC-04 | EV-02, EV-25, EV-26, MV-02 | passed |
| AC-05 | EV-02, EV-25 | passed |
| AC-06 | EV-25 | passed |
| AC-07 | EV-25, MV-02 | passed |
| AC-08 | EV-25 | passed |
| AC-09 | EV-25, MV-02 | passed |
| AC-10 | EV-02, EV-25, MV-03 | passed |
| AC-11 | EV-02, EV-29, MV-03 | passed |
| AC-12 | EV-25, MV-02, MV-03 | passed |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| EV-01 | Tooling | `pnpm --filter web check:playwright` | 1 health test passed (Playwright CLI 1.62.1) | passed |
| EV-02 | Web unit and component | `pnpm --filter web exec vitest run` on `dashboard-update-status`, `tests` and `channel-performance` under `dashboard-page` | 6 files, 20 of 20 tests passed | passed |
| EV-03 | Types | `pnpm --filter web check:types` | No errors | passed |
| EV-04 | Lint | `pnpm --filter web exec biome check` on the changed and new files under `dashboard-page` | 8 files, no fixes | passed |
| EV-05 | Architecture | `pnpm --filter web check:architecture` | No violations, 1394 modules | passed |
| EV-06 | Complexity | `pnpm --filter web check:complexity` | Passed with 2 non-blocking warnings (FND-02) | passed |
| EV-07 | Test integrity | `pnpm check:test-integrity`, run by the T1 Builder | Only the known `seed-env.test.ts` error | passed |
| EV-08 | Web route, mocked transport | `PLAYWRIGHT_PORT=4011 pnpm --filter web exec playwright test tests/analytics/pages/dashboard.page.test.ts` | 19 of 19 passed. Port 4001 was held by a process this delivery did not start. Superseded by EV-25 after FND-06 | stale |
| EV-09 | Web route, mocked transport | Same command for `tests/shared/layouts/route-transition-feedback.layout.test.ts`, the other user of the fixture | 11 of 11 passed | passed |
| EV-10 | Types, unit, lint after the `main` sync | `check:types`; `vitest run` on `dashboard-page`; `biome check` on `dashboard-page` and the two route test files | Types clean; 40 of 40 tests; 46 files without fixes. The 9 files without a suite are FND-01 | passed |
| EV-11 | Test integrity after the `main` sync | `pnpm check:test-integrity` | Only the known `seed-env.test.ts` error | passed |
| EV-12 | Architecture and complexity after the `main` sync | `check:architecture`; `check:complexity` | No violations, 1403 modules; passed with the 2 warnings of FND-02 | passed |
| EV-13 | Coverage of changed lines | `vitest run --coverage` limited to the changed source files | Lines 18 of 18, branches 17 of 18. The page `index.tsx` change has no executable lines | passed |
| EV-14 | Path map | `check-spec-implementation.mjs <spec> --require-plan` | 10 of 10 paths, 3 of 3 tasks completed | passed |
| EV-22 | Implementation review | `implementation-reviewer-agent`, whole candidate, then the FND-06 correction only | No blocking, high or medium finding. Low findings: FND-06 and FND-08. Re-review: FND-06 resolved, one record item (in FND-08) | passed |
| EV-23 | Visual review | `visual-reviewer-agent`, the eight frames against the captures | No blocking, high or medium finding. Low findings: FND-07 and FND-08. 7 frames compared directly, `States / Desktop` partly | passed |
| EV-24 | Web route, mocked transport | New test `keeps the header height when an older update loads from 640 px up`, before the correction | Header 92 px at 640 px with a dated update, 68 px while loading (FND-06) | failed |
| EV-25 | Web route, mocked transport | `PLAYWRIGHT_PORT=4011 pnpm --filter web exec playwright test tests/analytics/pages/dashboard.page.test.ts`, after the correction | 20 of 20 passed | passed |
| EV-26 | Running app, real server | Header height at 41 widths from 320 to 1481 px while loading, updated today and dated. The browser rewrote `updatedAt` for the dated state | Before: dated header 92 px against 68 px from 640 to 676 px. After: equal in all three states at every width, and the line never wraps | passed |
| EV-27 | Checks after the correction | `check:types`; `vitest run` on `dashboard-page`; `biome check`; `check:test-integrity`; `check-spec-implementation.mjs --require-plan` | Types clean; 40 of 40 tests (FND-01 unchanged); 46 files without fixes; only the known `seed-env.test.ts` error; path check passed | passed |
| EV-29 | Correction before publication (FND-05) | New component test, before and after; `check:types`; `biome check`; `check:complexity` | Failed before with `1 pedidos`; 5 of 5 after, both forms covered. Types and lint clean. Complexity passed with 3 warnings (FND-02) | passed |
| EV-31 | Correction after PR review (FND-09 to FND-11), on top of `1b9f34fb` | Dashboard page unit folder; `playwright test` on the dashboard and route transition files; `check:types`; `biome check`; `check:complexity`; `check:test-integrity`; `check-spec-implementation --require-plan` | 41 of 41 unit tests (the 9 placeholder files of FND-01 still hold no suite); 31 of 31 route tests; types and lint clean; complexity unchanged; test integrity fails only on the server file not changed here; path check passed | passed |

## Manual evidence

| ID | Scenario | Criteria | Expected | Observed | Status |
| --- | --- | --- | --- | --- | --- |
| MV-01 | Update time in another timezone, real server, 1481 x 1232 | AC-01 | São Paulo time, never Tokyo | Device `Asia/Tokyo`, establishment `America/Sao_Paulo`. Header `Atualizado hoje às 17:59` for `updatedAt` 20:59Z, before and after `Atualizar` with `Enter`. Tokyo time would be 05:59. No console errors or failed requests. Both responses fell in the same minute | passed |
| MV-02 | Card order and header states, 390, 320 and 1481 px | AC-03, AC-04, AC-07, AC-09, AC-12 | Stock above the chart below 1024 px; header states keep the height | Stock above the chart at 390 and 320, below at 1481. No horizontal scroll. Header height 68 px at 1481 and 176 px at 390 when loading, never updated and updated. The only console error is the intercepted request (`ERR_FAILED`). The local data had no cancellations, so their position rests on EV-25 | passed |
| MV-03 | Channel links with a real existing and a real deleted channel | AC-10, AC-11, AC-12 | Link opens `/sales-channels` without parameters; deleted channel is text | `Enter` at 1481 and click at 390 end at `/sales-channels`, which lists the existing channels and not the deleted one. `Tab` goes Balcão, Delivery próprio, iFood, long name, skipping the deleted channel. 2 px solid outline. At 320 the 120-character name wraps, the amount stays inside the card and there is no horizontal scroll. No console errors or failed requests. Cleanup: orders #54 and #55 canceled with stock returned, both test channels deleted | passed |

## Visual evidence

Visual evidence uses `EV-*` identifiers with `Type = visual`.

| ID | Type | Surface and state | Viewport | Reference | Implementation | Differences | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EV-15 | visual | Header loading | 1481 x 1232 | `Analytics / Dashboard / Header / loading / Desktop` | `apps/web/.playwright-cli/screenshots/issue122-mv02-loading-1481.png` | Page keeps the text `Atualizar` (allowed) | passed_with_authorized_difference |
| EV-16 | visual | Header loading | 390 x 844 | `Analytics / Dashboard / Header / loading / Mobile` | `apps/web/.playwright-cli/screenshots/issue122-mv02-loading-390.png` | Header controls as the page has them (allowed) | passed_with_authorized_difference |
| EV-17 | visual | Header never updated | 1481 x 1232 | `Analytics / Dashboard / Header / never updated / Desktop` | `apps/web/.playwright-cli/screenshots/issue122-mv02-never-1481.png` | Header controls (allowed) | passed_with_authorized_difference |
| EV-18 | visual | Header never updated | 390 x 844 | `Analytics / Dashboard / Header / never updated / Mobile` | `apps/web/.playwright-cli/screenshots/issue122-mv02-never-390.png` | Header controls (allowed) | passed_with_authorized_difference |
| EV-19 | visual | Loaded Dashboard | 1481 x 1232 | `Analytics / Dashboard / Desktop` | `apps/web/.playwright-cli/screenshots/issue122-mv01-desktop.png` | Cards stacked instead of two columns (allowed). Channel rows are larger than the frame (FND-07) | passed_with_authorized_difference |
| EV-20 | visual | Loaded Dashboard | 390 x 844 | `Analytics / Dashboard / Mobile` | `apps/web/.playwright-cli/screenshots/issue122-mv02-full-390.png` | Order matches. Other page parts differ (allowed); no cancellations in the data. Channel rows are larger than the frame (FND-07) | passed_with_authorized_difference |
| EV-21 | visual | Loaded Dashboard | 320 x 720 | `Analytics / Dashboard / 320 px / Mobile` | `apps/web/.playwright-cli/screenshots/issue122-mv02-full-320.png` | Order matches. `Delivery próprio` wraps onto two lines beside its amount; the frame shows one line with shorter amounts, without cents. The Spec keeps the cents; the text size is FND-07 | passed_with_authorized_difference |
| EV-28 | visual | Header with a dated update | 640 x 900 | Spec, Design Contract, responsive behavior (no frame) | `apps/web/.playwright-cli/screenshots/issue122-rev-dated-640-after.png` | Title and controls stacked; the line is on one row | passed |
| EV-30 | visual | Sales failure with stock visible | 1481 x 1232 | `Analytics / Dashboard / States / Desktop` | `apps/web/.playwright-cli/screenshots/issue122-mv02-never-page-1481.png` | A failure of sales leaves stock visible. The card styling and copy differ; this delivery does not change those cards (allowed). The other states of the catalog were not captured | passed_with_authorized_difference |

The `updatedAt` of all eight frames still matches the Spec. `Dashboard / States / Desktop` is compared only
for the source failure (EV-30): this change does not alter those cards, and EV-25 covers their order
and header. The
captures at 320, 390 and 1481 px stay current, because the FND-06 correction changes the layout only
from 640 to 767 px. No capture shows the hover color of a channel link; the code uses the same class
as the product ranking links.

## Delivery disposition

| Requirement | FR and AC | Disposition |
| --- | --- | --- |
| Issue 122 | FR-01 to FR-08, AC-01 to AC-12 | fully delivered |
| PRQ-01 | FR-01, FR-02; AC-01, AC-02 | partially delivered: the update time in the establishment timezone |
| PRQ-06 | FR-07, FR-08; AC-10, AC-11 | partially delivered: the channel destination |
| PRQ-08 | FR-03 to FR-06; AC-03 to AC-09 | partially delivered: narrow order and header states. Outdated-data warnings still show no time (Spec exclusion) |

## Rule and documentation compliance

| Authority | Reference | Result | Notes |
| --- | --- | --- | --- |
| PRD | `prds/analytics.md` PRQ-01, PRQ-06, PRQ-08 | passed | No product change (EV-22) |
| Design | `design.md` and the Design Contract | passed | FND-07 is older than this change (EV-23) |
| UI layer | `ui-layer-rules.md` | passed | EV-22 |
| Widget testing | `widget-testing-rules.md` | passed | EV-22 |
| Code conventions | `code-conventions-rules.md` | passed | EV-22 |
| Web routing | `web-app-routing-rules.md` | passed | EV-22 |

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| FND-01 | Pre-existing | The Spec's `vitest run .../dashboard-page` command exits 1 because unchanged placeholder test files hold no test suite | EV-02 | accepted_non_blocking | Run the folders that hold tests |
| FND-02 | Complexity warning | `ChannelPerformance` length, its channel row Halstead volume and `useDashboardUpdateStatus` Halstead volume | EV-06, EV-29 | accepted_non_blocking | The check does not block on them |
| FND-03 | Pre-existing | Base UI console error about `nativeButton` in the unchanged `DashboardSalesStatus` button, seen during EV-08 | EV-08 | accepted_non_blocking | Outside this change |
| FND-04 | Integration | The `main` sync added `margin.comparison`, so the T2 component test stopped type-checking | EV-03, EV-10 | resolved | Added the field to the test data |
| FND-05 | Pre-existing | The channel line read `1 pedidos` for a single order, in a file this delivery changes | MV-03, EV-29 | resolved | `1 pedido` for one order, as the pull request rules require for defects in changed files. No frame shows a single order |
| FND-06 | Defect of this change | Implementation review: from 640 to 676 px a dated update line pushed `Atualizar` to a second row, so the header was taller than while loading | EV-08, EV-24 | resolved | The header row starts at 768 px. New route test (EV-25, EV-26) |
| FND-07 | Pre-existing | Visual review: channel names and amounts are 14 px and the frames use 12 px. At 320 px two names wrap, one in the middle of a word | EV-19, EV-20, EV-21 | accepted_non_blocking | The size is unchanged by this delivery. The amounts stay whole and inside the card |
| FND-08 | Evaluation record | Both reviews: four wrong frame names, EV-21 marked passed despite a difference, empty compliance table, and no mention of the 640 to 767 px layout | EV-15 to EV-18, EV-21 | resolved | Records corrected, EV-28 added, one line added to the Spec |
| FND-09 | PR review, rule | The route test imported the analytics fixture helpers instead of using the shared Playwright factory. [Comment](https://github.com/JohnPetros/balcato/pull/127#discussion_r5057285545) | EV-31 | resolved | `analyticsFixture` registered in `tests/playwright.ts` |
| FND-10 | PR review, rule | Named helpers written as arrow functions in the analytics fixture and the route test. [Comment](https://github.com/JohnPetros/balcato/pull/127#discussion_r5057285658) | EV-31 | resolved | Function declarations, including two older helpers in the same file |
| FND-11 | PR review, rule | `toBeTruthy()` as the assertion for a rendered element. [Comment](https://github.com/JohnPetros/balcato/pull/127#discussion_r5057285806) | EV-31 | resolved | The heading's `id` is asserted; two older redundant lines removed |

## Lessons learned

- No durable lesson identified

## PR CI quality gate

| ID | Workflow | Head SHA | Result | Run |
| --- | --- | --- | --- | --- |
| CI-01 | Web CI | `1b9f34fb621a02b4551a0b49b6acc58236ca98e2` | passed; superseded by CI-02 | [Run](https://github.com/JohnPetros/balcato/actions/runs/51852085613) |
| CI-02 | Web CI (code, types, architecture, build, widget tests with coverage, four route test shards) and Complexity | `08fc3928dfea3217557b2a5739e090d58335805e` | passed: 602 route tests, no flaky test, coverage floors met, changed lines 18 of 18 and branches 19 of 20 | [Run](https://github.com/JohnPetros/balcato/actions/runs/51853965422) |

Core CI and Server CI are not applicable: no file under their path filters changed.

## Continuation handoff

- **Branch/candidate:** `fix/dashboard-update-time-mobile-order-channel-links`, pull request [127](https://github.com/JohnPetros/balcato/pull/127)
- **Progress:** delivery closed
- **Interrupted/uncommitted paths:** none
- **Unfinished criteria:** none
- **Blockers and stale evidence:** none
- **Latest checkers:** EV-31; CI-02
- **Next useful action:** human review and merge of the pull request

## History

| Date/Time | Event |
| --- | --- |
| 2026-12-25 | Implementation kickoff and environment preflight |
| 2026-12-25 | `.env.local` files copied at the user's request; T1 and T2 completed by their Builders |
| 2026-12-25 | Branch fast-forwarded to `main` `a7163014`; T3 completed |
| 2026-12-25 | Remaining checks and MV-01 to MV-03 run; test data removed and applications stopped |
| 2026-12-25 | Implementation and visual reviews; FND-06 corrected and re-reviewed; Evaluation set to `ready`; applications stopped |
| 2026-12-25 | PR opened; candidate CI passed on `1b9f34fb`. Automated review raised three rule findings (FND-09 to FND-11), corrected and re-verified. No rule or Spec behavior change: the existing rules are clear |
| 2026-12-25 | CI passed on the corrected candidate `08fc3928`; Spec, Plan and Evaluation set to `completed` |
