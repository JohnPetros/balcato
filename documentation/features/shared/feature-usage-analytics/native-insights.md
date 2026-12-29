# Native PostHog insight setup

Use the browser events below to configure native Product Analytics insights in
the PostHog UI. This is setup guidance only: no insight is saved or verified by
this implementation. Use separate PostHog projects and project tokens for
staging and production. Enable collection only after the target project has its
**Discard IP data** setting configured.

All workflow events include `workflow`; occurrence events include the opaque
`workflow_id`. Where authentication is resolved, events carry event-time
`establishment_id` and `role`. These event properties describe the context when
the observation happened. They do not follow later person-profile changes.
People become connected across anonymous onboarding and a resolved account
through PostHog's identify linkage. Do not compare raw `distinct_id` values as
though they were a stable person key.

## Activation funnel

Create a person funnel with these steps in order:

1. `onboarding_started`
2. `onboarding_registration_completed`
3. `email_confirmation_completed`
4. `feature_visited` filtered to `feature` equals `products`
5. `workflow_completed` filtered to `workflow` equals `product_creation`

Use unique merged people and a seven-day conversion window. Allow unrelated
events between steps. This shows a person's first qualifying product completion
after confirmation; it is not attempt-level conversion. Local workflow IDs help
inspect a known same-browser attempt, but the native person funnel does not
require matching IDs between steps. Do not describe the result as a per-attempt
funnel or infer cross-device confirmation linkage.

## Workflow conversion and friction

For `product_creation`, `stock_entry`, `stock_write_off`, `production`, `sale`, and
`order_cancellation`, inspect `workflow_started` against `workflow_completed`, filtered to the same `workflow`.
Match the same `workflow_id` when interpreting an individual occurrence. Native
event inspection can show that pairing; independent aggregate counts are not a
matched-attempt conversion rate.

Review friction separately by event family:

- `workflow_validation_failed`, broken down by `fields`;
- `workflow_blocked`, broken down by `phase`, `failure_code`, and `fields`, or by
  `block_reasons` for `sale`;
- `workflow_failed`, broken down by `phase`, `failure_code`, and optional
  `status_class`.

Use the event-time `establishment_id` and `role` breakdowns where helpful. These
events are observations of browser outcomes, not authoritative transaction or
stock-history records.

## Completion time

Create trends for numeric `duration_ms` on
`onboarding_registration_completed`, `email_confirmation_completed` when the
browser has safe timing continuity, and `workflow_completed`. Select the mean
statistic initially and label the chosen statistic in the insight description.
Unknown durations are omitted, and so are those of restored sales. The activation funnel's elapsed conversion time
is different from one workflow's elapsed completion time.

## PDV sales and order cancellations

`sale` starts when the first item enters an empty cart. `order_cancellation` starts
each time a Manager opens the cancellation dialog; Operators never produce it. Both
use the generic workflow events with these details:

| Workflow | Event | Details |
| --- | --- | --- |
| `sale` | `workflow_completed` | `payment_method`, `item_count` (cart lines, not units), `channel_used`, `combo_applied`, optional `duration_ms` |
| `sale` | `workflow_blocked` | `block_reasons`: `prices_changed`, `combos_changed`, `insufficient_stock`, `invalid_configuration`, `order_outdated` |
| `sale` | `workflow_failed` | `failure_code`, optional `status_class` |
| `order_cancellation` | `workflow_completed` | `stock_outcome` (`all_returned`, `all_loss` or `mixed`), optional `duration_ms` |
| `order_cancellation` | `workflow_validation_failed` | `fields`: `reason`, `lineDispositions` |
| `order_cancellation` | `workflow_failed` | `failure_code`, optional `status_class` |

Every result carries `attempt`. Each confirmation or manual retry is one attempt with
one result. The automatic retry after a lost connection adds no attempt of its own.

For the 60-second goal, filter `workflow_completed` to `workflow` equals `sale` and
to a known `duration_ms`, then compare the sales at or below 60000 with that total.
A sale continued after a reload or a later visit keeps its `workflow_id` but has **no
duration**, because the idle time would distort the result. Report how many completed
sales lack a duration beside the metric.

