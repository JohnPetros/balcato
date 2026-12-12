---
title: Scoops Fiscal early-access request — plan
spec: ./spec.md
spec_revision: 2
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-12
---

# Plan — Scoops Fiscal early-access request

<!-- Created by plan-spec from the Spec's Path map. Keep headings and the first cells of
each row exactly as below: pnpm check:spec-implementation reads Tasks by position (Task,
Outcome, Builder, Depends on, Status, Notes) and Progress rows by position (Path, Change,
Task, FR/AC, Status, Notes). Statuses: pending, in_progress, completed. Builder: Direct,
unassigned or a kebab-case <responsibility>-builder name. -->

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| T1 | Core: answer structures, planned offer, request entity and event, repository and service ports, and the create and read use cases with tests | core-fiscal-early-access-builder | none | completed | none |
| T2 | Validation: answer, request, response, event and form schemas, and the team address setting | Direct | T1 | completed | none |
| T3 | Email: team alert template and the optional layout footer | Direct | none | completed | none |
| T4 | Server persistence: models, mapper, repository, database wiring, seeder and migration 0036 | server-billing-builder | T1 | completed | Builder changed at kickoff to keep one owner per layer |
| T5 | Server REST: read and create routes, response DTO, request examples, fixture and controller tests | server-billing-builder | T1, T2, T4 | completed | Builder changed at kickoff to keep one owner per layer |
| T6 | Communication: team alert job with its wiring, test and environment examples | Direct | T1, T2, T3 | completed | Done in the Orchestrator context |
| T7 | Web foundation: service methods, response mapper, copy, request query and send action | web-fiscal-early-access-builder | T1, T2 | completed | Builder changed at kickoff to keep one owner per layer |
| T8 | Web card and dialog widgets with their component and hook tests | web-fiscal-early-access-builder | T7 | completed | none |
| T9 | Web views: card placement in the five views, page tests and route-mocked browser checks | web-fiscal-early-access-builder | T8 | completed | Builder changed at kickoff to keep one owner per layer |
| T10 | Authority document: this Spec | Direct | none | completed | none |

## Progress

