---
feature: "billing/scoops-fiscal-early-access"
spec: ./spec.md
spec_revision: 2
plan: ./plan.md
status: completed
updated_at: 2026-12-13
---

# Evaluation

Evaluation of Spec revision `2` against the current implementation.
Revision 2 only corrects the mobile dialog row to match its frame, so all revision 1 evidence stays valid.

Current result: completed. AC-01 to AC-19 passed, CI passed on `3d4b2318` and no blocking finding remains.

## Acceptance matrix

| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-01 | EV-07, EV-09, MV-01, MV-02, MV-03 | passed |
| AC-02 | EV-07, EV-09 | passed |
| AC-03 | EV-07, MV-01 | passed |
| AC-04 | EV-07, MV-01 | passed |
| AC-05 | EV-05 | passed |
| AC-06 | EV-07 | passed |
| AC-07 | EV-03, EV-05, MV-01 | passed |
| AC-08 | EV-03, EV-05, MV-02 | passed |
| AC-09 | EV-03, EV-05, MV-03 | passed |
| AC-10 | EV-05 | passed |
| AC-11 | EV-07, MV-01 | passed |
| AC-12 | EV-07, EV-09 | passed |
| AC-13 | EV-07, EV-09 | passed |
| AC-14 | EV-03, EV-05 | passed |
| AC-15 | EV-05 | passed |
| AC-16 | EV-03, EV-05 | passed |
| AC-17 | EV-06, MV-01, MV-02 | passed |
| AC-18 | EV-05, EV-06, MV-01 | passed |
| AC-19 | MV-01, EV-10 | passed |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| EV-01 | Plan | `pnpm check:spec-implementation -- <spec> --require-plan` | 100 paths, 10 tasks, passed | passed |
| EV-02 | Web tooling | `pnpm --filter web check:playwright` | 1 health test passed (local Node 26) | passed |
| EV-03 | Core | focused use-case tests | 9 passed | passed |
| EV-04 | Core mutation | Spec section 4 command; `packages/core/reports/mutation/` | 19 mutants, 19 killed, no survivors | passed |
| EV-05 | Server REST | `vitest run src/billing/rest/controllers/tests/` | 10 files, 202 passed | passed |
| EV-06 | Messaging | email job tests with a temporary Mailpit on 54325/54324 | 4 files, 14 passed | passed |
| EV-07 | Web | `vitest run src/ui/billing` | 28 files, 380 passed | passed |
| EV-08 | Changed code | `pnpm check:changed` | lint, complexity, types, architecture, core and server coverage, tests and Playwright passed; test integrity failed only on pre-existing `seed-env.test.ts` (FND-02); web coverage failed, fixed (FND-05: lines 100%, branches 96.43%) | passed |
| EV-09 | Browser, mocked | `playwright test tests/billing/pages/subscription.page.test.ts` | 132 passed after the implementation-review fixes; the 6 Scoops Fiscal tests passed again after FND-09 | passed |
| EV-11 | Web after FND-09 | `vitest run src/ui/billing`, `check:types`, Biome on the dialog | 380 passed, types and lint passed | passed |
| EV-12 | Plan | `pnpm check:spec-implementation -- <spec> --require-plan` on the final candidate | see handoff | passed |

## Manual evidence

Real local server, web, PostgreSQL, Mailpit and Inngest. Server started with `SCOOPS_EMAIL_PROVIDER=smtp`.
Deviations: the local seed is older than the Spec assumes, so `manager.seed@scoops.com` and
`manager.blocked@scoops.com` were used and their subscription status was switched by SQL to `trial` and
`blocked`, then restored to `active`. Request rows were deleted after the checks.

| ID | Scenario | Criteria | Expected | Observed | Status |
| --- | --- | --- | --- | --- | --- |
| MV-01 | Trial Manager sends, 1440, 390, 320 px, keyboard | AC-01, 03, 07, 11, 17, 18, 19 | 201, one row, one email, no contact data elsewhere | As expected; focus returns after Esc; reopened dialog empty; no horizontal scroll; response has only id, time and name; no phone or comment in the server log; no console errors after send (a 404 console line on load is the expected "no request yet") | passed |
| MV-02 | Blocked Manager sends | AC-01, 08 | 201, stored blocked, "Não informado" twice | As expected; no WhatsApp row in the result | passed |
| MV-03 | Active shop and repeated POST | AC-01, 02, 09, 12 | sent card; 200 same id; no new email | As expected; "Already sent" covered by mocked browser tests and a faked 200 capture | passed |

## Visual evidence

Visual evidence uses `EV-*` identifiers with `Type = visual`. Captures: `apps/web/.playwright-cli/screenshots/fiscal-*.png`.

| ID | Type | Surface and state | Viewport | Reference | Implementation | Differences | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EV-10 | visual | card, views and result states | 1440, 390, 320 | 22 Design Contract frames | `fiscal-{mv,state,view}-*.png` | Visual Reviewer: card, placement and results match; minor differences in FND-10 | passed |
| EV-13 | visual | dialog choices: filled, invalid, sending, send failed | 1440, 390, 320 | dialog frames | `fiscal-fix-*.png` | Visual Reviewer recheck: FND-09 resolved | passed |

