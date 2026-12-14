---
feature: "shared/feature-usage-analytics"
spec: ./spec.md
spec_revision: 7
plan: none
status: completed
updated_at: 2026-12-13
---

# Evaluation

Evaluation of Spec revision `6` against the current implementation.

Current result: `completed` under Spec revision 7. The PR #98 review cycle fixed FND-11 to FND-19, including the visit-before-guard defect (FND-18). The corrected candidate `f290253b` passed all Web CI checks (CI-03).

## Acceptance matrix

| Criterion | Evidence | Status |
| --- | --- | --- |
| AC-01 | EV-08, EV-18, EV-22 | passed |
| AC-02 | EV-03, EV-08, EV-18 | passed |
| AC-03 | EV-15, EV-16, EV-17 | passed |
| AC-04 | EV-17, EV-23 | passed |
| AC-05 | EV-22, EV-23 | passed |
| AC-06 | EV-15, EV-16 | passed |
| AC-07 | EV-15, EV-16, EV-17 | passed |
| AC-08 | EV-15, EV-16 | passed |
| AC-09 | EV-15, EV-16 | passed |
| AC-10 | EV-15, EV-17; indirect clauses per Spec revision 7 | passed |
| AC-11 | EV-16, EV-17 | passed |
| AC-12 | EV-09 | passed |
| AC-13 | EV-15, EV-17 | passed |
| AC-14 | EV-17, EV-22, EV-23; indirect clauses per Spec revision 7 | passed |
| AC-15 | EV-15, EV-17, EV-23 | passed |

## Automated and runtime evidence