### packages/core

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/billing/domain/structures/fiscal-nfce-issuance.ts` | Create | T1 | FR-03, FR-06, AC-05 | completed | none |
| `packages/core/src/billing/domain/structures/fiscal-monthly-sales-range.ts` | Create | T1 | FR-03, FR-06, AC-05 | completed | none |
| `packages/core/src/billing/domain/structures/scoops-fiscal-planned-offer.ts` | Create | T1 | FR-01, AC-01 | completed | none |
| `packages/core/src/billing/domain/structures/fiscal-early-access-request-summary.ts` | Create | T1 | FR-06, AC-07 | completed | Path map correction |
| `packages/core/src/billing/domain/structures/index.ts` | Modify | T1 | FR-01, FR-06 | completed | none |
| `packages/core/src/billing/domain/entities/fiscal-early-access-request.ts` | Create | T1 | FR-06, AC-07 | completed | none |
| `packages/core/src/billing/domain/entities/fiscal-early-access-request-create.ts` | Create | T1 | FR-06, AC-07 | completed | none |
| `packages/core/src/billing/domain/entities/index.ts` | Modify | T1 | FR-06 | completed | none |
| `packages/core/src/billing/domain/entities/fakers/fiscal-early-access-request-faker.ts` | Create | T1 | AC-07, AC-09 | completed | none |
| `packages/core/src/billing/domain/entities/fakers/index.ts` | Modify | T1 | AC-07 | completed | none |
| `packages/core/src/billing/domain/events/fiscal-early-access-requested-event.ts` | Create | T1 | FR-12, AC-16 | completed | none |
| `packages/core/src/billing/domain/events/index.ts` | Modify | T1 | FR-12 | completed | none |
| `packages/core/src/billing/interfaces/fiscal-early-access-requests-repository.ts` | Create | T1 | FR-06, FR-07, FR-10 | completed | none |
| `packages/core/src/billing/interfaces/billing-database.ts` | Modify | T1 | FR-06, FR-12 | completed | none |
| `packages/core/src/billing/interfaces/billing-service.ts` | Modify | T1 | FR-02, FR-08 | completed | none |
| `packages/core/src/billing/interfaces/index.ts` | Modify | T1 | FR-06 | completed | none |
| `packages/core/src/billing/use-cases/request-fiscal-early-access-use-case.ts` | Create | T1 | FR-06, FR-07, FR-11, FR-12, AC-07, AC-08, AC-09, AC-10, AC-16 | completed | none |
| `packages/core/src/billing/use-cases/get-fiscal-early-access-request-use-case.ts` | Create | T1 | FR-10, AC-14 | completed | none |
| `packages/core/src/billing/use-cases/index.ts` | Modify | T1 | FR-06, FR-10 | completed | none |
| `packages/core/src/billing/use-cases/tests/request-fiscal-early-access-use-case.test.ts` | Create | T1 | AC-07, AC-08, AC-09, AC-16 | completed | none |
| `packages/core/src/billing/use-cases/tests/get-fiscal-early-access-request-use-case.test.ts` | Create | T1 | AC-14 | completed | none |

### packages/validation

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/src/billing/fiscal-nfce-issuance-schema.ts` | Create | T2 | FR-04, AC-05 | completed | none |
| `packages/validation/src/billing/fiscal-monthly-sales-range-schema.ts` | Create | T2 | FR-04, AC-05 | completed | none |
| `packages/validation/src/billing/optional-brazilian-phone-schema.ts` | Create | T2 | FR-04, AC-04, AC-05 | completed | none |
| `packages/validation/src/billing/request-fiscal-early-access-schema.ts` | Create | T2 | FR-04, FR-06, AC-05 | completed | none |
| `packages/validation/src/billing/fiscal-early-access-request-response-schema.ts` | Create | T2 | FR-06, FR-10, FR-13, AC-14, AC-18 | completed | none |
| `packages/validation/src/communication/fiscal-early-access-requested-event-schema.ts` | Create | T2 | FR-12, AC-17 | completed | none |
| `packages/validation/src/web/fiscal-early-access-form-schema.ts` | Create | T2 | FR-04, AC-04 | completed | none |
| `packages/validation/src/environment/server-env-schema.ts` | Modify | T2 | FR-12, AC-17 | completed | none |
| `packages/validation/src/index.ts` | Modify | T2 | FR-04, FR-12 | completed | none |

