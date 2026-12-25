---
title: Dashboard update time, mobile order and channel links — plan
spec: ./spec.md
spec_revision: 1
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-25
---

# Plan — Dashboard update time, mobile order and channel links

<!-- Created by plan-spec from the Spec's Path map. Keep headings and the first cells of
each row exactly as below: pnpm check:spec-implementation reads Tasks by position (Task,
Outcome, Builder, Depends on, Status, Notes) and Progress rows by position (Path, Change,
Task, FR/AC, Status, Notes). Statuses: pending, in_progress, completed. Builder: Direct,
unassigned or a kebab-case <responsibility>-builder name. -->

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| T1 | Header update-time states and narrow card order on the Dashboard page | Direct | none | completed | Resumed directly to correct FND-06; the Builder session had ended |
| T2 | Links on the names of existing sales channels | Direct | none | completed | Resumed directly to correct FND-05 |
| T3 | Route coverage of the integrated Dashboard behavior | Direct | T1, T2 | completed | none |

## Progress

### apps/web

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/index.tsx` | Modify | T1 | FR-01, FR-03, FR-04, FR-05, FR-06, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09 | completed | Reopened for FND-06 and corrected |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-update-status/index.tsx` | Create | T1 | FR-01, FR-02, FR-03, FR-04, AC-01, AC-03, AC-04, AC-12 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-update-status/use-dashboard-update-status.ts` | Create | T1 | FR-01, FR-02, FR-03, FR-04, AC-01, AC-02, AC-03, AC-04, AC-05, AC-06 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-update-status/tests/dashboard-update-status.test.tsx` | Create | T1 | AC-01, AC-03, AC-04 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/dashboard-update-status/tests/use-dashboard-update-status.test.ts` | Create | T1 | FR-04, AC-01, AC-02, AC-03, AC-04, AC-05 | completed | none |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/channel-performance/index.tsx` | Modify | T2 | FR-07, FR-08, AC-10, AC-11, AC-12 | completed | Reopened for FND-05 and corrected |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/channel-performance/tests/channel-performance.test.tsx` | Modify | T2 | AC-10, AC-11 | completed | Reopened for FND-05 and corrected |
| `apps/web/src/ui/analytics/widgets/pages/dashboard-page/tests/dashboard-page.test.tsx` | Modify | T1 | AC-03 | completed | Reopened for FND-11 and corrected |
| `apps/web/tests/analytics/pages/dashboard.page.test.ts` | Modify | T3 | AC-01, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-12 | completed | Reopened for FND-06, FND-09 and FND-10 and corrected |
| `apps/web/tests/fixtures/analytics-module-fixture.ts` | Modify | T3 | AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-10, AC-12 | completed | Reopened for FND-09 and FND-10 and corrected |
| `apps/web/tests/playwright.ts` | Modify | T3 | AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-10, AC-12 | completed | Added for FND-09 |

## Criteria without a contracted path

- None