A block with several reasons is one event with a list. A breakdown by `block_reasons`
can count it under each reason, so do not add those rows to get the number of blocked
confirmations. An emptied cart has a start and no completion.

## Weekly feature adoption

Trend unique identified people with `feature_visited`, split by `feature` and,
when supported, event-time `establishment_id` and `role`. Configure the project
timezone as `America/Sao_Paulo` and the week to start on Monday. Report the count
of observed people; it is not a percentage of every licensed establishment
member.

## Feature return

Use recurring retention with `feature_visited` as both the initial and return
event, holding the same `feature` constant. Create a separate insight per feature
if the native UI cannot hold that property constant. Set the return period to
Week, choose strict calendar intervals (`strict_calendar_dates`), and use
retention **On** the interval rather than cumulative **On or after**. Week 1 is
the next calendar week relative to the cohort's first interval. This measures a
next-calendar-week return, not a rolling seven-day return or multiple uses in
one week.

## Workflow return

Use recurring retention with `workflow_completed` as the initial and return
event, holding one operational `workflow` constant. Use separate insights for
`product_creation`, `stock_entry`, `stock_write_off`, `production`, `sale`, and
`order_cancellation` so one workflow cannot satisfy another workflow's return. Keep the same project
timezone, Monday week start, Week period, strict calendar intervals, and **On**
return mode. Onboarding activation is a one-time funnel, not an operational
repeat-use cohort.

The insight's displayed lookback range is separate from its fixed conversion or
retention interval. Choose a useful lookback for the question being reviewed;
do not interpret a shorter display range as changing the seven-day funnel or
calendar-week retention definition.

## Dashboard usage and data quality

The Manager Dashboard sends seven events. Each carries the event-time
`establishment_id` and `role`, and only the properties below.

| Event | Properties | Counted |
| --- | --- | --- |
| `dashboard_period_changed` | `period` (the new one) | Each selection of a different period. |
| `dashboard_refreshed` | `period` | Each update started by the manual refresh control. |
| `dashboard_cost_coverage_opened` | `period` | Each opening of the coverage details. |
| `dashboard_drill_down_selected` | `section`, `destination` | Each activation of an analysis link. |
| `dashboard_cost_coverage_missing` | `period` | Once per period in a Dashboard visit whose shown sales lack complete cost. |
| `dashboard_source_unavailable` | `source` (`sales` or `stock`) | Once per source in a visit, until it recovers, when it failed with nothing to show. |
| `dashboard_stale_data_presented` | `source` | Once per source in a visit, until it recovers, when it failed and earlier data stayed visible. |

A visit starts when the Dashboard page opens and ends when the Manager leaves it.
A source recovers when it next answers successfully.

For use, trend each action event, or break `dashboard_drill_down_selected` down by
`section` and `destination`. For data quality, trend unique establishments for the
last three events and split them by `source` or `period`. Compare against
`feature_visited` filtered to `feature` equals `dashboard` to see how many visits
met a problem; a count of events is not a count of visits.

Known gaps:

- the cause of a failed source is not recorded;
- section retry buttons, automatic refreshes, middle clicks and links opened
  from the browser menu are not counted;
- reconciliation failures are not measured
  ([Issue 126](https://github.com/JohnPetros/balcato/issues/126));
- an environment has no records until analytics is enabled there;
- opening, reloading or signing in to Balcato in another tab, or changing account
  there, pauses events in this tab until access is resolved again. What the
  Dashboard already shows at that moment can be missed.

## Limits

Collection can be delayed or blocked, creating gaps. Cross-device confirmation
may have no local start or duration, and this browser-only implementation cannot
link it to the original browser without backend support. A successful browser
response is observational evidence, not an authoritative transaction count.
Instrumentation is future-only and has no historical backfill. Next-week return
requires time-spanning observations or controlled staging fixtures; opening an
empty retention insight does not prove that return behavior occurred.