| ID | Layer | Command or scenario | Result | Status |
| --- | --- | --- | --- | --- |
| EV-01 | Web tooling preflight | `pnpm --filter web check:playwright` before implementation | Playwright CLI 1.62.1 health check passed: one Chromium login-page test, including browser, dev-server, page-load, console, network, keyboard, and screenshot checks. Non-blocking pnpm workspace-field and Node color-environment warnings were printed. | passed |
| EV-02 | Core | Core code, architecture, type, complexity, and coverage gates for the shared telemetry contracts; 96 files/270 tests, statements 70.53%, branches 63.34%, functions 77.37%, lines 72.36% | Passed earlier on the integrated contract candidate; no Core files changed after this proof. | passed |
| EV-03 | Validation and Web static checks | Validation code, architecture, type, complexity; `pnpm --filter web check:types`, `pnpm --filter web check:code`, `pnpm --filter web check:architecture` | Validation gates passed. Latest Web type, code, and architecture checks passed; Biome reports 15 warnings and no errors. Architecture: 896 modules/3051 dependencies. | passed |
| EV-04 | Telemetry boundary | Enabled analytics route consumers through the real context, malformed consumer candidates, final transport filtering, retry and peer-tab cases | The integrated enabled-SDK route cases passed 8/8, including malformed consumer observations, retry and peer-tab invalidation. | passed |
| EV-05 | Web consumer behavior | Focused tests for onboarding, confirmation, product registration, stock slot/adjustment, and production dialog | 6 test files passed, 61/61 tests. Serialized broad coverage passed 574 tests; see EV-12. | passed |
| EV-06 | Web browser integration | `pnpm --filter web test:integration --workers=1` | Final serial run passed 243/243 tests in 17.5 minutes. This includes all four MV-03/MV-04 route-status cases after the owning route-transition UI was restored. Earlier blocked external-request failures remain resolved by the local 204 fixture. | passed |
| EV-07 | Enabled SDK browser integration | `SCOOPS_PLAYWRIGHT_ANALYTICS_FIXTURE=1 pnpm --filter web test:integration --grep analytics` | Latest candidate passed all 8 Chromium cases in 51.6 seconds with intercepted PostHog/Sentry and external egress blocked by the fixture. The retry case now waits for the attempt-2 event before asserting the shared `workflow_id`; that focused browser case also passed 1/1. | passed |
| EV-08 | Web build/configuration | `pnpm --filter web build` with PostHog absent/disabled in `dev` and enabled-invalid `stg`; enabled-valid behavior through the synthetic-`stg` Vite-serve fixture | Absent and explicitly disabled `dev` builds passed. Enabled-invalid `stg` rejected malformed `VITE_POSTHOG_API_HOST` before build/upload and named the setting only. Enabled-valid collection passes the intercepted Playwright serve fixture in EV-07. Revision 6 removes the deployed-enabled build/source-map upload from required evidence; existing Sentry gates remain unchanged. | passed |
| EV-09 | Documentation | Review `native-insights.md` against the Spec's event/filter and measurement limits | Event families, filters, seven-day funnel, duration guidance, Monday-start `America/Sao_Paulo` calendar settings, retention semantics, and measurement limits align with the Spec. No live insight is claimed. | passed |
| EV-10 | Repository integrity | `pnpm check:test-integrity`; `git diff --check` | Test-integrity passed (443 tracked test files, 9 changed); diff whitespace check passed. | passed |
| EV-11 | Web complexity | `pnpm --filter web check:complexity` | Integrated run passed: 0 warnings, 0 hard metric errors. Refactored identity handlers/storage, MRP production and stock telemetry helpers, browser-environment parsing, shared layout boundaries and order-confirmation formatting. No baseline or threshold was changed. | passed |
| EV-12 | Web unit coverage | `pnpm --filter web exec vitest run --coverage --passWithNoTests --testTimeout=15000 --maxWorkers=1` | Serialized rerun passed: 217 files, 574 tests. Coverage: statements 56.74%, branches 52.05%, functions 55.97%, lines 58.67%, all above configured floors. The initial parallel run had one scheduler teardown error (`window is not defined`); the isolated implicated file passed 4/4 and the serialized run did not reproduce it. | passed |
| EV-13 | Independent Implementation Review | Read-only review of Spec revision 5, integrated candidate, current evidence, and corrections | Initial review found an operational retry-accounting defect and stale Evaluation claims. The source defect is corrected and verified in EV-07; the evidence mismatch is reconciled in this Evaluation. A refreshed review found no telemetry contract or retry-accounting defect and corrected the FND-07 handoff wording. | passed |
| EV-14 | Independent Spec Amendment Review | Read-only review of Spec revision 6 validation-scope amendment | Confirmed AC-02 remains covered: absent/disabled and malformed-enabled cases are build-checked, enabled-valid collection is exercised through intercepted synthetic-`stg` Vite serve, and the Sentry gate is preserved without requiring its build-only upload plugin. | passed |
| EV-15 | Web consumer behavior (2026-12-13) | `NODE_OPTIONS=--no-experimental-webstorage pnpm exec vitest run` on the onboarding, confirmation, product-registration, stock-adjustment, stock-slot and production-dialog owning tests | 8 files, 112/112 tests passed on current `main`. The Node 26 storage flag is a local runtime workaround; CI uses Node 22. | passed |
| EV-16 | Web owning route suites (2026-12-13) | `pnpm exec playwright test` on the onboarding, onboarding-confirmation, login, account, products, new-product, product-stock and product-recipe page suites | 80/80 passed in 6.0 minutes in the normal non-exporting mode. The complete Web suite is left to PR CI. | passed |
| EV-17 | Enabled SDK browser integration (2026-12-13) | `SCOOPS_PLAYWRIGHT_ANALYTICS_FIXTURE=1 pnpm exec playwright test --grep analytics` | Failed first: the web server could not start (FND-08). After the fix, 11/11 passed. These are the 3 enabled-SDK cases plus 8 unrelated Dashboard cases that match the title filter. The SDK cases cover sanitized transport, malformed consumer rejection, `$identify` linkage, retried completion without a repeated business request, and peer-tab suspension. The earlier EV-07 "8/8" count also included title matches; the delivered SDK case set is unchanged. | passed |
| EV-18 | Web build/configuration and static checks (2026-12-13) | `pnpm build` with absent `dev` configuration; `pnpm build` in `stg` with enabled analytics and a malformed `VITE_POSTHOG_API_HOST`; `check:types`, `check:lint`, `check:architecture`, `check:complexity`; `biome check apps/web/vite.config.ts`; `git diff --check` | The absent `dev` build passed. The enabled-invalid `stg` build failed before bundling with `Invalid browser build configuration: VITE_POSTHOG_API_HOST.` (setting name only). Types passed. Lint: 0 errors, 19 pre-existing warnings. Architecture: no violations (1314 modules). Complexity: PASS. The changed config file is clean. | passed |
| EV-19 | Repository integrity (2026-12-13) | `pnpm check:test-integrity` | Failed with one error, on `apps/server/src/shared/database/tests/seed-env.test.ts` (FND-09). No analytics test is flagged. | failed |
| EV-20 | Added analytics browser cases (2026-12-13) | `SCOOPS_PLAYWRIGHT_ANALYTICS_FIXTURE=1 pnpm exec playwright test tests/mrp/pages/products.page.test.ts tests/mrp/pages/new-product.page.test.ts --grep analytics`; `pnpm exec playwright test tests/mrp/pages/products.page.test.ts` | Enabled SDK: 6/6 passed, including three new Products page cases. (1) A hash change emits no second `products` visit, a reload emits exactly one more (AC-05). (2) An Operator redirected away from `/users` gets an identified session but no `users` visit (AC-05 denied redirect). (3) After sign-out from Account and an Operator sign-in, no later event carries the Manager ID as `distinct_id` or `$anon_distinct_id` or carries the `manager` role. The next `$identify` and visit use the Operator ID and role (AC-04). Normal mode: 8/8 passed, including a new case that records every outgoing request on the Products page and asserts that none goes to a PostHog host. With no configured host the SDK would default to a PostHog domain, so this case would catch broken isolation (AC-01). The first version only counted the fixture's fake host and was vacuous; the reviewer re-check caught it and it was replaced. Added after the Implementation Reviewer found AC-01, AC-04 and AC-05 were not directly asserted. | stale |
| EV-21 | Independent Implementation Review (2026-12-13) | Read-only review of the resumed revision-6 candidate (`main` at `70e60f7a` plus the FND-08 fix), then a re-check of the EV-20 cases | The first pass found AC-04 and AC-05 marked passed without direct proof and AC-01 only indirectly proven. The re-check found the first no-export case vacuous; it was replaced. No production defect and no contract drift found. | passed |
| EV-22 | Normal-mode route suites (Spec revision 7) | `PLAYWRIGHT_PORT=4011 pnpm exec playwright test` on the onboarding, onboarding-confirmation, login, account, products, new-product, product-stock, product-recipe and `tests/shared` suites | 96/96 passed. The normal web server now receives enabled fake PostHog settings in `dev` mode. The no-export case records every outgoing request, proves requests occurred, and asserts none reached `posthog.invalid` or any `posthog` host, so a broken dev/test guard would fail it (FND-13). | passed |
| EV-23 | Enabled-SDK suites (Spec revision 7) | `SCOOPS_PLAYWRIGHT_ANALYTICS_FIXTURE=1 PLAYWRIGHT_PORT=4011 pnpm exec playwright test` on the account, products and new-product suites | 46/46 passed after the FND-18 fix. New or rewritten cases: an in-app sign-out followed by an Operator form sign-in, with a different `$anon_distinct_id` and no Manager ID or role (FND-11); failed remote sign-out; session expiry; role refresh through the account name save with the same user; filter and search updates with no new visit; and an in-app revisit counted once. Establishment change without signing in again is not reachable through an in-app path; only the role refresh is proven. | passed |
| EV-24 | Static checks (Spec revision 7) | `tsc --noEmit`, dependency-cruiser, `check:complexity`, `biome check` on the changed files, `pnpm check:test-integrity` | Types pass. No dependency violations (1314 modules). Complexity: PASS. The changed files are lint-clean; unrelated pre-existing format errors in other test files are outside this scope. Test integrity reports only FND-09. | passed |
| EV-25 | Independent Implementation Review (Spec revision 7) | Read-only review of the review-cycle diff: the FND-18 fix, the normal-mode configuration, new and rewritten tests, and the Evaluation | No blocker. The fix handles first load, hash and search changes, revisits, auth that resolves after the route, and guarded redirects. The new tests are non-vacuous. Two low notes: a navigation that fails but settles `idle` on a listed path might count as a visit (inference, untested, accepted); and establishment change without signing in again was added to the Spec's list of indirect clauses. | passed |
| EV-26 | Widget-boundary coverage of the FND-18 fix | `vitest run src/ui/shared/widgets/layouts/root-layout/application-providers/tests/application-providers.test.tsx --coverage` | 4/4 passed. The test renders the real `ApplicationProviders`, auth and analytics contexts with a real TanStack memory router. A guard-pending navigation records no visit until it resolves; a resolved destination records exactly one visit, with none on search change or invalidation; a non-feature route or anonymous visitor records none. Changed lines and both new branches are covered (file: lines 97.56%, branches 90%). This answers CI-02. | passed |

