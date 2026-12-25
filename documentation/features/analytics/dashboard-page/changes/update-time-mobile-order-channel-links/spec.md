---
title: Dashboard update time, mobile order and channel links
status: completed
revision: 1
source:
  type: issue
  ref: https://github.com/JohnPetros/balcato/issues/122
scope:
  - apps/web (Analytics module, Dashboard page)
last_updated_at: 2026-12-25
---

# Dashboard update time, mobile order and channel links

**Outcome:** delivered in pull request [127](https://github.com/JohnPetros/balcato/pull/127). The
header shows the last successful update in the establishment timezone, narrow screens show stock
before the chart, and existing channels link to the sales-channel page. Evidence:
[evaluation.md](./evaluation.md).

## 1. Context and scope

**Objective:** a Manager can trust the update time in the Dashboard header, sees urgent stock
before the sales chart on a narrow screen, and can open the sales-channel page from a channel
that still exists.

**Baseline and gap:** the Dashboard was delivered by the concluded
[Dashboard Spec](../../spec.md). Three behaviors differ from the PRD today:

- The header formats the update time without a timezone, so it uses the timezone of the device.
  Without sales data it says `Atualizado agora` with a green check, both during the first load
  and after that load fails.
- Below `1024px` the CSS order places the sales chart before `Estoque agora`. Commit `da36cc58`
  introduced this.
- The channel list renders every channel name as plain text. Only the arrow in the card header
  opens the sales-channel page.

The server needs no change. The sales response already carries the establishment timezone
(`selected.timeZone`), the update time (`updatedAt`) and, for each channel, `currentId`, which is
`null` when the channel no longer exists.

**Depth:** compact. One page of one application changes, with stable contracts and no
persistence, permission or API impact.

**Scope:** the update-time line of the header, the visual order of the cards below `1024px`, and
the channel names of the `Canais de venda` card.

**Exclusions:**

- The outdated-data warnings of sales and stock do not show the last update time, which PRQ-08
  requires. This is a separate gap, to be tracked in its own issue. The header still shows the
  sales time while the sales warning is visible.
- After the establishment timezone changes, cached sales data may keep the previous timezone until
  the next refetch (stale after 5 minutes).
- The keyboard and screen-reader order of the cards does not change; only the visual order does.
- The desktop card layout does not change, although it differs from the frame (see the Design
  Contract).
- Estimated margin ([issue 121](https://github.com/JohnPetros/balcato/issues/121)) and Dashboard
  usage events ([issue 123](https://github.com/JohnPetros/balcato/issues/123)).

**Resolved decisions and accepted assumptions** (confirmed by the user on 2026-12-25, except where
marked as an interpretation):

- While sales load for the first time, including for a period that is not loaded yet, the header
  shows a gray placeholder. After that load fails it shows `Ainda não atualizado` without the green
  check. The header keeps its height in every state.
- Interpretation of that rule, not discussed separately: a first load paused because the device is
  offline also shows `Ainda não atualizado`, because nothing is loading and nothing has loaded.
- A refresh that fails after a success keeps the last successful time.
- The time reads `Atualizado hoje às 10:00`, and shows the date instead of `hoje` on other days.
  A page left open past midnight may keep `hoje` until it renders again.
- A channel link opens the complete sales-channel page without a filter. The Dashboard shows the
  name recorded with the order, and a renamed channel would produce an empty filtered list.
- Active and inactive channels are linked, because both still exist. Deleted channels and
  `Sem canal` are plain text. Only the name is the link.
- "Narrow" means below the `lg` breakpoint (`1024px`), where the page already switches layout.

| Source requirement | Coverage | Boundary |
| --- | --- | --- |
| Issue 122, header time | full | Timezone, wording and states before the first success |
| Issue 122, narrow order | full | Visual order in every card state |
| Issue 122, channel links | full | Existing, deleted and `Sem canal` channels |
| PRQ-01 | partial | Only "displays the last successful update time in the establishment timezone" |
| PRQ-06 | partial | Only the channel destination |
| PRQ-08 | partial | Only the narrow order and the header during first load, first-load failure and failed refresh |

## 2. Behavior Contract

| ID | PRQ/source coverage | Required behavior |
| --- | --- | --- |
| FR-01 | PRQ-01, issue 122 | The header shows the last successful sales update for the selected period, in the timezone of the establishment and never of the device. |
| FR-02 | PRQ-01, issue 122 | The time reads `Atualizado hoje às HH:mm` when the update happened on the current local day of the establishment, and `Atualizado em <dia> de <mês>. às HH:mm` on any other day. |
| FR-03 | PRQ-08, issue 122 | The header claims no update before sales data has loaded successfully for the selected period: a placeholder while loading, `Ainda não atualizado` otherwise, both without the green check. |
| FR-04 | PRQ-08 | A failed refresh keeps the last successful time in the header. |
| FR-05 | PRQ-08, issue 122 | Below `1024px`, `Estoque agora` appears after the summary and cancellation information and before the sales chart, whatever the state of either card. |
| FR-06 | Accepted decision | From `1024px` up, the card order stays as it is today. |
| FR-07 | PRQ-06, issue 122 | The name of a channel that still exists opens the sales-channel page without filters, by pointer and by keyboard. |
| FR-08 | PRQ-06, issue 122 | A deleted channel and `Sem canal` stay readable as plain text, without a link. |

| ID | FR coverage | Requirement | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | FR-01, FR-02 | Establishment timezone | Establishment in `America/Sao_Paulo`, device in `Asia/Tokyo`, sales updated at `2026-09-13T13:00Z`, same day | The Dashboard loads | The header reads `Atualizado hoje às 10:00` with the green check | Hook, component and route tests; MV-01 |
| AC-02 | FR-01, FR-02 | Day boundary | Sales updated at `2026-09-13T01:00Z`; now is `2026-09-13T13:00Z`; establishment in `America/Sao_Paulo` | The header renders | It reads `Atualizado em 12 de set. às 22:00`, although the UTC day is the same | Hook test |
| AC-03 | FR-03 | First load | Sales for the selected period have never loaded | The request is pending | The header shows the placeholder, with no text starting with `Atualizado` and no green check. The existing `Carregando vendas` status remains the only announcement for sales. The header height is the same as in the updated state | Hook, component, page and route tests; MV-02 |
| AC-04 | FR-03 | First-load failure and recovery | The first sales request fails | The error card appears, then the Manager retries with success | The header reads `Ainda não atualizado` without the green check, shows the placeholder during the retry, then the update time. The header height does not change | Hook, component and route tests; MV-02 |
| AC-05 | FR-04 | Failed refresh | Sales have loaded | A refresh fails | The header keeps the last successful time and the outdated-data warning is visible | Hook and route tests |
| AC-06 | FR-03 | Period not loaded yet | One period has loaded | The Manager selects a period without data and its request is pending | The header shows the placeholder, not the time of the previous period | Route test |
| AC-07 | FR-05 | Narrow order | Sales and stock have loaded | The viewport is 390, 320 or 1023 px wide | From top to bottom: summary, cancellations, `Estoque agora`, `Evolução das vendas` | Route test; MV-02 |
| AC-08 | FR-05 | Narrow order in other states | At 390 px: both loading; stock failed; stock outdated; no sales in the period | The page renders | The stock card, in that state, is above the sales chart, its placeholder or the no-sales card | Route test |
| AC-09 | FR-06 | Wide order | Sales and stock have loaded | The viewport is 1024 px wide or more | `Evolução das vendas` stays above `Estoque agora` | Route test; MV-02 |
| AC-10 | FR-07 | Existing channel | A channel with a non-null `currentId` | The Manager activates its name with a click or `Enter` | The sales-channel page opens at `/sales-channels` without search parameters | Component and route tests; MV-03 |
| AC-11 | FR-08 | Channel without destination | A deleted channel and `Sem canal`, both with `currentId` null | The card renders | Name, sales, share, orders and ticket are readable, and neither name is a link | Component test; MV-03 |
| AC-12 | FR-01, FR-03, FR-07 | Narrow and accessible | The page is 320 px wide and an existing channel has a long unbroken name (up to 120 characters) | The Manager reads and tabs through the page | There is no horizontal page scroll, the amount of that channel stays completely inside its card, and the channel link shows the standard focus outline | Route test; MV-02, MV-03 |

### Design Contract

**Source:** Doop canvas `Balcato`, page `📈 Analytics`. All frames were visually inspected.

| Frame (page `📈 Analytics`) | Route/surface/state | Viewport | Required visible inventory | Interaction/state coverage | Ambiguities or exclusions | Tokens/components | Validation target |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Analytics / Dashboard / Desktop` | `/dashboard`, sales and stock loaded | 1481 × 1232 | Under the title, a green check and `Atualizado hoje às 19:24`. `Canais de venda` with name, value, share, bar, orders and ticket | Updated header; channel names at rest | Two-column cards are not adopted. Names have no drawn link state | `Icon`, `Anchor` | AC-01, AC-09, AC-10, MV-01, MV-02, MV-03 |
| `Analytics / Dashboard / Mobile` | `/dashboard`, sales and stock loaded | 390 × 2222 | From top to bottom: header, summary, cancellations, `Estoque agora`, `Evolução das vendas`, `Mais vendidos por valor`, `Canais de venda` | Narrow order; updated header | Margin content belongs to issue 121 | `Icon`, `Anchor` | AC-07, MV-02, MV-03 |
| `Analytics / Dashboard / 320 px / Mobile` | `/dashboard`, sales and stock loaded | 320 × 2222 | Same order as 390 px, with names and amounts on one row | Smallest width | Overlapping KPI labels are outside this change | `Icon`, `Anchor` | AC-07, AC-12, MV-02 |
| `Analytics / Dashboard / States / Desktop` | Sales and stock state cards | 1481 × 1494 | Sales failure, outdated sales and stock, no sales, loading | Confirms that a failure of one source leaves the other visible | A catalog of cards, not a page layout. The time in the outdated cards is excluded | None changed | AC-04, AC-05, AC-08 |
| `Analytics / Dashboard / Header / loading / Desktop` | Header, first sales load | 1214 × 146 | A 150 × 12 bar in place of the update line. The title, controls and period strip do not move | Loading | The refresh button and the period strip keep their current behavior | `Skeleton`, `bg-border` | AC-03, AC-06, MV-02 |
| `Analytics / Dashboard / Header / never updated / Desktop` | Header, first load failed | 1214 × 146 | `Ainda não atualizado`, without icon, on the same line | Never updated | The cause and the retry are in the sales error card below | `text-muted-foreground` | AC-04, MV-02 |
| `Analytics / Dashboard / Header / loading / Mobile` | Header, first sales load | 390 × 202 | Same bar and position as desktop | Loading | Same as desktop | `Skeleton`, `bg-border` | AC-03, AC-06, MV-02 |
| `Analytics / Dashboard / Header / never updated / Mobile` | Header, first load failed | 390 × 202 | Same text and position as desktop | Never updated | Same as desktop | `text-muted-foreground` | AC-04, MV-02 |

**Provenance** (Doop `updatedAt`, 2026-12-25 UTC). A later change to a frame is a Design Contract
change. The first four frames were also edited that day for issue 121.

| Frame | `updatedAt` |
| --- | --- |
| `Analytics / Dashboard / Desktop` | 19:57:12.751Z |
| `Analytics / Dashboard / Mobile` | 19:57:13.723Z |
| `Analytics / Dashboard / 320 px / Mobile` | 19:57:14.497Z |
| `Analytics / Dashboard / States / Desktop` | 19:57:14.855Z |
| `Analytics / Dashboard / Header / loading / Desktop` | 20:01:45.502Z |
| `Analytics / Dashboard / Header / never updated / Desktop` | 20:01:41.295Z |
| `Analytics / Dashboard / Header / loading / Mobile` | 20:01:41.644Z |
| `Analytics / Dashboard / Header / never updated / Mobile` | 19:59:13.268Z |

**Header states and tokens**

| State | Header line | Tokens and components |
| --- | --- | --- |
| Updated | Green `circle-check` icon, then the time | Existing `Icon`, `text-success`, `text-xs`, `text-muted-foreground` |
| Loading | One rounded bar, without icon or text, in the space of the line | Shared `Skeleton` with the border color (`bg-border`), hidden from assistive technology |
| Never updated | `Ainda não atualizado`, without icon | `text-xs`, `text-muted-foreground` |

The default `Skeleton` color (`#F9FAFB`) is almost the page background (`#F7F7F8`), so it would be
invisible in the header, which is outside a card. The frames use the border color for this reason.

**Responsive behavior:** below `1024px` the cards stack as summary, cancellations, stock, chart,
products and channels. `320px` is the smallest supported width. The header line does not change
between widths. The title and the period controls are stacked below `768px` and share a row from
`768px` up, so that a dated line fits and the header keeps its height. No frame is drawn between
`640px` and `767px`.

**Channel links:** the frames show a name at rest. The link keeps that appearance and adds the
existing hover color of the product ranking links and the global focus outline.

**Allowed deviations**

- On desktop the frames place chart and stock, and products and channels, side by side. The page
  stacks them since `da36cc58`. This delivery keeps the page as it is.
- The page and the frames differ in the controls of the header (for example, the page shows the
  text `Atualizar`) and in other parts of the page. Only the update-time line, the narrow order and
  the channel names are compared.

**Supplemental coverage not drawn:** a `Atualizado em 12 de set. às 22:00` frame is not needed. It
is the "Updated" state with other text, and AC-02 checks it.

## 3. Technical Contract

### apps/web

#### UI

`DashboardPage` stays the composition boundary, and the existing sales query stays the only source
of the header state. No request, query key, cache policy or route changes.

- **Update-time line:** it becomes a child widget of the page, because it now owns derived state.
  The colocated hook derives one of three states from the sales data and its first-load flag:
  updated, when data exists; loading, when there is no data and the first load is running; and
  never updated in every other case, which includes a failure and a request paused offline.
- **Time and day:** both come from the shared `useFormatDate` with `timeZone` set to
  `selected.timeZone` of the same response. "Today" compares the local date of `updatedAt` with the
  local date of the current instant, both in that timezone. Date and time are formatted separately and
  joined by `às`, because one combined call returns `12 de set., 22:00`. Comparing device or UTC dates is wrong.
- **Lifecycle:** the day is evaluated on render, without a timer. The text depends on client-fetched
  data, so the server renders the loading state and hydration has no time to disagree on.
- **Retry of a failed first load:** TanStack Query returns such a query to `pending`, so the header
  and the cards show their placeholders together.
- **Card order:** only the narrow `order-*` utilities change. Every rendering branch of the stock
  card comes before every branch of the sales chart card. The `lg:` utilities and the DOM order stay.
- **Channel names:** a non-null `currentId` renders the shared `Anchor` with the `salesChannels`
  route and no `search`. A null value renders text. This is the pattern of the product ranking.
  Long names must not push the amounts out of the card. The same edit aligns this file with the UI
  Rules: it exports `ChannelPerformanceProps` and uses the shared `useFormatCurrency` instead of its
  local formatter. The shared formatter takes reais, not cents. The amounts shown do not change, and
  the component test asserts one exact amount.

#### Routes

Navigation uses the existing `ROUTES.salesChannels`. Its search contract does not change.

### Path map

#### apps/web

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/index.tsx` | Modify | FR-01, FR-03, FR-04, FR-05, FR-06, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09 | Compose the update-time widget and change the narrow order |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-update-status/index.tsx` | Create | FR-01, FR-02, FR-03, FR-04, AC-01, AC-03, AC-04, AC-12 | Render the three header states |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-update-status/use-dashboard-update-status.ts` | Create | FR-01, FR-02, FR-03, FR-04, AC-01, AC-02, AC-03, AC-04, AC-05, AC-06 | Derive the state and the text in the establishment timezone |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-update-status/tests/dashboard-update-status.test.tsx` | Create | AC-01, AC-03, AC-04 | Component test with the hook mocked |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-update-status/tests/use-dashboard-update-status.test.ts` | Create | FR-04, AC-01, AC-02, AC-03, AC-04, AC-05 | Timezone, day boundary and state derivation |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/channel-performance/index.tsx` | Modify | FR-07, FR-08, AC-10, AC-11, AC-12 | Link the names of existing channels |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/channel-performance/tests/channel-performance.test.tsx` | Modify | AC-10, AC-11 | Replace the empty test file with behavior tests |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/tests/dashboard-page.test.tsx` | Modify | AC-03 | Header during the first load, in the page composition |
| `apps/web/tests/analytics/pages/dashboard.page.test.ts` | Modify | AC-01, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-12 | Route coverage; replaces the assertion that expects the device timezone |
| `apps/web/tests/fixtures/analytics-module-fixture.ts` | Modify | AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-10, AC-12 | Existing, deleted and long-named channels; held and failing responses. The default response stays compatible with its other consumer, the route transition test |
| `apps/web/tests/playwright.ts` | Modify | AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-10, AC-12 | Registers the analytics fixture, so the route test takes its helpers from the shared factory |

The Doop frames listed in the Design Contract were drawn during authoring and are not repository
files.

### Decisions

| Decision | Chosen approach | Alternative | Reason and accepted trade-off |
| --- | --- | --- | --- |
| Narrow order | CSS order only | Reorder the DOM | Desktop stays unchanged. Keyboard and screen-reader users still reach the chart before stock on narrow screens |
| Channel destination | Unfiltered page | Filter by the recorded name | A renamed channel would give an empty list |
| Source of the timezone | `selected.timeZone` of the sales response | Establishment settings query | Time and timezone come from one response, with no extra request. A timezone change appears after the next refetch |

## 4. Verification Contract

| Acceptance | Checker and permitted boundary | Expected assertion | Evidence target |
| --- | --- | --- | --- |
| AC-01 to AC-05 | `use-dashboard-update-status.test.ts`, with a fixed current time | Exact texts for the listed instants, unchanged by a different device timezone. State for each input: first load running; first load failed; request paused offline (no data, not loading); data present, including after a failed refresh | `evaluation.md` |
| AC-01, AC-03, AC-04 | `dashboard-update-status.test.tsx` | Text for each state; the check icon only in the updated state | `evaluation.md` |
| AC-03 | `dashboard-page.test.tsx` | No text starting with `Atualizado` during the first load; one `Carregando vendas` status | `evaluation.md` |
| AC-10, AC-11 | `channel-performance.test.tsx` | Link with the channel name for a non-null `currentId`; plain text for a deleted channel and `Sem canal` | `evaluation.md` |
| AC-01, AC-03 to AC-10, AC-12 | `dashboard.page.test.ts`, with mocked transport, `timezoneId: 'Asia/Tokyo'` and a fixed clock | Header text per state; vertical positions of the cards from their bounding boxes; header height equal in the three states; final URL; at 320 px, page width, the amount's box inside the card, and a visible outline on the focused link | `evaluation.md` |
| AC-01 | MV-01 | Real server, device and establishment in different timezones | `evaluation.md` |
| AC-03, AC-04, AC-07, AC-09, AC-12 | MV-02 | Order and header compared with the frames | `evaluation.md` |
| AC-10, AC-11, AC-12 | MV-03 | Real existing and deleted channels | `evaluation.md` |

Route tests use mocked transport and do not prove the real integration. Order is asserted by
position, never by class name. Query hooks and the shared `useFormatDate` receive no direct test.

| Command | Purpose and prerequisites |
| --- | --- |
| `pnpm --filter web exec vitest run src/ui/analytics/widgets/pages/dashboard-page` | Widget and hook tests; needs `pnpm install` in the worktree |
| `pnpm --filter web exec playwright test tests/analytics/pages/dashboard.page.test.ts` | Dashboard route tests; never the complete suite locally |
| `pnpm --filter web check:types` | Types |
| `pnpm --filter web exec biome check <changed files>` | Lint of every changed file. `check:lint` covers only `src`, not the two files under `apps/web/tests`. Paths are relative to `apps/web` |
| `pnpm --filter web check:architecture` | Import boundaries |
| `pnpm --filter web check:complexity` | Complexity limits |
| `pnpm check:test-integrity` | Test ownership. It already fails on `main` (`7d275c20`) for the unrelated `apps/server/src/shared/database/tests/seed-env.test.ts`. The pass condition is no other error; do not fix that one here |
| `pnpm check:spec-implementation -- documentation/features/analytics/dashboard-page/changes/update-time-mobile-order-channel-links/spec.md` | Path map against Git |

Common prerequisites for the manual scenarios: local PostgreSQL, the server at
`http://localhost:4444` and the web app at `http://localhost:4000` are healthy; the seeded Manager
can sign in; the period has valid orders. Use the Playwright CLI. Check console messages and failed
requests in every scenario, and stop only the processes started for it. Save captures under
`apps/web/.playwright-cli/screenshots/`.

### MV-01 — Update time in another timezone

- **Acceptance:** AC-01.
- **Prerequisites:** the establishment uses `America/Sao_Paulo`; the browser context uses
  `Asia/Tokyo`.
- **Viewport and frame:** 1481 × 1232, `Analytics / Dashboard / Desktop`.

1. Sign in as Manager and open `/dashboard`.
2. Read `updatedAt` and `selected.timeZone` in the sales response, and the header text.
3. Focus `Atualizar` with the keyboard and press `Enter`.

**Expected proof:** the header shows the São Paulo time of `updatedAt`, before and after the
refresh, and the Tokyo time never appears.

**Capture and comparison:** the header line against the frame.

**Cleanup:** close the browser context.

### MV-02 — Card order and header states

- **Acceptance:** AC-03, AC-04, AC-07, AC-09, AC-12.
- **Viewport and frame:** 390 × 844, 320 × 720 and 1481 × 1232, with the matching Mobile, 320 px,
  Desktop and Header frames.

1. Open `/dashboard` as Manager at 390 px and scroll to the chart.
2. Repeat at 320 px and check for horizontal page scroll.
3. Repeat at 1481 px.
4. At 1481 px and at 390 px, hold the sales request in the browser and capture the header. Then make
   it fail and capture the header again.

**Expected proof:** stock is above the chart at 390 and 320 px and below it at 1481 px. The header
matches the loading and never-updated frames and keeps its height. Step 4 uses intercepted requests
and proves only the appearance.

**Capture and comparison:** full page at each width, and the header in both states, against the
frames.

**Cleanup:** remove the interception and close the browser context.

### MV-03 — Channel links

- **Acceptance:** AC-10, AC-11, AC-12.
- **Prerequisites:** two sales channels created for this scenario, each with one valid order in the
  period. Give the one that stays a long name without spaces. Delete the other after its order is
  registered.
- **Viewport and frame:** 1481 × 1232, 390 × 844 and 320 × 720, with `Analytics / Dashboard /
  Desktop`, `Analytics / Dashboard / Mobile` and `Analytics / Dashboard / 320 px / Mobile`.

1. Open `/dashboard` and find both channels in `Canais de venda`.
2. Move to the existing channel with `Tab`, check the focus outline and press `Enter`.
3. Go back and check that the deleted channel is text and is skipped by `Tab`.
4. Repeat the link with a click at 390 px.
5. At 320 px, check the long name, its amount and the focus outline.

**Expected proof:** the final URL is `/sales-channels` without search parameters, and the page lists
the existing channel. The deleted channel keeps its name and values. At 320 px the amount stays inside
the card and the page does not scroll sideways.

**Capture and comparison:** the `Canais de venda` card at each width against its frame, and the
focused link.

**Cleanup:** cancel the orders and delete the remaining channel created for the scenario. Do not
reset the database.

## 5. Documentation alignment and revision history

| Authority | Applies to | Alignment |
| --- | --- | --- |
| [`prds/analytics.md`](../../../../../prds/analytics.md) | PRQ-01, PRQ-06, PRQ-08 | Confirmed; no change |
| [`modules.md`](../../../../../modules.md) | Analytics owns the Dashboard; PDV owns sales channels | Confirmed |
| [`architecture.md`](../../../../../architecture.md) | Web layer boundaries | Confirmed |
| [`design.md`](../../../../../design.md) | Type, color tokens and focus | Confirmed |
| [`tooling.md`](../../../../../tooling.md) | Commands and local check scope | Confirmed |
| [`ui-layer-rules.md`](../../../../../rules/ui-layer-rules.md) | Child widget, colocated hook, `Anchor`, shared formatter | Selected Rule |
| [`widget-testing-rules.md`](../../../../../rules/widget-testing-rules.md) | Test ownership and placement | Selected Rule |
| [`code-conventions-rules.md`](../../../../../rules/code-conventions-rules.md) | Naming and declarations | Selected Rule |
| [`web-app-routing-rules.md`](../../../../../rules/web-app-routing-rules.md) | Link to an existing route | Selected Rule |
| [`doop-rules.md`](../../../../../rules/doop-rules.md) | Frames of the Design Contract | Selected Rule |

| Revision | Date | Material change and reason |
| --- | --- | --- |
| 1 | 2026-12-25 | Initial contract from issue 122 and the decisions confirmed by the user |
| 1 | 2026-12-25 | Non-material correction after implementation review: states that the header stays stacked below `768px`, which the required header height needs |
| 1 | 2026-12-25 | Non-material Path map correction after PR review: adds the shared Playwright factory |