## Rule and documentation compliance

| Authority | Reference | Result | Notes |
| --- | --- | --- | --- |
| Path map | Spec section 3 | updated | six web files added as a non-material correction |
| REST client | `subscriptions.rest` | updated | both routes; the running server was called by hand in MV-03 |

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| FND-01 | environment | Preflight | MV-* | resolved | Local ports moved to 5442, 1045, 8045, 8488 at the user's request |
| FND-02 | pre-existing | Test integrity | EV-08 | accepted_non_blocking | `seed-env.test.ts` from commit 8407bd2e on `main` |
| FND-03 | defect | Implementation review | EV-07 | resolved | Failure banner scrolled on every keystroke |
| FND-04 | accessibility | Implementation review | EV-07 | resolved | Focus lost after card retry |
| FND-05 | coverage | EV-08 | EV-07 | resolved | Card hook and dialog hook tests with mocked transport |
| FND-06 | contract wording | Design | AC-19 | resolved | Spec revision 2. Mobile dialog frame has two columns and side-by-side actions; the Design Contract row said one column, stacked. Frame followed; row corrected with user approval |
| FND-07 | low risk | Implementation review | none | accepted_non_blocking | A subscription view change while the dialog is open closes it |
| FND-08 | low risk | Implementation review | none | accepted_non_blocking | A pasted `+55` number is cut to a wrong valid number; the shared mask is reused |
| FND-09 | defect | Visual review | EV-13 | resolved | Radio selected, unselected and error colours were overridden by the global `* { border-color }` rule |
| FND-10 | visual, minor | Visual review | EV-10 | accepted_non_blocking | Error icons and spinner shape differ (shared icon set), light grey Cancelar, title line break; a lighter primary button in some 390 and 320 captures is probably pointer hover, not verified |

## Lessons learned

- Server job fixtures hardcode Mailpit ports 54325/54324, so local port changes need a temporary Mailpit. No documentation change made.

## Review cycle 1 (PR 94)

| ID | Comment | Resolution |
| --- | --- | --- |
| FND-11 | Branch carried the staging reseed commit (discussion_r4899773066) | resolved: commit removed, it ships through PR 93 |
| FND-12 | Send failure and retry untested; job test built events by hand | resolved: two job tests added, events built from the domain event |
| FND-13 | Summary type inside the service interface; helper in a `.tsx`; aggregate query variable; missing Swagger descriptions | resolved |
| FND-14 | Catch block with only a comment (discussion_r4899773879) | resolved: the user chose to keep the inline alert only (FR-09 and the frames); `ui-layer-rules.md` now allows it |

Checks after the fixes: Core, Server and Web types; 25 job and controller tests; 381 Web billing tests;
lint and architecture. Mutation targets are unchanged.

## Delivery disposition

| Requirement | Disposition | Criteria | Deferred |
| --- | --- | --- | --- |
| Billing PRQ-21 Early-access request | partially delivered | AC-01 to AC-19 | Launch, until Fiscal launches |
| Billing PRQ-01 Commercial plan and offer | partially delivered | AC-01 | Selling the plan; only the "Em breve" card |
| Billing PRQ-05 Access states | partially delivered | AC-08 | Only the request in every state |
| Billing PRQ-17 Navigation and accessibility | partially delivered | AC-19 | Only this card and dialog |
| Communication PRQ-01, PRQ-03, PRQ-08 | partially delivered | AC-16, AC-17 | Only the early-access team alert |

Lesson disposition: `documentation/rules/ui-layer-rules.md` updated (FND-14), because a failure already shown on the surface needs no toast. No Rule change for FND-09: the global `* { border-color }` override (FND-09) is existing
behavior that the code base already works around with `!`.

## Pull Request CI

[PR 94](https://github.com/JohnPetros/scoops/pull/94), candidate `3d4b231862ba1cc47a8a13f9627bfe9233b4d0fa`: all 41 checks passed.

| Workflow | Result | Run |
| --- | --- | --- |
| Core CI | passed | https://github.com/JohnPetros/scoops/actions/runs/49028433422 |
| Server CI | passed | https://github.com/JohnPetros/scoops/actions/runs/49028433387 |
| Web CI | passed | https://github.com/JohnPetros/scoops/actions/runs/49028433402 |
| Validation CI | passed | https://github.com/JohnPetros/scoops/actions/runs/49028433406 |
| Email CI | passed | https://github.com/JohnPetros/scoops/actions/runs/49028433376 |

Changed-line coverage (lines / branches): Core 95.65% / 100%, Server 94.55% / 88.89%, Web 100% / 96.43%.
All coverage floors passed. Mutation score gate passed; Billing is temporarily excluded and rose from 95.68% to 95.83%.

## Continuation handoff

Delivery completed. Nothing is pending beyond merging the Pull Request.