## Manual evidence

No manual journey is required by revision 6. The acceptance contract uses allowed consumer tests and intercepted browser SDK transport; it excludes staging project access and remote reporting proof.

## Visual evidence

No visible UI change or design reference is in scope. Fresh implementation screenshots and a Visual Reviewer are not required unless a later in-scope correction affects rendered appearance.

| ID | Type | Surface and state | Viewport | Reference | Implementation | Differences | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |

## Rule and documentation compliance

| Authority | Reference | Result | Notes |
| --- | --- | --- | --- |
| SDD and scope | `documentation/sdd.md`, feature Spec revision 6, GitHub Issue #51 | aligned | Issue is open; Spec retains source traceability and approved amendments. |
| Architecture and ownership | `documentation/architecture.md`, `documentation/modules.md` | aligned | Existing PostHog shared-provision addition is present in the pre-existing worktree diff; Identity/MRP remain owners of workflow facts. |
| Product behavior | Identity and MRP PRDs | aligned | Measurement remains partial; all PRQ Implemented checkboxes are preserved. |
| UI and validation rules | Code Conventions, UI Layer, Web App Routing, Widget Testing, Core Package, Provision Layer, Validation Package rules | aligned | Selected from the Spec's declared layers and checked against actual repository paths. |
| Design and tooling | `documentation/design.md`, `documentation/tooling.md` | aligned | No visual redesign; use pnpm workspace commands and current test-ownership boundaries. |
| Shared worktree | `git status --short --branch` at kickoff | reconciled | Numerous unrelated user edits and untracked feature/history/template files predate implementation; preserve them and scope changes to this Spec. |

