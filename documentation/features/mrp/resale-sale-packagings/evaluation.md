---
feature: "mrp/resale-sale-packagings"
spec: ./spec.md
spec_revision: 5
plan: ./plan.md
status: completed
updated_at: 2026-12-22
---

# Evaluation

Evaluation of Spec revision `3` against the current implementation. Revision 2 changed wording only. Revision 3 moves the registration packaging card after Stock: AC-01 was re-verified (registration widget tests 120 passed, `new-product.page.test.ts` 24 passed, web `check:types`); other evidence is unaffected.

Revisions 4 and 5 add the single price view (FR-19, AC-31). On 2026-12-22 both reviews ran over revisions 3 and 4, their findings were fixed (FND-18 to FND-22), both reviewers re-checked the fixes, and EV-23 to EV-25 passed on the fixed code. EV-24 ran before the last two component splits, which moved markup without changing behavior; the widget and Preços browser tests ran again after them.

Current result: implementation complete and verified on the final code; every criterion has passing evidence and neither review has a blocking finding. FND-11, the Spec wording, is resolved by revision 2. FND-03, an integrity error already on `main`, stays open. The environment preflight found no missing service or variable (FND-01 superseded).

## Delivery disposition

Delivered as contracted by Spec revision 5 in [pull request 113](https://github.com/JohnPetros/balcato/pull/113): every AC below passed. The disposition of each requirement is the one the Spec declares, verified against that evidence.

| Requirement | Disposition | What is delivered |
| --- | --- | --- |
| MRP PRQ-01 | partial | The `Sale packagings and prices` registration section and its atomic creation. Other registration behavior is unchanged. |
| MRP PRQ-05 | partial | Product removal impact, category dependencies and unit changes naming sale packagings. |
| MRP PRQ-08 | partial | The Accompaniment price proposal rule only. |
| MRP PRQ-09 | full for Resale | Sale packaging rules, the Preços surface, permissions and removal. Size and Accompaniment pricing are unchanged. |
| MRP PRQ-10 | partial | Unit change impact listing, and Resale dependencies opening Prices focused on sale packagings. |
| MRP PRQ-11 | deferred | No Tax consumer exists. |
| PDV PRQ-02 | partial | Resale sellability, partial availability and card price. |
| PDV PRQ-04 | full | — |
| PDV PRQ-05 | partial | The cart line shows and edits the packaging. |
| PDV PRQ-07, PRQ-08 | partial | Price, stock and Combo revalidation by packaging, and the preview token. |
| PDV PRQ-09 | partial | Sale packaging snapshot, older orders and cost per packaging quantity. |
| PDV PRQ-10, PRQ-16 | partial | Order detail and prints show the packaging. |
| PDV PRQ-13, PRQ-14 | partial | Exact Resale component with packaging, automatic deactivation and matching. |

No PRD, Rule or Architecture change: the MRP, PDV and Tax PRDs were amended before this Spec (`1533ae92`), and the review findings are local to this feature. FND-22 needs no rule change, since CI already runs the complexity check.

## Acceptance matrix

| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-01 | EV-13, EV-19, MV-01 | passed |
| AC-02 | EV-13, EV-22, MV-01 | passed |
| AC-03 | EV-13 | passed |
| AC-04 | EV-03, EV-10, MV-01 | passed |
| AC-05 | EV-05, EV-10 | passed |
| AC-06 | EV-03, EV-10 | passed |
| AC-07 | EV-03, EV-05, EV-10 | passed |
| AC-08 | EV-03, EV-10 | passed |
| AC-09 | EV-13, EV-22, MV-02 | passed |
| AC-10 | EV-13, EV-22, MV-02 | passed |
| AC-11 | EV-13, MV-02 | passed |
| AC-12 | EV-03, EV-10, EV-22, MV-02, MV-05 | passed |
| AC-13 | EV-03, EV-10 | passed |
| AC-14 | EV-03, EV-15, EV-19 (browser proof on mocked transport) | passed |
| AC-15 | EV-03, EV-15, MV-03 | passed |
| AC-16 | EV-05, EV-15, MV-03 | passed |
| AC-17 | EV-03, EV-15, MV-01 cleanup | passed |
| AC-18 | EV-09, MV-06 | passed |
| AC-19 | MV-06 | passed |
| AC-20 | EV-05, EV-12, MV-04 | passed |
| AC-21 | EV-12, EV-22, MV-04 | passed |
| AC-22 | EV-12, MV-04 | passed |
| AC-23 | EV-05, EV-11 | passed |
| AC-24 | EV-05, EV-11 | passed |
| AC-25 | EV-05, EV-11, MV-04 | passed |
| AC-26 | EV-12, EV-22, MV-04 | passed |
| AC-27 | EV-05, EV-14, MV-05 | passed |
| AC-28 | EV-05, EV-11 | passed |
| AC-29 | EV-05, EV-11, MV-05 | passed |
| AC-30 | EV-05, EV-11, MV-05 | passed |
| AC-31 | Widget and Playwright tests of 2026-12-22 | passed |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| EV-01 | web tooling | `pnpm --filter web check:playwright` (Node 24.24.0, pnpm 9.0.0) | 1 health test passed | passed |
| EV-02 | SDD | `pnpm check:spec-implementation -- documentation/features/mrp/resale-sale-packagings/spec.md --plan-only` | 338 rows, 11 tasks, no errors | passed |
| EV-03 | core (MRP, T1) | `vitest run src/mrp` in `packages/core`; `biome check` on changed files; `check:architecture`; `check:complexity` | 51 files, 821 tests passed; lint and architecture clean; complexity passed with 3 warnings on the new packaging use cases | passed |
| EV-04 | core mutation (MRP, T1) | `pnpm --filter @balcato/core test:mutation --files <12 changed MRP use cases>`; report in `packages/core/reports/mutation/` | New files 100%. register-product 81.16 to 82.18, get-product-pricing 88.93 to 90.80, preview-product-unit-change 74.14 to 93.83, remove-product-brand 100. Other changed use cases did not drop. No survivor in name uniqueness, last-active allowance or quantity-1 proposal filter | passed |

## Manual evidence

| ID | Scenario | Criteria | Expected | Observed | Status |
| --- | --- | --- | --- | --- | --- |
| MV-01 | Real stack: web 4000, API 4444, disposable database `balcato-mv-pg`, shared local Inngest: Register a Resale with sale packagings (Spec steps) | AC-01, AC-02, AC-04 | Section rules, field errors with no request, ignored suggested row, packagings stored in order | All steps as expected; database held `Unidade` and `Pack com 6` at positions 0 and 1; 390 px without overflow. One keyboard focus defect on row removal (FND-12). Captures `apps/web/.playwright-cli/screenshots/mv/` | passed |
| MV-02 | Real stack: web 4000, API 4444, disposable database `balcato-mv-pg`, shared local Inngest: Manage sale packagings on Preços (Spec steps) | AC-09 to AC-12 | Add, edit, duplicate 409, switch with revert, removal with and without Combos, Operator read-only | All steps as expected; the requiring Combo became inactive about 2 s after removal. One focus defect after removal (FND-13). Captures `apps/web/.playwright-cli/screenshots/mv/` | passed |
| MV-03 | Real stack: web 4000, API 4444, disposable database `balcato-mv-pg`, shared local Inngest: Unit change and category dependencies (Spec steps) | AC-15, AC-16 | Before and after list, `Sem impacto`, blocking dialog, focus link | All steps as expected; cancel left unit and categories unchanged. Captures `apps/web/.playwright-cli/screenshots/mv/` | passed |
| MV-04 | Real stack: web 4000, API 4444, disposable database `balcato-mv-pg`, shared local Inngest: Sell by packaging in PDV (Spec steps) | AC-20 to AC-26 | Card prices, keyboard selection, cart text, edit, order snapshot, stock write-off, prints, old cart discarded | All steps as expected; order #52 stored packaging id, name and quantity, wrote off 12 and 2 units, and cancellation restored them. The older-line display used a row edited by SQL to imitate a legacy line. Captures `apps/web/.playwright-cli/screenshots/mv/` | passed |
| MV-05 | Real stack: web 4000, API 4444, disposable database `balcato-mv-pg`, shared local Inngest: Combo with a sale packaging (Spec steps) | AC-27, AC-29, AC-30 | Packaging stored on the Combo, applied only to that packaging, deactivated when it is deactivated | All steps as expected; `Unidade` gave no discount, `Pack com 6` applied it; order #53 kept its snapshot after deactivation. Captures `apps/web/.playwright-cli/screenshots/mv/` | passed |
| MV-06 | Disposable volume `balcato-mv06-data` (Postgres 17): migrate to `0037`, insert configurations and Combos, run `db:migration:apply`, query, start the new server on port 4555 and call the old and new routes. Volume removed afterwards | AC-18, AC-19 | One `Unidade` per configuration with the same price, status and dates at position 0; components repointed; orphan Combos inactive; old table unchanged; old `PUT` routes 404 | 39 migrations; 4 configurations gave 4 packagings, all copied exactly; matched components repointed; active orphan Combos became inactive; `resale_configurations` count and checksum unchanged; both old `PUT` routes 404; the four new packaging routes probed returned 401 without a session. Development database stayed at 38 migrations. Outputs: session scratchpad `mv06-results.txt`, `mv06-routes.txt` | passed |

## Visual evidence

Visual evidence uses `EV-*` identifiers with `Type = visual`.

| ID | Type | Surface and state | Viewport | Reference | Implementation | Differences | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EV-21 | visual | Visual Review: all 31 comparable screen frames of the Design Contract (`7apaCb2drH` is reference only) | 1440×1050, 1481×1050, 390×844 | Doop `ams11lLQ8a`; no frame changed after the Spec | `apps/web/.playwright-cli/screenshots/mv/` and the builders' mocked captures | No blocking finding; FND-15 to FND-17. `DxLhaj8Htz` has mocked evidence only, without the By-brand copy | passed with findings |

## Rule and documentation compliance

| Authority | Reference | Result | Notes |
| --- | --- | --- | --- |
| Rule Pack (Spec section 5) | core, validation, server and web rules | passed | EV-17, EV-22; Implementation Review |
| Test integrity | `check:test-integrity --base main` | failed, pre-existing | FND-03 |
| PRDs, modules, architecture | `prds/mrp.md`, `prds/pdv.md`, `modules.md`, `architecture.md` | confirmed | FND-11 is Spec wording, not a PRD change |
| Design | `design.md`, Design Contract frames | passed with findings | EV-21; FND-08, FND-10, FND-16, FND-17 |

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| FND-01 | environment | Preflight reported the ports in `apps/server/.env.local` (5442, 1045, 8488) as another project's. Wrong: the root `.env.local` sets them, and the containers on those ports (then `scoops-*`, renamed to `balcato-*` on 2026-12-21 with the data copied) hold Balcato's own development database (38 migrations) | MV-01 to MV-06 | superseded | No configuration change needed; containers are already running. Do not run `db:seed` over the existing data without authorization |
| FND-02 | documentation, non-blocking | MV-01 names the server at `http://localhost:3336`; `AGENTS.md` and the local env use port 4444 | MV-01 | active | Run the manual scenarios against port 4444 |
| FND-03 | pre-existing, non-blocking | `pnpm check:test-integrity` rejects `apps/server/src/shared/database/tests/seed-env.test.ts` as an unlisted direct test. The file does not differ from `origin/main` | test integrity check | active | Not part of this delivery; reported to the user |
| FND-04 | spec wording, non-blocking | The Spec says to record a finding if `0038` contains any `DROP`, and also contracts a change to two Combo component kind checks. The generator emits two `DROP CONSTRAINT`, both re-added in the same file. No table, column or rename | AC-18 | accepted | Kept the generated output: it is the contracted check change, as in `0015` and `0016`. No table or column is dropped |
| FND-07 | pre-existing, non-blocking | `bg-primary-soft` produces no CSS: the colour is not mapped in `global.css` `@theme` (about 40 existing uses). New files use `bg-accent`. The unlayered `* { border-color }` rule also overrides `aria-pressed:border-primary` | visual | active | Not part of this delivery; reported to the user |
| FND-08 | copy, needs a decision | Frame `0VbKsmtPl4` writes `O {nome} …`, which reads wrong for feminine names (`O Unidade …`). Built as drawn | AC-12 | active | Ask the user; a change goes to the Doop frame first |
| FND-06 | follow-up, non-blocking | The cancel-order dialog shows only the product name, so two packagings of one product look identical there. No Spec requirement or Doop frame covers it | FR-15 (not listed) | active | Key collision fixed in this delivery; showing the packaging needs a frame first. Reported to the user |
| FND-09 | low, non-blocking, existing behavior | A product that is both Resale and Accompaniment can pass each stock check alone and fail only at the stock guard with a generic conflict (`order-cart-pricing-strategy.ts`). Stock never goes negative | FR-13 | active | Deferred; reported to the user |
| FND-10 | low, non-blocking, copy | The removal dialog counts inactive Combos under "será desativado". The frame draws only that copy | FR-06, AC-12 | active | Needs a design decision; reported to the user |
| FND-11 | Spec wording, no code change | FR-12 "merge as today" contradicts PDV PRQ-05 (independent lines, which is built); AC-21 says `Sem estoque` where frame `266TuKs-0Q` shows the remaining balance; AC-29 "only for Portion reasons" is narrower than the Technical Contract; the FR-08 / AC-16 category dependency item cannot be reached in the app | FR-08, FR-12, AC-16, AC-21, AC-29 | resolved | Amended as revision 2 with the user's approval (2026-12-22); read-only Spec review found no blocker |
| FND-12 | minor, defect | Removing a registration packaging row by keyboard moved focus to `body` | AC-02 surface | resolved | Fixed; a browser case that failed before the fix passes (EV-22). Not repeated on the real stack |
| FND-13 | minor, defect | After a dismissed removal dialog, a later confirmed removal focused another row's `Remover` button instead of the card | AC-12 surface | resolved | Fixed: the dialog library returned focus after the card did; its own return focus is now off. Browser case passes (EV-22). Not repeated on the real stack |
| FND-14 | observation, non-blocking | Resale quantity is not capped by stock; registration answers 409 with the shortage. The Design Contract says "limited by the stepper as today", and the earlier dialog capped only at 999 | AC-21, AC-23 | active | Behavior unchanged; reported to the user |
| FND-15 | medium and low, visual | Invalid fields without danger outline, switch in `success` instead of `success-vivid`, `Remover` without danger border, No-Combos state styling, barely visible radio circle, stacked placeholder icon | AC-09, AC-10, AC-12, AC-21 | resolved | Fixed; computed colours and captures checked (`screenshots/t7-fixes/`, `resale-packagings-pdv/`), EV-22 |
| FND-16 | low, visual, non-blocking | Preços table scrolls sideways at 390 px (no mobile frame); Combo dialog shows `R$ 0,00` before a packaging is chosen; product removal row differs in style from its neighbours (drawn so) | AC-09, AC-17, AC-27 | active | Left as is; reported to the user |
| FND-17 | pre-existing, visual | Global `* { border-color }` rule, dialog header gap, Combo dialog copy and layout, and older differences on catalog, cart, order detail, success, print, registration and unit change | none | active | Outside this delivery; reported to the user |
| FND-18 | medium, visual, defect | The brand price table had fixed columns from `lg`, so at 1024 to 1130 px the brand column collapsed | AC-31 | resolved | Columns start at `xl`; checked at 1024, 1280 and 1440 (EV-23, EV-25). Doubled divider below the breakpoint fixed too |
| FND-19 | medium, defect | The first save of a price remounted the row and dropped keyboard focus | AC-31 | resolved | Removed the changing `key`; a browser case asserts the focus (EV-23) |
| FND-20 | low, defect | The registration view swapped while the user typed `Unidade` and `1` | AC-31 | resolved | The view follows added and removed rows (revision 5); widget tests cover it (EV-23) |
| FND-21 | medium, evidence | No test typed into the Preços price field and left it, or proved the brand table | AC-31 | resolved | Two browser cases added (EV-23) |
| FND-22 | CI, defect | `check:complexity` failed on two new components over 70 lines | CI | resolved | Split into `brand-heading`, `single-price-field` and a button component; the check passes (EV-23) |
| FND-23 | design, non-blocking | Frame `jEEDpiTLEh` does not draw the purchase packaging note under the brand table; frame `NsfRgptVrb` does | AC-31 | accepted | Note kept |
| FND-24 | medium, defect | [PR review](https://github.com/JohnPetros/balcato/pull/113#discussion_r5025965556) | AC-23 | resolved | Consolidated stock quantities are rounded to 3 decimals; a register-order test with 0.1 and 0.2 covers it (EV-26) |
| FND-25 | low, deployment | [PR review](https://github.com/JohnPetros/balcato/pull/113#discussion_r5025965803) | AC-18 | accepted | By user decision, resale product and price edits are paused while the release runs: from before migration 0038 applies until the new server is live. No code change |
| FND-26 | rule | [PR review](https://github.com/JohnPetros/balcato/pull/113#discussion_r5025966081) | none | resolved | Each new nested response DTO has its own file |
| FND-27 | rule | [PR review](https://github.com/JohnPetros/balcato/pull/113#discussion_r5025966415) | none | resolved | Row list and add button are child widgets; brand display rules are in `use-brand-sale-packagings` with a test |
| FND-28 | rule, evidence | [PR review](https://github.com/JohnPetros/balcato/pull/113#discussion_r5025966762) | AC-31 | resolved | View hook has its own test and is mocked in the component test |
| FND-29 | evidence | [PR review](https://github.com/JohnPetros/balcato/pull/113#discussion_r5025967083) | AC-31 | resolved | Hook cases for an unchanged price and a second blur while saving |
| FND-30 | rule | [PR review](https://github.com/JohnPetros/balcato/pull/113#discussion_r5025967518) | AC-09 | resolved | Display mode and handlers moved into the card hook, with tests |
| FND-31 | rule | [PR review](https://github.com/JohnPetros/balcato/pull/113#discussion_r5025967884) | none | resolved | Row hook test moved beside its widget |
| FND-05 | Path map correction, non-material | T5 added one case to `remove-product-brand.controller.test.ts` (AC-13), which the Path map does not list. `product-category-removal-impact-response.dto.ts` and `search-global.controller.test.ts` are listed as Modify and needed no change, as did `revalidate-combos-for-product-job.ts` (it already parses with the new schema). From T9: four new child widgets (three under `resale-configuration-dialog/`, `order-items/order-item-configuration/`) and `cancel-order-dialog/index.tsx` (line key now includes the packaging) are unlisted; `accompaniment-summary`, `new-sale-page/index.tsx`, `new-sale-catalog-card/index.tsx` and `new-sale-page.test.tsx` are listed and needed no change | structural check | resolved | Path map and Plan corrected (33 rows added, 9 removed), non-material; EV-16 passed |
| EV-05 | core (T1+T2) | `pnpm --filter @balcato/core test`, `check:types`, `check:architecture`, `check:complexity`, `biome check` on changed files | 117 files, 1536 tests passed (1443 before T2); types, architecture and lint clean; complexity passed with 4 warnings | passed |
| EV-06 | core mutation (PDV, T2) | `test:mutation --files` on list-combos, register-combo, revise-combo, reactivate-combo, register-order, revalidate-combos-for-product; baseline and after reports in the session scratchpad (`t2-mutation-*`) | 47.60 to 77.73, 1.69 to 43.33, 4.48 to 41.18, 7.32 to 69.81, 71.00 to 79.57, 1.61 to 85.53. No score dropped. No survivor in the exact-packaging Combo check, legacy-payload branch or orphan guard | passed |
| EV-07 | validation (T3) | `check:types`, `check:architecture`, `check:complexity`, `check:lint` in `packages/validation` | all passed; no direct schema tests by test-ownership rule | passed |
| EV-08 | server persistence (T4) | `biome check` on changed files; `check:architecture`; `check:complexity`; second `db:migration:generate` | clean; complexity passed with 5 warnings; no schema changes left | passed |
| EV-09 | migration 0038 (throwaway Postgres 17 container) | Drizzle migrator to `0037`, sample rows, apply `0038`, query (session scratchpad `t4-query-results.txt`, `t4-constraint-results.txt`) | 4 configurations became 4 `Unidade` packagings with the same price, status and dates; components repointed; active orphan Combos inactive; order line columns null; `resale_configurations` unchanged; old-shape inserts still succeed | passed |
| EV-10 | server MRP (T5) | `vitest run --project controllers src/mrp/rest/controllers src/identity/rest/controllers/tests/search-global`; `check:types`; `check:architecture`; `biome check` | 49 files, 356 tests passed; types and architecture clean; `products.rest` has labeled examples for the five new routes (not run against a live server) | passed |
| EV-11 | server PDV (T6) | `vitest run --project controllers src/pdv src/analytics/rest/controllers/tests/get-sales-analytics.controller.test.ts`; `vitest run --project jobs src/pdv/messaging`; `check:types`; `check:architecture` | 22 files, 131 tests and 7 job tests passed; types and architecture clean. AC-23 shortage is proven on order registration; preview never returns shortages | passed |
| EV-12 | web PDV selling (T9) | `vitest run src/ui/pdv`; `playwright test tests/pdv/pages/new-sale.page.test.ts tests/pdv/pages/order.page.test.ts`; `check:architecture`; `check:complexity` | 58 browser tests passed (mocked transport); 220 widget tests passed, 3 failed only in the Combo form, owned by T10; changed lines 97.5% lines and 90% branches; 18 screenshots in `apps/web/.playwright-cli/screenshots/resale-packagings-pdv/` | passed |
| EV-13 | web MRP setup (T7) | `vitest run src/ui/mrp --coverage`; `playwright test tests/mrp/pages/new-product.page.test.ts tests/mrp/pages/product-prices.page.test.ts`; `check:architecture`; `check:complexity` | 137 files, 751 widget tests and 50 browser tests passed (mocked transport); changed widget lines 97.9% lines and 91.0% branches; screenshots in `apps/web/.playwright-cli/screenshots/t7/` | passed |
| EV-14 | web PDV Combo (T10) | `vitest run` on `combo-discount-page` and `discounts-page`; `playwright test tests/pdv/pages/{new-discount,discount,discounts}.page.test.ts`; `check:architecture`; `check:complexity` | 46 widget tests and 14 browser tests passed (mocked transport); changed lines 53/53 lines, 67/70 branches; screenshots `apps/web/.playwright-cli/screenshots/combo-resale-*` | passed |
| EV-15 | web MRP dependents (T8) | `vitest run src/ui/mrp`; Playwright `product-settings`, `product-accompaniments`, `accompaniments-supplemental`, `product-portions`; `check:types` (web); `check:architecture`; `check:complexity` | 137 files, 767 tests passed; 89 browser tests passed after a missing import was fixed; 97.5% lines, 90.8% branches; screenshots `resale-t8-*` | passed |
| EV-16 | Path map and Plan | `check:spec-implementation -- <spec> --require-plan` | PASSED: 362 contracted paths, 11 tasks and 362 rows completed, baseline `main` 1533ae92; 11 unrelated paths ignored | passed |
| EV-17 | integrated static checks | `check:types`; `biome check` on changed files; `check:architecture`; `check:complexity`; `check:playwright`; `pnpm build` | All exit 0; lint reports 10 warnings, no errors | passed |
| EV-18 | integrated tests and coverage | `test:coverage` for core, web and server | core 1536 tests, web 1608 tests passed; server 838 of 839, the one failure an Inngest test container not ready in 90 s, 6 of 6 passed when rerun alone. Floors held. Changed lines: core 100% lines, 98.5% branches; server 86.8%, 79.4%; web 88.9%, 89.4% | passed |
| EV-19 | integrated browser tests (mocked transport) | `playwright test` on the 11 page files in the Path map | 210 of 211 passed; the failure was a race in `product-settings.page.test.ts` (loading response released before the mock received the request). Test now waits for the request; 10 of 10 repeats passed | passed |
| EV-20 | test integrity | `check:test-integrity --base main` | One error, `seed-env.test.ts`, unchanged from `main` (FND-03) | failed, pre-existing |
| EV-22 | final candidate after review fixes | `check:types`; `biome check`; `check:architecture`; `check:complexity`; `check:playwright`; web `test:coverage`; `pnpm build`; `playwright test` on the 11 page files; `check:spec-implementation --require-plan` | All exit 0: 1609 web tests, 213 of 213 browser tests, 362 contracted paths. Changed lines: web 89.1% lines, 89.5% branches; core and server unchanged since EV-18. `check:test-integrity` fails only as in EV-20 | passed |

| EV-23 | revision 5 final web checks | `vitest run src/ui/mrp`; `playwright test tests/mrp/pages/product-prices.page.test.ts`; `check:types`; `check:architecture`; `check:complexity`; `biome check` on `src/ui/mrp` and `tests/mrp`; `check:playwright`; `check:spec-implementation --require-plan` | 779 widget tests and 31 browser tests passed (mocked transport); all checks exit 0 | passed |
| EV-24 | registration browser tests | `playwright test tests/mrp/pages/new-product.page.test.ts` | 25 passed (mocked transport) | passed |
| EV-25 | real server, disposable PostgreSQL 17 and Inngest containers, removed afterwards; development database counts unchanged | Playwright script: register a Resale through the single price, save on leave, switch off, reload, switch on, type then switch, add a packaging, remove it | One `POST /products` with `Unidade`; price and status persisted across reloads; one `PATCH` per change; single price returned; no response of 400 or above except the expected 401 before login | passed |
| EV-26 | review cycle 1 fixes | `vitest run src/pdv` (core), `src/ui/mrp` (web), controllers `src/mrp/rest` (server); `check:types`, `check:architecture`, `check:complexity` in the three; `new-product` and `product-prices` Playwright; `test:mutation --files register-order-use-case.ts`; `check:spec-implementation --require-plan` | 289 core, 793 web, 346 server and 56 browser tests passed; checks clean; mutation score 79.65% (79.57% before) | passed |

Equivalent survivors on changed lines in EV-04:

- `change-product-categories` L321-326 (`{}`) and L322 (`kind: ''`): the caller reads only `dependencies.length`.
- `get-product-pricing` L199 (default `[]` replaced): a string has no `isActive`, so no price is proposed either way.
- `remove-product` L168-212: `execute` discards the `readImpact` result, as before this change.

Equivalent survivors on changed lines in EV-06:

- `register-order-use-case` L577 (`component.kind === 'resale'`): Portion components have no `salePackagingId`, so the result is `undefined` either way.
- `register-order-use-case` L799 (`seller?.`): only lines whose product is in the catalog reach it.
- `revalidate-combos-for-product-use-case` L89-90 (empty `salePackagings` and `resaleBrands` on the Portion product): the Portion check never reads them.
- Outside the contracted mutation scope (a direct Stryker run on strategies), the only survivor near the consumption multiplication is the `?.` in `order-line-price-strategy`; cart pricing rejects a missing packaging first.

Implementation Review (revision 1, read-only, whole delivery without the port files): no blocking finding; two low findings (FND-09, FND-10). It confirmed the readings below against the Spec and PRDs; the Spec wording it flagged is FND-11.

Readings of the Spec confirmed by the Implementation Reviewer:

- FR-17 / AC-29: on a legacy payload or a component without packaging, only the packaging check is skipped. An inactive product still deactivates the Combo, as before.
- Combo register and revise require a valid packaging whatever the Combo status.
- Resale shortages are totalled per product or brand balance, because packagings share it.
- D-07: the registration form marks the suggested row with an `isSuggested` flag, so a typed `Unidade` / `1` row with no price gets a price error instead of being dropped.
- AC-21 says unavailable options read `Sem estoque`; frame `266TuKs-0Q` reads `Estoque insuficiente: restam <n> <un>`. The frame text is used above zero balance, `Sem estoque` at zero or unknown.
- FR-12 says cart lines merge as today; the current cart never merges lines, and that behaviour is kept.
- The `N embalagem(ns) de venda` dependency item is built and tested, but the Block / Resale view always replaces the list, so it is not reachable in the app.
- The Accompaniment proposal's packaging name is derived in the web with the same rule as Core, because the API returns only the price.
- A migrated Combo component with no packaging cannot be saved until the Manager removes and re-adds the product.

Revision 4 and 5 reviews (read-only, 2026-12-22): the Implementation Reviewer found no blocking finding; the Visual Reviewer compared `rieTLuVMid` and `jEEDpiTLEh` with captures at 1440, 1024 and 390 px (`apps/web/.playwright-cli/screenshots/single-price/`). Both re-checked the fixes. The last low note, that the table case could pass without a table, is covered by the heading assertions in EV-23. In the single view a Manager has no Editar or Remover for `Unidade`, as FR-19 states.

## Lessons learned

- No durable lesson identified

## PR CI quality gate

| ID | Workflow | Head SHA | Result | Run |
| --- | --- | --- | --- | --- |
| CI-01 | Core CI | `b9236f2a9e380d4225d3d5ffc665641ca85de749` | passed: 1536 tests; coverage 92.09% lines, 87.87% branches; changed-line floors and mutation score gate passed (MRP 83.04% to 84.13%, PDV 61.42% to 75.86%, others unchanged) | [51207807995](https://github.com/JohnPetros/balcato/actions/runs/51207807995) |
| CI-02 | Web CI | `b9236f2a9e380d4225d3d5ffc665641ca85de749` | passed: 1632 widget tests, 586 route tests; coverage 72.46% lines, 66.74% branches; changed-line floors, build, types, architecture and complexity passed | [51207808042](https://github.com/JohnPetros/balcato/actions/runs/51207808042) |
| CI-03 | Server CI | `b9236f2a9e380d4225d3d5ffc665641ca85de749` | passed: 839 tests; coverage 85.73% lines, 69.51% branches; changed-line floors, build, types and architecture passed | [51207808074](https://github.com/JohnPetros/balcato/actions/runs/51207808074) |
| CI-04 | Validation CI | `b9236f2a9e380d4225d3d5ffc665641ca85de749` | passed: types, code, architecture and complexity | [51207808242](https://github.com/JohnPetros/balcato/actions/runs/51207808242) |
| CI-05 | Core, Web, Server and Validation CI after review cycle 1 | `033065c24264457033eed6fed32a3ef804901b08` | passed: 42 of 42 checks | [51221264860](https://github.com/JohnPetros/balcato/actions/runs/51221264860), [51221264882](https://github.com/JohnPetros/balcato/actions/runs/51221264882), [51221264890](https://github.com/JohnPetros/balcato/actions/runs/51221264890), [51221264952](https://github.com/JohnPetros/balcato/actions/runs/51221264952) |

## Continuation handoff

- **Branch/candidate:** `feat/resale-sale-packagings`, [pull request 113](https://github.com/JohnPetros/balcato/pull/113)
- **Progress:** T1 to T11 completed and inspected
- **Interrupted/uncommitted paths:** none after the delivery commits
- **Unfinished criteria:** none
- **Blockers and stale evidence:** no blocker; no stale evidence
- **Latest checkers:** CI-05 passed
- **Next useful action:** review and merge the pull request; pause resale edits while releasing to production (FND-25)

## History

| Date/Time | Event |
| --- | --- |
| 2026-12-21 | Spec `in_progress`; Evaluation created; environment preflight run |
| 2026-12-21 | User asked to implement the Spec; T1 assigned to `core-mrp-builder` |
| 2026-12-21 | T1 completed; T2 assigned to `core-pdv-builder` |
| 2026-12-21 | T2 completed; T3 and T4 assigned |
| 2026-12-21 | T3 completed; T7 and T9 assigned |
| 2026-12-21 | T4 completed; T5 and T6 assigned |
| 2026-12-21 | T5 completed |
| 2026-12-21 | T6 completed |
| 2026-12-21 | MV-06 passed on a disposable database |
| 2026-12-21 | T9 completed; T10 assigned |
| 2026-12-21 | T7 completed; T8 assigned |
| 2026-12-21 | T10 completed |
| 2026-12-21 | T8 and T11 completed; structural check passed; integrated checks started |
| 2026-12-21 | Integrated checks run; MV and Implementation Review started |
| 2026-12-21 | MV-01 to MV-05 passed; focus fixes and Visual Review started |
| 2026-12-21 | Visual Review finished without blocking findings; fixes assigned |
| 2026-12-21 | Review fixes verified on the final code (EV-22); MV database removed |
| 2026-12-22 | Spec revision 2 (wording only) resolved FND-11; path check passed; Evaluation set `ready` |
| 2026-12-22 | Spec revision 3: packaging card moved after Stock on registration; AC-01 re-verified |
| 2026-12-22 | Spec revision 4: single price view built and tested; independent review pending |
| 2026-12-22 | Spec revision 5; both reviews run, findings fixed and re-checked; real-server check passed; Evaluation set `ready` |
| 2026-12-22 | Pull request 113 opened; CI passed on the candidate; Spec, Plan and Evaluation `completed` |
| 2026-12-22 | Review cycle 1: eight PR comments; seven fixed, FND-25 waits for a decision |
| 2026-12-22 | CI passed on the corrected candidate; Spec, Plan and Evaluation `completed` |
| 2026-12-22 | User chose to pause resale edits during the release (FND-25) |
