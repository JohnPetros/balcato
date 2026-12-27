---
title: Outdated-data warnings omit the last update time
issue: https://github.com/JohnPetros/balcato/issues/129
prd: documentation/prds/analytics.md#prq-08--dashboard-navigation-states-and-quality
status: open
last_updated_at: 2026-12-26
---

# Bug Report: Outdated-data warnings omit the last update time

## Diagnosis

### Observed Failure

When a refresh fails after sales or stock loaded, the previous content stays visible under a
warning. The warnings read "Dados de vendas desatualizados. Tentar novamente" and "Dados de
estoque desatualizados. Tentar novamente". Neither has a time.

This was reproduced on 2026-12-25 on `main` at `3130c8a9`, in the browser with mocked transport.
Both sources loaded, both refreshes then failed, and `Atualizar` was selected. Both warnings
appeared without a time. The only time on the page was the header's "Atualizado hoje às 10:00",
which comes from sales. It was not reproduced against a real server.

### Expected Behavior

Analytics PRQ-08 requires previously successful content to stay visible after a refresh failure,
"labeled `Outdated data` with the last successful update time". Sales and stock have independent
retrieval boundaries, so each warning needs the time of its own source. PRQ-01 requires that time
in the establishment time zone.

The Doop frame `Analytics / Dashboard / States / Desktop` shows the sales case with "Última
atualização bem-sucedida hoje às 19:24."

### Root Cause

Confirmed by reading the source:

- Both warnings are fixed text written in the Dashboard page. No time is passed to them.
- Both queries keep their last successful data after a failed refetch, and that data carries
  `updatedAt`. The value is available, but the warnings do not read it.
- The stock update time is not read anywhere in the Web application's Dashboard.
- The header's formatting of the update time lives inside the header's own hook, so the warnings
  cannot reuse it as it stands.
- The stock response has no time zone. The sales response has one, but it is absent when sales
  never loaded. The establishment settings also carry it, and they are available to a Manager.

The existing browser tests assert only the warning's first sentence, so they pass without a time.

### Affected Areas

- `apps/web/src/ui/analytics/widgets/pages/dashboard-page/index.tsx` — renders both warnings as
  fixed text.
- `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-update-status/use-dashboard-update-status.ts`
  — holds the only formatting of the update time, tied to sales data.
- `apps/web/src/ui/analytics/hooks/use-stock-attention-query.ts` — provides the stock data whose
  update time goes unused.
- `packages/core/src/analytics/domain/structures/stock-attention.ts` — the stock contract has an
  update time and no time zone.
- `apps/web/tests/analytics/pages/dashboard.page.test.ts` — covers both warnings without checking
  for a time.

### Regression Risk

- The header must keep its loading, never-updated and updated states.
- A failure of one source must not mark or clear the other.
- Each warning must keep its own retry, and the usage event for outdated data must still be sent.
- A time from an earlier day must not read as today's.
- The warnings are status announcements, and they must still fit at 320 px.

## Correction Boundary

Each warning must show the last successful update time of its own source, in the establishment
time zone, also when the other source never loaded.

The retrieval boundaries, retries, cached data, card order and header must stay as they are.

The warnings are drawn in the Doop frames `Analytics / Dashboard / Warnings / outdated data /
Desktop` and `Mobile`. The design review also required a 44 px retry target on mobile, so both
warnings have a warning icon and a separate retry button. The frame
`Analytics / Dashboard / States / Desktop` still draws outdated sales as a card with its own
title, explanation and button label, which the issue does not report.

When sales never loaded, the stock warning reads the time zone from the establishment settings.
Without a known time zone it shows no time, never the device's time.