## Findings

| ID | Classification | Source | Affected evidence | Status | Resolution |
| --- | --- | --- | --- | --- | --- |
| FND-01 | complexity gate | Web CodeMultiVitals check | EV-11 | resolved | Refactored the flagged identity, MRP, environment, shared layout, and PDV functions until the integrated check passed with 0 warnings and 0 errors. No baseline or threshold changes. |
| FND-02 | browser fixture behavior | Automatic analytics egress fixture | EV-06 | resolved | Replaced `route.abort('blockedbyclient')` with a local 204 response for denied external egress. Previously noisy clean-console assertions now pass across the full suite. No external request is sent. |
| FND-03 | test-runner / coverage | Parallel Vitest teardown | EV-12 | resolved | The isolated dialog suite passed 4/4 and the serialized full coverage run passed 217 files/574 tests with all configured floors met; the parallel-only unhandled scheduler error did not recur. |
| FND-04 | validation scope | Deployed-enabled Web build/source-map upload proof | EV-08 | resolved | Revision 6, directed by the user, removes this build/upload from required evidence. Enabled-valid collection is covered by the intercepted synthetic-`stg` Vite-serve case in EV-07; malformed enabled configuration remains build-tested and the Sentry gate is unchanged. |
| FND-05 | workflow telemetry correctness | Independent Implementation Reviewer; operational completion lifecycle | EV-05, EV-07 | resolved | Removed immediate workflow closure on operational completion. Added a consumer-boundary browser scenario that records two successful attempts on one occurrence; EV-07 passes 8/8 and confirms attempt 1 then 2 with the same `workflow_id`. The reviewer verified the correction. |
| FND-06 | evidence lifecycle | Independent Implementation Reviewer | Evaluation, EV-02–EV-10 | resolved | Reconciled the kickoff-only Evaluation with the current implementation, checks, failures, stale proofs, and handoff. |
| FND-07 | unrelated integration failure | Route-transition-feedback browser cases | EV-06 | resolved | Restored the route-status card and 96×96 artwork in the owning shared UI. The focused route suite passed 11/11 and the full Web integration suite passed 243/243, including both viewports and reduced motion. |
| FND-08 | browser fixture behavior | Opt-in analytics Vite consumer transform | EV-07, EV-17 | resolved | The test-only transform matched `root-layout/index.tsx`, but the Toaster now lives in `root-document/root-body/index.tsx`, so the dev server failed with "The opt-in analytics test consumer import could not be added." The transform now targets the root body, with the corrected relative fixture import. EV-07 is superseded by EV-17. No production code changed. |
| FND-09 | pre-existing, unrelated | `pnpm check:test-integrity` | EV-19 | accepted_non_blocking | `seed-env.test.ts` is a direct test of an unlisted server boundary. It was introduced in `8407bd2e` (2026-12-12) and is outside this delivery's scope. It may fail repository CI until its owner resolves it. |
| FND-10 | evidence coverage | Independent Implementation Reviewer | AC-01, AC-04, AC-05, AC-10, AC-14, AC-15 | superseded | AC-01, AC-04 and AC-05 lacked direct proof and are now covered by EV-20. Some clauses remain proven only indirectly, because the analytics context and provider are indirect test boundaries under test integrity: failed remote sign-out and session expiry (AC-04); dropping a late response from an obsolete identity, StrictMode replay and unmount cleanup (AC-10, AC-14); the cross-tab resumption detail beyond EV-17's peer suspension and fresh-auth resumption (AC-15); role or establishment refresh without signing in again (AC-04); an in-app revisit, preload and filter or search updates (AC-05, which proves revisit through reload and no-visit through a hash change); and deployed settings mistakenly supplied in dev or test mode (AC-01, which rests on the provider's mode guard). The code paths exist in the provider; no defect was found. Superseded by Spec revision 7 (FND-12) and the added browser cases. |