### packages/email

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/email/templates/billing/fiscal-early-access-request-alert-email.tsx` | Create | T3 | FR-12, AC-17 | completed | none |
| `packages/email/templates/identity/email-layout.tsx` | Modify | T3 | FR-12, AC-17 | completed | none |
| `packages/email/templates/index.ts` | Modify | T3 | FR-12 | completed | none |

### apps/server

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/.env.example` | Modify | T6 | FR-12 | completed | none |
| `apps/server/rest-client/billing/subscriptions.rest` | Modify | T5 | FR-06, FR-10 | completed | none |
| `apps/server/src/app.module.ts` | Modify | T6 | FR-12, AC-17 | completed | none |
| `apps/server/src/billing/billing.module.ts` | Modify | T5 | FR-06, FR-10 | completed | none |
| `apps/server/src/billing/constants/billing-repositories.ts` | Modify | T4 | FR-06, AC-07 | completed | none |
| `apps/server/src/billing/database/billing-database.module.ts` | Modify | T4 | FR-06 | completed | none |
| `apps/server/src/billing/database/billing-seeder.ts` | Modify | T4 | AC-07 | completed | none |
| `apps/server/src/billing/database/drizzle/drizzle-billing-database.ts` | Modify | T4 | FR-06, FR-12, AC-10, AC-16 | completed | none |
| `apps/server/src/billing/database/drizzle/models/fiscal-early-access-request-model.ts` | Create | T4 | FR-06, FR-07 | completed | none |
| `apps/server/src/billing/database/drizzle/models/fiscal-nfce-issuance-model.ts` | Create | T4 | FR-06 | completed | none |
| `apps/server/src/billing/database/drizzle/models/fiscal-monthly-sales-range-model.ts` | Create | T4 | FR-06 | completed | none |
| `apps/server/src/billing/database/drizzle/models/billing-access-status-model.ts` | Create | T4 | FR-06, AC-08 | completed | none |
| `apps/server/src/billing/database/drizzle/models/index.ts` | Modify | T4 | FR-06 | completed | none |
| `apps/server/src/billing/database/drizzle/mappers/drizzle-fiscal-early-access-request-mapper.ts` | Create | T4 | FR-06, FR-10 | completed | none |
| `apps/server/src/billing/database/drizzle/mappers/index.ts` | Modify | T4 | FR-06 | completed | none |
| `apps/server/src/billing/database/drizzle/repositories/drizzle-fiscal-early-access-requests-repository.ts` | Create | T4 | FR-06, FR-07, FR-10 | completed | none |
| `apps/server/src/billing/database/drizzle/repositories/index.ts` | Modify | T4 | FR-06 | completed | none |
| `apps/server/src/billing/database/drizzle/types/entities/drizzle-fiscal-early-access-request.ts` | Create | T4 | FR-06 | completed | none |
| `apps/server/src/billing/database/drizzle/types/entities/index.ts` | Modify | T4 | FR-06 | completed | none |
| `apps/server/src/billing/fixtures/billing-module-fixture.ts` | Modify | T5 | AC-07, AC-10, AC-15, AC-16 | completed | none |
| `apps/server/src/billing/rest/controllers/request-fiscal-early-access.controller.ts` | Create | T5 | FR-06, FR-07, FR-10, AC-05, AC-07, AC-09, AC-15 | completed | none |
| `apps/server/src/billing/rest/controllers/get-fiscal-early-access-request.controller.ts` | Create | T5 | FR-10, AC-14, AC-15 | completed | none |
| `apps/server/src/billing/rest/controllers/index.ts` | Modify | T5 | FR-06, FR-10 | completed | none |
| `apps/server/src/billing/rest/controllers/tests/request-fiscal-early-access.controller.test.ts` | Create | T5 | AC-05, AC-07, AC-08, AC-09, AC-10, AC-15, AC-16, AC-18 | completed | none |
| `apps/server/src/billing/rest/controllers/tests/get-fiscal-early-access-request.controller.test.ts` | Create | T5 | AC-14, AC-15, AC-18 | completed | none |
| `apps/server/src/billing/rest/dtos/fiscal-early-access-request-response.dto.ts` | Create | T5 | FR-10, FR-13 | completed | none |
| `apps/server/src/billing/rest/dtos/index.ts` | Modify | T5 | FR-10 | completed | none |
| `apps/server/src/communication/fixtures/communication-module-fixture.ts` | Modify | T6 | AC-17 | completed | none |
| `apps/server/src/communication/messaging/communication-messaging.module.ts` | Modify | T6 | FR-12 | completed | none |
| `apps/server/src/communication/messaging/inngest/jobs/send-fiscal-early-access-alert-email-job.ts` | Create | T6 | FR-12, FR-13, AC-17, AC-18 | completed | none |
| `apps/server/src/communication/messaging/inngest/jobs/index.ts` | Modify | T6 | FR-12 | completed | none |
| `apps/server/src/communication/messaging/inngest/jobs/tests/send-fiscal-early-access-alert-email-job.test.ts` | Create | T6 | AC-17 | completed | none |
| `apps/server/src/shared/database/drizzle/migrations/0036_billing_fiscal_early_access.sql` | Generate | T4 | FR-06, FR-07, AC-10 | completed | none |
| `apps/server/src/shared/database/drizzle/migrations/meta/0036_snapshot.json` | Generate | T4 | FR-06 | completed | none |
| `apps/server/src/shared/database/drizzle/migrations/meta/_journal.json` | Generate | T4 | FR-06 | completed | none |