## Delivery disposition

Recorded at local closure preflight on 2026-12-13. Each requirement is mapped through its FRs and ACs to current evidence. The Spec measures existing behavior; it does not implement these PRQs.

| Source requirement | FR/AC | Disposition |
| --- | --- | --- |
| Issue #51, as amended in the Spec | FR-01–FR-13; AC-01–AC-15 | Fully delivered for browser measurement and setup guidance. Live ingestion and configured insights were deferred by revisions 5 and 6. |
| Identity PRQ-01, PRQ-02, PRQ-04, PRQ-14 | FR-02, FR-04, FR-13; AC-03, AC-04, AC-06, AC-15 | Partially delivered: activation and friction measurement only. PRD checkboxes are unchanged. |
| MRP PRQ-01, PRQ-03, PRQ-04, PRQ-07 | FR-03, FR-05–FR-08; AC-05, AC-07–AC-09 | Partially delivered: observation of the existing workflows only. PRD checkboxes are unchanged. |

Structural check: `pnpm check:spec-implementation` is not applicable. The Spec has no Path map and the Evaluation declares `plan: none`.
| FND-11 | test defect | [PR #98 review](https://github.com/JohnPetros/scoops/pull/98#discussion_r4905346040) | EV-20 | resolved | The sign-out case reloads the page, and memory-only SDK persistence drops the Manager identity on its own, so it cannot detect a missing anonymous-ID rotation. Sign in as the Operator in-app and compare `$anon_distinct_id`. |
| FND-12 | evidence coverage | [PR #98 review](https://github.com/JohnPetros/scoops/pull/98#discussion_r4905346272) | AC-04, AC-05, AC-10, AC-14, AC-15 | resolved | Several contracted clauses lacked direct proof. Q3 A: add browser cases for failed sign-out, expiry, role refresh, filter updates and an in-app revisit; Spec revision 7 accepts indirect proof for obsolete-generation drop, StrictMode replay and unmount cleanup. |
| FND-13 | test defect | [PR #98 review](https://github.com/JohnPetros/scoops/pull/98#discussion_r4905346479) | EV-20 | resolved | Normal mode set no PostHog settings, so the no-export case could not catch a broken dev/test guard. Supply enabled fake settings in normal mode and assert that nothing reaches the host. |
| FND-14 | evidence format | [PR #98 review](https://github.com/JohnPetros/scoops/pull/98#discussion_r4905346765) | EV-20 | resolved | The EV-20 row had no Status cell; it now has one. |
| FND-15 | evidence format | [PR #98 review](https://github.com/JohnPetros/scoops/pull/98#discussion_r4905347135) | FND-09, FND-10 | resolved | Statuses now use template values: FND-09 `accepted_non_blocking`, FND-10 `superseded`. |
| FND-16 | evidence traceability | [PR #98 review](https://github.com/JohnPetros/scoops/pull/98#discussion_r4905347480) | EV-21 | resolved | The independent review and re-check are now recorded as EV-21. |
| FND-17 | code convention | [PR #98 review](https://github.com/JohnPetros/scoops/pull/98#discussion_r4905347836) | EV-20 | resolved | The two new test helpers are arrow constants; Code Conventions require `function` declarations. |
| FND-18 | product defect (in contract) | EV-23 session-expiry case | AC-04, AC-05 | resolved | Visits were recorded from the requested router location, which advances before `beforeLoad` route guards run. After session expiry, a sidebar click recorded a `products` visit under the Manager's identity before the redirect to login. The analytics context now records visits only from the router's `resolvedLocation` while its status is `idle`. Verified by EV-22 and EV-23. |
| FND-19 | CI coverage gate | CI-02 | EV-26 | resolved | The FND-18 lines had no Vitest coverage. Added a permitted widget-boundary test under the root layout's `ApplicationProviders`; no test policy change. |
| CI-03 | Web CI (all 11 checks, including Web widget tests and changed-lines coverage) | `f290253b` | Passed. | [run 49150032015](https://github.com/JohnPetros/balcato/actions/runs/49150032015) |

## Lessons learned

- No durable implementation lesson identified at kickoff.

## PR CI quality gate

| ID | Workflow | Head SHA | Result | Run |
| --- | --- | --- | --- | --- |
| CI-01 | Web CI (Web, code, architecture, types, widget tests, route tests 1–4, build, Complexity) | `4df214b8` | All 11 checks passed. This includes the complete Web route suite and the coverage floors. Core and Server CI do not apply: no Core or Server files changed. | [run 49142056536](https://github.com/JohnPetros/scoops/actions/runs/49142056536) |
| CI-02 | Web CI | `f2bf252d` | Failed: Web widget tests changed-lines coverage was 0/4 lines and 0/4 branches for the FND-18 change, because only browser tests exercised it. Corrected by EV-26. | [run 49148296567](https://github.com/JohnPetros/balcato/actions/runs/49148296567) |

## Continuation handoff

- **Branch/candidate:** `chore/feature-usage-analytics-closure` from `main` at `70e60f7a`. Uncommitted: `apps/web/vite.config.ts` (FND-08 fixture fix), `apps/web/tests/mrp/pages/products.page.test.ts` (EV-20 cases) and this Evaluation.
- **Progress:** All 15 acceptance criteria have current evidence (EV-15 to EV-18, plus EV-03, EV-08 and EV-09). `plan: none` applies.
- **Unfinished:** `conclude-spec`: PR, complete PR CI including the full Web suite, and closure of Issue #51.
- **Blockers:** None for this Spec. FND-09 is a pre-existing, unrelated test-integrity error that may fail repository CI.
- **Next useful action:** Run `conclude-spec`.

## History

| Date/Time | Event |
| --- | --- |
| 2026-10-05 | Opened Spec revision 5 for implementation and recorded the required pre-implementation Playwright CLI preflight. |
| 2026-10-06 | Implemented the telemetry contracts, adapter/context and owning Identity/MRP observations; recorded current integrated checks and blockers. |

| 2026-10-06 | Resolved FND-07 after the route-status card/artwork regression was fixed; the focused route suite passed 11/11 and the full serial Web integration suite passed 243/243. |
| 2026-12-13 | Resumed with `plan: none`; fixed the opt-in fixture transform (FND-08); refreshed consumer, route, enabled-SDK, build and static evidence on current `main`. |
| 2026-12-13 | Added EV-20 browser cases after the Implementation Review. The re-check found the first no-export case vacuous; it was replaced. Evaluation set to `ready`. |
| 2026-12-13 | Candidate Web CI passed on PR #98 (`4df214b8`). Delivery closed. |
| 2026-12-13 | Reopened for the PR #98 review cycle (FND-11 to FND-17) and Spec revision 7. |
| 2026-12-13 | Fixed FND-11 to FND-18 and recorded EV-22 to EV-24 under Spec revision 7. |
| 2026-12-13 | Implementation review of the review cycle passed (EV-25). Evaluation set to `ready`. |
| 2026-12-13 | CI-02 failed the changed-lines coverage gate; covered through a widget-boundary test (FND-19, EV-26). |
| 2026-12-13 | CI-03 passed on `f290253b`. Evaluation and Spec set to `completed`. |