### apps/web

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/rest/services/billing-service.ts` | Modify | T7 | FR-02, FR-06, FR-08 | completed | none |
| `apps/web/src/rest/mappers/billing/fiscal-early-access-request-mapper.ts` | Create | T7 | FR-02, FR-08 | completed | none |
| `apps/web/src/rest/mappers/billing/index.ts` | Modify | T7 | FR-02 | completed | none |
| `apps/web/src/ui/billing/constants/billing-copy.ts` | Modify | T7 | FR-01, FR-02, FR-03, FR-04, FR-08, FR-09 | completed | none |
| `apps/web/src/ui/billing/hooks/use-fiscal-early-access-request-query.ts` | Create | T7 | FR-02, AC-02 | completed | none |
| `apps/web/src/ui/billing/hooks/use-request-fiscal-early-access-action.ts` | Create | T7 | FR-05, FR-08, FR-09, AC-06, AC-11, AC-12, AC-13 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/index.tsx` | Create | T8 | FR-01, FR-02, AC-01, AC-02, AC-18, AC-19 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/use-fiscal-early-access-card.ts` | Create | T8 | FR-02, AC-02 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/tests/fiscal-early-access-card.test.tsx` | Create | T8 | AC-02, AC-18 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/tests/use-fiscal-early-access-card.test.ts` | Create | T8 | AC-02 | completed | Path map correction |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/index.tsx` | Create | T8 | FR-03, FR-05, FR-08, FR-09, FR-14, AC-03, AC-06, AC-11, AC-12, AC-13, AC-19 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/use-fiscal-early-access-dialog.ts` | Create | T8 | FR-03, FR-04, FR-05, FR-08, FR-09, AC-03, AC-04, AC-06, AC-13 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-choice-field/index.tsx` | Create | T8 | FR-03, FR-14, AC-03, AC-04, AC-19 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-contact-fields/index.tsx` | Create | T8 | FR-03, FR-04, AC-03, AC-04 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-request-result/index.tsx` | Create | T8 | FR-08, AC-11, AC-12 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/fiscal-offer-summary/index.tsx` | Create | T8 | FR-01, AC-01 | completed | Path map correction |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/fiscal-request-status/index.tsx` | Create | T8 | FR-02, AC-02 | completed | Path map correction |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-request-form/index.tsx` | Create | T8 | FR-03, AC-03 | completed | Path map correction |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-request-form/tests/use-fiscal-request-form.test.ts` | Create | T8 | FR-09, AC-13 | completed | Path map correction |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-request-form/use-fiscal-request-form.ts` | Create | T8 | FR-09, AC-13 | completed | Path map correction |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-dialog-footer/index.tsx` | Create | T8 | FR-05, FR-09, AC-06, AC-13 | completed | Path map correction |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-field-error/index.tsx` | Create | T8 | FR-04, AC-04 | completed | Path map correction |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/tests/fiscal-early-access-dialog.test.tsx` | Create | T8 | AC-03, AC-04, AC-06, AC-11, AC-12, AC-13 | completed | none |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/tests/use-fiscal-early-access-dialog.test.ts` | Create | T8 | AC-04, AC-06, AC-13 | completed | none |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/trial-view/index.tsx` | Modify | T9 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/pending-payment-view/index.tsx` | Modify | T9 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/active-view/index.tsx` | Modify | T9 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/scheduled-cancellation-view/index.tsx` | Modify | T9 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/blocked-view/index.tsx` | Modify | T9 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/scheduled-cancellation-view/tests/scheduled-cancellation-view.test.tsx` | Modify | T9 | AC-01 | completed | none |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/tests/subscription-page.test.tsx` | Modify | T9 | AC-01 | completed | none |
| `apps/web/tests/fixtures/billing-module-fixture.ts` | Modify | T9 | AC-02, AC-12, AC-13 | completed | none |
| `apps/web/tests/billing/pages/subscription.page.test.ts` | Modify | T9 | AC-02, AC-12, AC-13 | completed | none |

### Repository root

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `.env.example` | Modify | T6 | FR-12 | completed | none |
| `documentation/features/billing/scoops-fiscal-early-access/spec.md` | Create | T10 | FR-01, AC-01 | completed | none |

## Criteria without a contracted path

- None
