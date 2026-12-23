---
title: Resale sale packagings — plan
spec: ./spec.md
spec_revision: 5
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-22
---

# Plan — Resale sale packagings

<!-- Created by plan-spec from the Spec's Path map. Keep headings and the first cells of
each row exactly as below: pnpm check:spec-implementation reads Tasks by position (Task,
Outcome, Builder, Depends on, Status, Notes) and Progress rows by position (Path, Change,
Task, FR/AC, Status, Notes). Statuses: pending, in_progress, completed. Builder: Direct,
unassigned or a kebab-case <responsibility>-builder name. -->

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| T1 | Core MRP: SalePackaging entity and structures, value strategy, ports, packaging use cases, registration, pricing, impact previews, telemetry field names and use-case tests | core-mrp-builder | none | completed | none |
| T2 | Core PDV: packaging catalog, cart, order and Combo structures, pricing, availability and matching strategies, order and Combo use cases and tests | core-pdv-builder | T1 | completed | none |
| T3 | Validation: sale packaging, registration and event schemas, PDV order and Combo schemas, and web form and search schemas | validation-builder | T1, T2 | completed | none |
| T4 | Server persistence for MRP and PDV: models, mappers, repositories, database wiring, migration 0038 with its backfill and seeds | server-persistence-builder | T1, T2 | completed | none |
| T5 | Server MRP: packaging routes and DTOs, module, Combo reader adapter and boundary rules, fixtures, controller tests and request examples | server-mrp-builder | T3, T4 | completed | none |
| T6 | Server PDV: catalog and cost providers, preview token v3, response DTOs, Combo revalidation job, fixtures, controller and job tests and request examples | server-pdv-builder | T3, T4 | completed | none |
| T7 | Web MRP setup: REST calls and hooks, registration section, Preços card and dialogs, price focus and their widget and browser tests | web-mrp-pricing-builder | T1, T3 | completed | none |
| T8 | Web MRP dependents: unit change, category dependency and product removal dialogs, Accompaniment price proposal and their tests | web-mrp-dependents-builder | T7 | completed | none |
| T9 | Web PDV selling: catalog card, Resale dialog, cart and storage v3, order confirmation, detail and prints and their tests | web-pdv-sale-builder | T2, T3 | completed | none |
| T10 | Web PDV Combo: packaging choice in the Add product dialog, Combo fixtures and Combo browser tests | web-pdv-combo-builder | T2, T3, T9 | completed | none |
| T11 | Authority document: this Spec | Direct | none | completed | none |

## Progress

### packages/core

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/mrp/domain/entities/sale-packaging.ts` | Create | T1 | FR-03, AC-04, AC-06 | completed | none |
| `packages/core/src/mrp/domain/entities/resale-configuration.ts` | Remove | T1 | FR-09, AC-18 | completed | none |
| `packages/core/src/mrp/domain/entities/index.ts` | Modify | T1 | FR-03, AC-06 | completed | none |
| `packages/core/src/mrp/domain/entities/fakers/sale-packaging-faker.ts` | Create | T1 | FR-03, AC-06 | completed | none |
| `packages/core/src/mrp/domain/entities/fakers/resale-configuration-faker.ts` | Remove | T1 | FR-09, AC-18 | completed | none |
| `packages/core/src/mrp/domain/entities/fakers/index.ts` | Modify | T1 | FR-03, AC-06 | completed | none |
| `packages/core/src/mrp/domain/structures/sale-packaging-create.ts` | Create | T1 | FR-03, AC-06 | completed | none |
| `packages/core/src/mrp/domain/structures/sale-packaging-update.ts` | Create | T1 | FR-04, AC-07 | completed | none |
| `packages/core/src/mrp/domain/structures/sale-packaging-input.ts` | Create | T1 | FR-01, FR-04, AC-04, AC-06 | completed | none |
| `packages/core/src/mrp/domain/structures/update-sale-packaging-input.ts` | Create | T1 | FR-04, AC-07 | completed | none |
| `packages/core/src/mrp/domain/structures/sale-packaging-pricing.ts` | Create | T1 | FR-05, AC-09 | completed | none |
| `packages/core/src/mrp/domain/structures/sale-packaging-removal-impact.ts` | Create | T1 | FR-06, AC-12 | completed | none |
| `packages/core/src/mrp/domain/structures/resale-configuration-create.ts` | Remove | T1 | FR-09, AC-18 | completed | none |
| `packages/core/src/mrp/domain/structures/resale-configuration-update.ts` | Remove | T1 | FR-09, AC-18 | completed | none |
| `packages/core/src/mrp/domain/structures/save-product-resale-configuration-input.ts` | Remove | T1 | FR-09, AC-19 | completed | none |
| `packages/core/src/mrp/domain/structures/resale-pricing.ts` | Remove | T1 | FR-05, AC-09 | completed | none |
| `packages/core/src/mrp/domain/structures/product-pricing-details.ts` | Modify | T1 | FR-05, FR-07, AC-09, AC-14 | completed | none |
| `packages/core/src/mrp/domain/structures/register-product-input.ts` | Modify | T1 | FR-01, FR-02, AC-04 | completed | none |
| `packages/core/src/mrp/domain/structures/product-sales-configuration.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/domain/structures/product-sales-configuration-source.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/domain/structures/fakers/product-sales-configuration-source-faker.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/domain/structures/product-unit-change-preview.ts` | Modify | T1 | FR-08, AC-15 | completed | none |
| `packages/core/src/mrp/domain/structures/product-category-dependency.ts` | Modify | T1 | FR-08, AC-16 | completed | none |
| `packages/core/src/mrp/domain/structures/product-removal-impact.ts` | Modify | T1 | FR-08, AC-17 | completed | none |
| `packages/core/src/mrp/domain/structures/index.ts` | Modify | T1 | FR-03, AC-06 | completed | none |
| `packages/core/src/mrp/domain/strategies/sale-packaging-validation-strategy.ts` | Create | T1 | FR-03, AC-04, AC-06 | completed | none |
| `packages/core/src/mrp/domain/strategies/resale-price-validation-strategy.ts` | Remove | T1 | FR-03, AC-06 | completed | none |
| `packages/core/src/mrp/domain/strategies/product-sales-configuration-strategy.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/domain/strategies/index.ts` | Modify | T1 | FR-03, AC-06 | completed | none |
| `packages/core/src/mrp/interfaces/sale-packagings-repository.ts` | Create | T1 | FR-03, FR-04, AC-06, AC-07 | completed | none |
| `packages/core/src/mrp/interfaces/resale-configurations-repository.ts` | Modify | T1 | FR-09, AC-18 | completed | none |
| `packages/core/src/mrp/interfaces/sale-packaging-combos-provider.ts` | Create | T1 | FR-06, AC-12 | completed | none |
| `packages/core/src/mrp/interfaces/mrp-database.ts` | Modify | T1 | FR-03, AC-06 | completed | none |
| `packages/core/src/mrp/interfaces/mrp-service.ts` | Modify | T1 | FR-04, FR-06, AC-09, AC-12 | completed | none |
| `packages/core/src/mrp/interfaces/index.ts` | Modify | T1 | FR-06, AC-12 | completed | none |
| `packages/core/src/mrp/use-cases/register-sale-packaging-use-case.ts` | Create | T1 | FR-03, FR-04, AC-06, AC-08 | completed | none |
| `packages/core/src/mrp/use-cases/update-sale-packaging-use-case.ts` | Create | T1 | FR-04, AC-07, AC-08 | completed | none |
| `packages/core/src/mrp/use-cases/remove-sale-packaging-use-case.ts` | Create | T1 | FR-06, AC-08, AC-12 | completed | none |
| `packages/core/src/mrp/use-cases/get-sale-packaging-removal-impact-use-case.ts` | Create | T1 | FR-06, AC-08, AC-12 | completed | none |
| `packages/core/src/mrp/use-cases/save-product-resale-configuration-use-case.ts` | Remove | T1 | FR-09, AC-19 | completed | none |
| `packages/core/src/mrp/use-cases/register-product-use-case.ts` | Modify | T1 | FR-02, AC-04, AC-05 | completed | none |
| `packages/core/src/mrp/use-cases/get-product-pricing-use-case.ts` | Modify | T1 | FR-05, FR-07, AC-09, AC-14 | completed | none |
| `packages/core/src/mrp/use-cases/preview-product-unit-change-use-case.ts` | Modify | T1 | FR-08, AC-15 | completed | none |
| `packages/core/src/mrp/use-cases/change-product-categories-use-case.ts` | Modify | T1 | FR-08, AC-16 | completed | none |
| `packages/core/src/mrp/use-cases/preview-product-category-removal-use-case.ts` | Modify | T1 | FR-08, AC-16 | completed | none |
| `packages/core/src/mrp/use-cases/get-product-removal-impact-use-case.ts` | Modify | T1 | FR-08, AC-17 | completed | none |
| `packages/core/src/mrp/use-cases/remove-product-use-case.ts` | Modify | T1 | FR-08, AC-17 | completed | none |
| `packages/core/src/mrp/use-cases/remove-product-brand-use-case.ts` | Modify | T1 | FR-03, AC-13 | completed | none |
| `packages/core/src/mrp/use-cases/index.ts` | Modify | T1 | FR-04, AC-06 | completed | none |
| `packages/core/src/mrp/use-cases/tests/register-sale-packaging-use-case.test.ts` | Create | T1 | FR-03, FR-04, AC-06, AC-08 | completed | none |
| `packages/core/src/mrp/use-cases/tests/update-sale-packaging-use-case.test.ts` | Create | T1 | FR-04, AC-07, AC-08 | completed | none |
| `packages/core/src/mrp/use-cases/tests/remove-sale-packaging-use-case.test.ts` | Create | T1 | FR-06, AC-08, AC-12 | completed | none |
| `packages/core/src/mrp/use-cases/tests/get-sale-packaging-removal-impact-use-case.test.ts` | Create | T1 | FR-06, AC-08, AC-12 | completed | none |
| `packages/core/src/mrp/use-cases/tests/save-product-resale-configuration-use-case.test.ts` | Remove | T1 | FR-09, AC-19 | completed | none |
| `packages/core/src/mrp/use-cases/tests/register-product-use-case.test.ts` | Modify | T1 | FR-02, AC-04, AC-05 | completed | none |
| `packages/core/src/mrp/use-cases/tests/get-product-pricing-use-case.test.ts` | Modify | T1 | FR-05, FR-07, AC-09, AC-14 | completed | none |
| `packages/core/src/mrp/use-cases/tests/preview-product-unit-change-use-case.test.ts` | Modify | T1 | FR-08, AC-15 | completed | none |
| `packages/core/src/mrp/use-cases/tests/change-product-categories-use-case.test.ts` | Modify | T1 | FR-08, AC-16 | completed | none |
| `packages/core/src/mrp/use-cases/tests/preview-product-category-removal-use-case.test.ts` | Modify | T1 | FR-08, AC-16 | completed | none |
| `packages/core/src/mrp/use-cases/tests/get-product-removal-impact-use-case.test.ts` | Modify | T1 | FR-08, AC-17 | completed | none |
| `packages/core/src/mrp/use-cases/tests/remove-product-use-case.test.ts` | Modify | T1 | FR-08, AC-17 | completed | none |
| `packages/core/src/mrp/use-cases/tests/remove-product-brand-use-case.test.ts` | Modify | T1 | FR-03, AC-13 | completed | none |
| `packages/core/src/mrp/use-cases/tests/register-product-brand-use-case.test.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/use-cases/tests/register-product-size-use-case.test.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/use-cases/tests/update-product-size-use-case.test.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/use-cases/tests/remove-product-size-use-case.test.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/use-cases/tests/update-product-brand-use-case.test.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/use-cases/tests/set-primary-product-brand-use-case.test.ts` | Modify | T1 | FR-07, AC-14 | completed | none |
| `packages/core/src/mrp/use-cases/tests/link-product-accompaniment-use-case.test.ts` | Modify | T1 | FR-07, AC-14 | completed | none |
| `packages/core/src/mrp/use-cases/tests/link-accompaniment-portions-use-case.test.ts` | Modify | T1 | FR-07, AC-14 | completed | none |
| `packages/core/src/mrp/use-cases/tests/update-product-accompaniment-use-case.test.ts` | Modify | T1 | FR-07, AC-14 | completed | none |
| `packages/core/src/mrp/use-cases/tests/remove-product-accompaniment-use-case.test.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/use-cases/tests/update-global-accompaniment-use-case.test.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/mrp/use-cases/tests/remove-global-accompaniment-use-case.test.ts` | Modify | T1 | FR-17, AC-29 | completed | none |
| `packages/core/src/pdv/domain/structures/sales-catalog-sale-packaging.ts` | Create | T2 | FR-10, AC-20 | completed | none |
| `packages/core/src/pdv/domain/structures/sale-packaging-snapshot.ts` | Create | T2 | FR-14, AC-25 | completed | none |
| `packages/core/src/pdv/domain/structures/sales-catalog-product.ts` | Modify | T2 | FR-10, AC-20 | completed | none |
| `packages/core/src/pdv/domain/structures/sales-catalog-brand.ts` | Modify | T2 | FR-10, AC-20 | completed | none |
| `packages/core/src/pdv/domain/structures/cart-line-input.ts` | Modify | T2 | FR-13, AC-23 | completed | none |
| `packages/core/src/pdv/domain/structures/order-preview.ts` | Modify | T2 | FR-13, AC-23, AC-24 | completed | none |
| `packages/core/src/pdv/domain/structures/order-line.ts` | Modify | T2 | FR-14, AC-25 | completed | none |
| `packages/core/src/pdv/domain/structures/resale-discount-component.ts` | Modify | T2 | FR-16, AC-27 | completed | none |
| `packages/core/src/pdv/domain/structures/discount-snapshot.ts` | Modify | T2 | FR-18, AC-30 | completed | none |
| `packages/core/src/pdv/domain/structures/index.ts` | Modify | T2 | FR-10, AC-20 | completed | none |
| `packages/core/src/pdv/domain/structures/fakers/sales-catalog-product-faker.ts` | Modify | T2 | FR-10, AC-20 | completed | none |
| `packages/core/src/pdv/domain/entities/fakers/combo-faker.ts` | Modify | T2 | FR-16, AC-27 | completed | none |
| `packages/core/src/pdv/domain/entities/fakers/order-faker.ts` | Modify | T2 | FR-14, AC-25 | completed | none |
| `packages/core/src/pdv/domain/strategies/sales-catalog-availability-strategy.ts` | Modify | T2 | FR-10, AC-20 | completed | none |
| `packages/core/src/pdv/domain/strategies/order-line-price-strategy.ts` | Modify | T2 | FR-13, AC-23 | completed | none |
| `packages/core/src/pdv/domain/strategies/order-cart-pricing-strategy.ts` | Modify | T2 | FR-13, AC-23 | completed | none |
| `packages/core/src/pdv/domain/strategies/order-preview-input-validation-strategy.ts` | Modify | T2 | FR-13, AC-23 | completed | none |
| `packages/core/src/pdv/domain/strategies/combo-allocation-strategy.ts` | Modify | T2 | FR-18, AC-30 | completed | none |
| `packages/core/src/pdv/use-cases/list-combos-use-case.ts` | Modify | T2 | FR-16, AC-27 | completed | none |
| `packages/core/src/pdv/use-cases/revalidate-combos-for-product-use-case.ts` | Modify | T2 | FR-17, AC-29 | completed | none |
| `packages/core/src/pdv/use-cases/register-order-use-case.ts` | Modify | T2 | FR-13, FR-14, FR-18, AC-23, AC-24, AC-25, AC-30 | completed | none |
| `packages/core/src/pdv/use-cases/register-combo-use-case.ts` | Modify | T2 | FR-16, AC-27 | completed | none |
| `packages/core/src/pdv/use-cases/revise-combo-use-case.ts` | Modify | T2 | FR-16, AC-27 | completed | none |
| `packages/core/src/pdv/use-cases/reactivate-combo-use-case.ts` | Modify | T2 | FR-16, AC-28 | completed | none |
| `packages/core/src/pdv/use-cases/tests/list-combos-use-case.test.ts` | Modify | T2 | FR-16, AC-27 | completed | none |
| `packages/core/src/pdv/use-cases/tests/revalidate-combos-for-product-use-case.test.ts` | Modify | T2 | FR-06, FR-17, AC-12, AC-29 | completed | none |
| `packages/core/src/pdv/use-cases/tests/register-order-use-case.test.ts` | Modify | T2 | FR-13, FR-14, FR-18, AC-23, AC-24, AC-25, AC-30 | completed | none |
| `packages/core/src/pdv/use-cases/tests/preview-order-use-case.test.ts` | Modify | T2 | FR-13, FR-18, AC-23, AC-30 | completed | none |
| `packages/core/src/pdv/use-cases/tests/list-order-catalog-use-case.test.ts` | Modify | T2 | FR-02, FR-04, FR-10, AC-05, AC-07, AC-20 | completed | none |
| `packages/core/src/pdv/use-cases/tests/register-combo-use-case.test.ts` | Modify | T2 | FR-16, AC-27 | completed | none |
| `packages/core/src/pdv/use-cases/tests/revise-combo-use-case.test.ts` | Modify | T2 | FR-16, AC-27 | completed | none |
| `packages/core/src/pdv/use-cases/tests/reactivate-combo-use-case.test.ts` | Modify | T2 | FR-16, AC-28 | completed | none |
| `packages/core/src/pdv/use-cases/tests/list-combo-products-use-case.test.ts` | Modify | T2 | FR-16, AC-27 | completed | none |
| `packages/core/src/pdv/use-cases/tests/cancel-order-use-case.test.ts` | Modify | T2 | FR-14, AC-25 | completed | none |
| `packages/core/src/shared/interfaces/product-telemetry-field-name.ts` | Modify | T1 | FR-01, AC-02 | completed | none |

### packages/validation

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/src/mrp/register-sale-packaging-schema.ts` | Create | T3 | FR-03, FR-04, AC-06 | completed | none |
| `packages/validation/src/mrp/update-sale-packaging-schema.ts` | Create | T3 | FR-04, AC-07 | completed | none |
| `packages/validation/src/mrp/resale-price-schema.ts` | Remove | T3 | FR-01, AC-02 | completed | none |
| `packages/validation/src/mrp/save-product-resale-configuration-schema.ts` | Remove | T3 | FR-09, AC-19 | completed | none |
| `packages/validation/src/mrp/register-product-schema.ts` | Modify | T3 | FR-02, AC-04 | completed | none |
| `packages/validation/src/mrp/product-sales-configuration-changed-event-schema.ts` | Modify | T3 | FR-17, AC-29 | completed | none |
| `packages/validation/src/pdv/preview-order-schema.ts` | Modify | T3 | FR-13, AC-23 | completed | none |
| `packages/validation/src/pdv/register-order-schema.ts` | Modify | T3 | FR-13, AC-23 | completed | none |
| `packages/validation/src/pdv/save-combo-schema.ts` | Modify | T3 | FR-16, AC-27 | completed | none |
| `packages/validation/src/web/sale-packaging-form-schema.ts` | Create | T3 | FR-04, AC-10 | completed | none |
| `packages/validation/src/web/resale-configuration-form-schema.ts` | Remove | T3 | FR-05, AC-09 | completed | none |
| `packages/validation/src/web/product-registration-form-schema.ts` | Modify | T3 | FR-01, AC-02, AC-03 | completed | none |
| `packages/validation/src/web/product-pricing-search-schema.ts` | Modify | T3 | FR-08, AC-16 | completed | none |
| `packages/validation/src/web/product-settings-search-schema.ts` | Modify | T3 | FR-08, AC-16 | completed | none |
| `packages/validation/src/web/product-creation-telemetry-payload-schema.ts` | Modify | T3 | FR-01, AC-02 | completed | none |
| `packages/validation/src/index.ts` | Modify | T3 | FR-03, AC-06 | completed | none |

### apps/server

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/mrp/database/drizzle/models/sale-packaging-model.ts` | Create | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/database/drizzle/models/index.ts` | Modify | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/database/drizzle/mappers/drizzle-sale-packaging-mapper.ts` | Create | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/database/drizzle/mappers/drizzle-resale-configuration-mapper.ts` | Remove | T4 | FR-09, AC-18 | completed | none |
| `apps/server/src/mrp/database/drizzle/types/entities/sale-packaging.ts` | Create | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/database/drizzle/types/entities/resale-configuration.ts` | Remove | T4 | FR-09, AC-18 | completed | none |
| `apps/server/src/mrp/database/drizzle/types/entities/index.ts` | Modify | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/database/drizzle/repositories/drizzle-sale-packagings-repository.ts` | Create | T4 | FR-03, FR-04, AC-06, AC-07 | completed | none |
| `apps/server/src/mrp/database/drizzle/repositories/drizzle-resale-configurations-repository.ts` | Modify | T4 | FR-09, AC-18 | completed | none |
| `apps/server/src/mrp/database/drizzle/repositories/drizzle-mrp-database.ts` | Modify | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/database/drizzle/repositories/drizzle-product-sales-configuration-sources-repository.ts` | Modify | T4 | FR-17, AC-29 | completed | none |
| `apps/server/src/mrp/database/drizzle/repositories/index.ts` | Modify | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/database/index.ts` | Modify | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/database/mrp-database.module.ts` | Modify | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/constants/mrp-repositories.ts` | Modify | T4 | FR-03, AC-06 | completed | none |
| `apps/server/src/mrp/database/mrp-seeder.ts` | Modify | T4 | FR-09, AC-18 | completed | none |
| `apps/server/src/shared/database/seed.ts` | Modify | T4 | FR-09, AC-18 | completed | none |
| `apps/server/src/shared/database/drizzle/migrations/0038_resale_sale_packagings.sql` | Generate | T4 | FR-09, AC-18 | completed | none |
| `apps/server/src/shared/database/drizzle/migrations/meta/0038_snapshot.json` | Generate | T4 | FR-09, AC-18 | completed | none |
| `apps/server/src/shared/database/drizzle/migrations/meta/_journal.json` | Generate | T4 | FR-09, AC-18 | completed | none |
| `apps/server/src/mrp/rest/controllers/register-sale-packaging.controller.ts` | Create | T5 | FR-04, AC-06, AC-08 | completed | none |
| `apps/server/src/mrp/rest/controllers/register-brand-sale-packaging.controller.ts` | Create | T5 | FR-04, AC-06, AC-08 | completed | none |
| `apps/server/src/mrp/rest/controllers/update-sale-packaging.controller.ts` | Create | T5 | FR-04, AC-07, AC-08 | completed | none |
| `apps/server/src/mrp/rest/controllers/remove-sale-packaging.controller.ts` | Create | T5 | FR-06, AC-08, AC-12 | completed | none |
| `apps/server/src/mrp/rest/controllers/get-sale-packaging-removal-impact.controller.ts` | Create | T5 | FR-06, AC-08, AC-12 | completed | none |
| `apps/server/src/mrp/rest/controllers/save-single-resale-configuration.controller.ts` | Remove | T5 | FR-09, AC-19 | completed | none |
| `apps/server/src/mrp/rest/controllers/save-brand-resale-configuration.controller.ts` | Remove | T5 | FR-09, AC-19 | completed | none |
| `apps/server/src/mrp/rest/controllers/index.ts` | Modify | T5 | FR-04, AC-06 | completed | none |
| `apps/server/src/mrp/mrp.module.ts` | Modify | T5 | FR-04, FR-06, AC-06, AC-12 | completed | none |
| `apps/server/src/mrp/rest/schemas/product-schemas.ts` | Modify | T5 | FR-04, AC-06 | completed | none |
| `apps/server/src/mrp/rest/dtos/product-pricing-response.dto.ts` | Modify | T5 | FR-05, AC-09 | completed | none |
| `apps/server/src/mrp/rest/dtos/sale-packaging-removal-impact-response.dto.ts` | Create | T5 | FR-06, AC-12 | completed | none |
| `apps/server/src/mrp/rest/dtos/product-unit-change-preview-response.dto.ts` | Modify | T5 | FR-08, AC-15 | completed | none |
| `apps/server/src/mrp/rest/dtos/product-removal-impact-response.dto.ts` | Modify | T5 | FR-08, AC-17 | completed | none |
| `apps/server/src/mrp/rest/dtos/index.ts` | Modify | T5 | FR-06, AC-12 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/register-sale-packaging.controller.test.ts` | Create | T5 | FR-04, AC-06, AC-08 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/register-brand-sale-packaging.controller.test.ts` | Create | T5 | FR-04, AC-06, AC-08 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/update-sale-packaging.controller.test.ts` | Create | T5 | FR-04, AC-07, AC-08 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/remove-sale-packaging.controller.test.ts` | Create | T5 | FR-06, AC-08, AC-12 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/get-sale-packaging-removal-impact.controller.test.ts` | Create | T5 | FR-06, AC-08, AC-12 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/save-single-resale-configuration.controller.test.ts` | Remove | T5 | FR-09, AC-19 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/save-brand-resale-configuration.controller.test.ts` | Remove | T5 | FR-09, AC-19 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/register-product.controller.test.ts` | Modify | T5 | FR-02, AC-04 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/get-product-pricing.controller.test.ts` | Modify | T5 | FR-05, FR-07, AC-09, AC-14 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/get-product-removal-impact.controller.test.ts` | Modify | T5 | FR-08, AC-17 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/remove-product.controller.test.ts` | Modify | T5 | FR-08, AC-17 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/update-product-brand.controller.test.ts` | Modify | T5 | FR-03, AC-13 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/update-product-size.controller.test.ts` | Modify | T5 | FR-17, AC-29 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/link-product-accompaniment.controller.test.ts` | Modify | T5 | FR-07, AC-14 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/link-accompaniment-portions.controller.test.ts` | Modify | T5 | FR-07, AC-14 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/update-product-accompaniment.controller.test.ts` | Modify | T5 | FR-07, AC-14 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/remove-product-accompaniment.controller.test.ts` | Modify | T5 | FR-07, AC-14 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/mrp-controller-test-helpers.ts` | Modify | T5 | FR-04, AC-06 | completed | none |
| `apps/server/src/mrp/rest/controllers/tests/remove-product-brand.controller.test.ts` | Modify | T5 | FR-03, AC-13 | completed | none |
| `apps/server/src/mrp/fixtures/mrp-module-fixture.ts` | Modify | T5 | FR-04, AC-06 | completed | none |
| `apps/server/src/shared/provision/mrp-sale-packaging-combos/pdv-sale-packaging-combos-provider.ts` | Create | T5 | FR-06, AC-12 | completed | none |
| `apps/server/src/shared/provision/mrp-sale-packaging-combos/mrp-sale-packaging-combos-provision.module.ts` | Create | T5 | FR-06, AC-12 | completed | none |
| `apps/server/src/mrp/constants/mrp-providers.ts` | Modify | T5 | FR-06, AC-12 | completed | none |
| `apps/server/src/shared/provision/pdv-order-registration/mrp-sales-catalog-provider.ts` | Modify | T6 | FR-10, AC-20 | completed | none |
| `apps/server/src/shared/provision/pdv-order-registration/mrp-order-cost-provider.ts` | Modify | T6 | FR-14, AC-25 | completed | none |
| `apps/server/src/pdv/provision/preview-token/node-preview-token-service.ts` | Modify | T6 | FR-13, AC-24 | completed | none |
| `apps/server/src/pdv/database/drizzle/models/discount-component-model.ts` | Modify | T4 | FR-16, AC-27 | completed | none |
| `apps/server/src/pdv/database/drizzle/models/order-discount-component-model.ts` | Modify | T4 | FR-18, AC-30 | completed | none |
| `apps/server/src/pdv/database/drizzle/models/order-line-model.ts` | Modify | T4 | FR-14, AC-25 | completed | none |
| `apps/server/src/pdv/database/drizzle/mappers/drizzle-order-mapper.ts` | Modify | T4 | FR-14, AC-25 | completed | none |
| `apps/server/src/pdv/database/drizzle/mappers/drizzle-combo-mapper.ts` | Modify | T4 | FR-16, AC-27 | completed | none |
| `apps/server/src/pdv/database/drizzle/repositories/drizzle-orders-repository.ts` | Modify | T4 | FR-14, FR-18, AC-25, AC-30 | completed | none |
| `apps/server/src/pdv/database/drizzle/repositories/drizzle-discounts-repository.ts` | Modify | T4 | FR-16, AC-27 | completed | none |
| `apps/server/src/pdv/rest/dtos/sales-catalog-product-response.dto.ts` | Modify | T6 | FR-10, AC-20 | completed | none |
| `apps/server/src/pdv/rest/dtos/sales-catalog-brand-response.dto.ts` | Modify | T6 | FR-10, AC-20 | completed | none |
| `apps/server/src/pdv/rest/dtos/sales-catalog-sale-packaging-response.dto.ts` | Create | T6 | FR-10, AC-20 | completed | none |
| `apps/server/src/pdv/rest/dtos/order-response.dto.ts` | Modify | T6 | FR-14, AC-25 | completed | none |
| `apps/server/src/pdv/rest/dtos/combo-response.dto.ts` | Modify | T6 | FR-16, AC-27 | completed | none |
| `apps/server/src/pdv/rest/dtos/index.ts` | Modify | T6 | FR-10, AC-20 | completed | none |
| `apps/server/src/pdv/messaging/inngest/jobs/tests/revalidate-combos-for-product-job.test.ts` | Modify | T6 | FR-17, AC-29 | completed | none |
| `apps/server/src/pdv/fixtures/pdv-module-fixture.ts` | Modify | T6 | FR-13, AC-23 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/preview-order.controller.test.ts` | Modify | T6 | FR-13, AC-23 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/register-order.controller.test.ts` | Modify | T6 | FR-13, FR-14, AC-23, AC-24, AC-25 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/get-order.controller.test.ts` | Modify | T6 | FR-14, AC-25 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/list-order-catalog.controller.test.ts` | Modify | T6 | FR-10, AC-20 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/sales-catalog-controller-test-helpers.ts` | Modify | T6 | FR-10, AC-20 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/create-combo.controller.test.ts` | Modify | T6 | FR-16, AC-27 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/update-combo.controller.test.ts` | Modify | T6 | FR-16, AC-27 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/reactivate-combo.controller.test.ts` | Modify | T6 | FR-16, AC-28 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/list-combo-products.controller.test.ts` | Modify | T6 | FR-16, AC-27 | completed | none |
| `apps/server/src/pdv/rest/controllers/tests/combo-controller-test-helpers.ts` | Modify | T6 | FR-16, AC-27 | completed | none |
| `apps/server/src/analytics/rest/controllers/tests/get-sales-analytics.controller.test.ts` | Modify | T6 | FR-13, AC-23 | completed | none |
| `apps/server/rest-client/mrp/products.rest` | Modify | T5 | FR-04, FR-06, FR-09, AC-06, AC-12, AC-19 | completed | none |
| `apps/server/rest-client/pdv/orders.rest` | Modify | T6 | FR-13, AC-23 | completed | none |
| `apps/server/rest-client/pdv/discounts.rest` | Modify | T6 | FR-16, AC-27 | completed | none |

### apps/web

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/rest/services/mrp-service.ts` | Modify | T7 | FR-04, FR-06, AC-09, AC-12 | completed | none |
| `apps/web/src/ui/mrp/hooks/use-register-sale-packaging-action.ts` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/hooks/use-update-sale-packaging-action.ts` | Create | T7 | FR-04, AC-11 | completed | none |
| `apps/web/src/ui/mrp/hooks/use-remove-sale-packaging-action.ts` | Create | T7 | FR-06, AC-12 | completed | none |
| `apps/web/src/ui/mrp/hooks/use-sale-packaging-removal-impact-query.ts` | Create | T7 | FR-06, AC-12 | completed | none |
| `apps/web/src/ui/mrp/hooks/use-save-product-resale-configuration-action.ts` | Remove | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/routes/_authenticated/products/$productId/prices.tsx` | Modify | T7 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/index.tsx` | Modify | T7 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/use-product-registration-page.ts` | Modify | T7 | FR-01, AC-01, AC-02 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/use-product-registration-telemetry.ts` | Modify | T7 | FR-01, AC-02 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/index.tsx` | Create | T7 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/mrp/utils/is-single-unit-packaging.ts` | Create | T7 | FR-19, AC-31 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/single-sale-price/index.tsx` | Create | T7 | FR-19, AC-31 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/sale-packaging-row/index.tsx` | Create | T7 | FR-01, AC-02, AC-03 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/sale-packaging-row/sale-packaging-field/index.tsx` | Create | T7 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/tests/product-sale-packaging-fields.test.tsx` | Create | T7 | FR-01, AC-01, AC-02, AC-03 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/index.tsx` | Modify | T7 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/product-sale-price-fields/index.tsx` | Modify | T7 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/product-sale-price-fields/sale-price-field/index.tsx` | Modify | T7 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/product-sale-price-fields/tests/product-sale-price-fields.test.tsx` | Modify | T7 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/tests/product-registration-form.test.tsx` | Modify | T7 | FR-01, AC-01 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/tests/product-registration-page.test.tsx` | Modify | T7 | FR-01, AC-01, AC-02 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/tests/use-product-registration-page.test.ts` | Modify | T7 | FR-01, AC-02 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/use-sale-packaging-fields.ts` | Create | T7 | FR-01, AC-02 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/index.tsx` | Modify | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/use-product-pricing-slot.ts` | Modify | T7 | FR-05, FR-08, AC-09, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/action-dialogs/index.tsx` | Modify | T7 | FR-04, FR-06, AC-10, AC-12 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/index.tsx` | Create | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/sale-packagings-table/index.tsx` | Create | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/sale-packagings-table/sale-packaging-row/index.tsx` | Create | T7 | FR-04, FR-05, AC-09, AC-11 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/sale-packagings-empty-state/index.tsx` | Create | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/use-product-sale-packagings-card.ts` | Create | T7 | FR-04, AC-11 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/tests/product-sale-packagings-card.test.tsx` | Create | T7 | FR-05, AC-09, AC-11 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/tests/use-product-sale-packagings-card.test.ts` | Create | T7 | FR-04, AC-11 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-sale-packagings/index.tsx` | Create | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/by-brand-sale-packagings/index.tsx` | Create | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/packagings-note/index.tsx` | Create | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/is-single-price-list.ts` | Create | T7 | FR-19, AC-31 | completed | none |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/use-product-sale-packaging-fields.ts` | Create | T7 | FR-19, AC-31 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-heading/index.tsx` | Create | T7 | FR-19, AC-31 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-row/single-price-field/index.tsx` | Create | T7 | FR-19, AC-31 | completed | none |
| `apps/server/src/mrp/rest/dtos/sale-packaging-requiring-combo-response.dto.ts` | Create | T5 | FR-06, AC-12 | completed | review feedback |
| `apps/server/src/mrp/rest/dtos/product-unit-change-sale-packaging-response.dto.ts` | Create | T5 | FR-08, AC-15 | completed | review feedback |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/sale-packaging-list/index.tsx` | Create | T7 | FR-01, AC-01 | completed | review feedback |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/tests/use-product-sale-packaging-fields.test.ts` | Create | T7 | FR-19, AC-31 | completed | review feedback |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-sale-packagings/add-packaging-button/index.tsx` | Create | T7 | FR-05, AC-09 | completed | review feedback |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-sale-packagings/use-brand-sale-packagings.ts` | Create | T7 | FR-05, FR-19, AC-31 | completed | review feedback |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-sale-packagings/tests/use-brand-sale-packagings.test.ts` | Create | T7 | FR-05, AC-09 | completed | review feedback |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-row/tests/use-single-price-row.test.ts` | Create | T7 | FR-19, AC-31 | completed | review feedback |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-columns.ts` | Create | T7 | FR-19, AC-31 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-row/use-single-price-row.ts` | Create | T7 | FR-19, AC-31 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-row/index.tsx` | Create | T7 | FR-19, AC-31 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/sale-packagings-header/index.tsx` | Create | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-sale-packagings/index.tsx` | Create | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/index.tsx` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/use-sale-packaging-dialog.ts` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/tests/sale-packaging-dialog.test.tsx` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/tests/use-sale-packaging-dialog.test.ts` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/dialog-field/index.tsx` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/sale-packaging-dialog-footer/index.tsx` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/sale-packaging-dialog-header/index.tsx` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/sale-packaging-fields/index.tsx` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/sale-packaging-status-field/index.tsx` | Create | T7 | FR-04, AC-10 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/index.tsx` | Create | T7 | FR-06, AC-12 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/use-remove-sale-packaging-dialog.ts` | Create | T7 | FR-06, AC-12 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/tests/remove-sale-packaging-dialog.test.tsx` | Create | T7 | FR-06, AC-12 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/tests/use-remove-sale-packaging-dialog.test.ts` | Create | T7 | FR-06, AC-12 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/removal-dialog-footer/index.tsx` | Create | T7 | FR-06, AC-12 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/removal-impact/index.tsx` | Create | T7 | FR-06, AC-12 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/index.tsx` | Remove | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/read-only-resale-list/index.tsx` | Remove | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/resale-settings-row/index.tsx` | Remove | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/use-product-resale-settings-card.ts` | Remove | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/tests/product-resale-settings-card.test.tsx` | Remove | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/tests/use-product-resale-settings-card.test.ts` | Remove | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/tests/product-pricing-slot.test.tsx` | Modify | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/tests/use-product-pricing-slot.test.ts` | Modify | T7 | FR-05, FR-08, AC-09, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/use-product-pricing-actions.ts` | Create | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/index.tsx` | Modify | T8 | FR-08, AC-15 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/use-unit-change-dialog.ts` | Modify | T8 | FR-08, AC-15 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/impact-row/index.tsx` | Modify | T8 | FR-08, AC-15 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/tests/unit-change-dialog.test.tsx` | Modify | T8 | FR-08, AC-15 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/tests/use-unit-change-dialog.test.ts` | Modify | T8 | FR-08, AC-15 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/dependency-item/index.tsx` | Modify | T8 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/get-dependency-path.ts` | Modify | T8 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/dependency-item/tests/dependency-item.test.tsx` | Modify | T8 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/tests/category-dependency-dialog.test.tsx` | Modify | T8 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/tests/use-category-dependency-dialog.test.ts` | Modify | T8 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/category-dependency-dialog-body/index.tsx` | Create | T8 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/index.tsx` | Modify | T8 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/sale-packaging-block/index.tsx` | Create | T8 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/use-category-dependency-dialog.ts` | Modify | T8 | FR-08, AC-16 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/remove-product-dialog/index.tsx` | Modify | T8 | FR-08, AC-17 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/remove-product-dialog/tests/remove-product-dialog.test.tsx` | Modify | T8 | FR-08, AC-17 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/remove-product-dialog/sale-packagings-impact-row/index.tsx` | Create | T8 | FR-08, AC-17 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-stock-slot/tests/product-stock-slot.test.tsx` | Modify | T7 | FR-05, AC-09 | completed | none |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/price-help/price-suggestion/index.tsx` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/price-help/index.tsx` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/tests/accompaniment-price-field.test.tsx` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/find-suggested-packaging.ts` | Create | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/index.tsx` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/mrp/widgets/components/product-accompaniment-dialog/use-product-accompaniment-dialog.ts` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/mrp/widgets/components/product-accompaniment-dialog/tests/product-accompaniment-dialog.test.tsx` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/mrp/widgets/components/product-accompaniment-dialog/tests/use-product-accompaniment-dialog.test.ts` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-portions-slot/link-portions-dialog/link-portions-fields.ts` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/mrp/widgets/slots/product-portions-slot/link-portions-dialog/tests/use-link-portions-dialog.test.ts` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/use-new-sale-page.ts` | Modify | T9 | FR-12, AC-22 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart-storage.ts` | Modify | T9 | FR-12, AC-22 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/tests/use-new-sale-page.test.ts` | Modify | T9 | FR-12, AC-22 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/index.tsx` | Modify | T9 | FR-11, AC-21 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/use-resale-configuration-dialog.ts` | Modify | T9 | FR-11, AC-21 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/tests/resale-configuration-dialog.test.tsx` | Modify | T9 | FR-11, AC-21 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/tests/use-resale-configuration-dialog.test.ts` | Modify | T9 | FR-11, AC-21 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/resale-option-group/index.tsx` | Create | T9 | FR-11, AC-21 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/resale-option-group/resale-option-card/index.tsx` | Create | T9 | FR-11, AC-21 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/resale-price-summary/index.tsx` | Create | T9 | FR-11, AC-21 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/resale-quantity-field/index.tsx` | Create | T9 | FR-11, AC-21 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-catalog/use-new-sale-catalog.ts` | Modify | T9 | FR-10, AC-20 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-catalog/tests/new-sale-catalog.test.tsx` | Modify | T9 | FR-10, AC-20 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-catalog/tests/use-new-sale-catalog.test.ts` | Modify | T9 | FR-10, AC-20 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart/index.tsx` | Modify | T9 | FR-12, AC-22 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart/use-new-sale-cart.ts` | Modify | T9 | FR-12, AC-22 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart/tests/new-sale-cart.test.tsx` | Modify | T9 | FR-12, AC-22 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart/tests/use-new-sale-cart.test.ts` | Modify | T9 | FR-12, AC-22 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/order-confirmation/use-order-confirmation.ts` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/order-confirmation/tests/use-order-confirmation.test.ts` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/order-confirmation/tests/order-confirmation.test.tsx` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/order-registration-dialog/tests/order-registration-dialog.test.tsx` | Modify | T9 | FR-13, AC-24 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/portion-configuration-dialog/tests/portion-configuration-dialog.test.tsx` | Modify | T9 | FR-10, AC-20 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/portion-configuration-dialog/tests/use-portion-configuration-dialog.test.ts` | Modify | T9 | FR-10, AC-20 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/order-items/index.tsx` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/order-items/order-item-configuration/index.tsx` | Create | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/tests/order-details-page.test.tsx` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/index.tsx` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/components/order-print/order-print-document/use-order-print-document.ts` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/components/order-print/order-print-document/tests/use-order-print-document.test.ts` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/components/order-print/order-print-document/tests/order-print-document.test.tsx` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/components/order-print/tests/order-print.test.tsx` | Modify | T9 | FR-15, AC-26 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/index.tsx` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/use-combo-product-dialog.ts` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/combo-product-row/index.tsx` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/tests/combo-product-dialog.test.tsx` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/tests/use-combo-product-dialog.test.ts` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/combo-option-group/index.tsx` | Create | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/combo-quantity-summary/index.tsx` | Create | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-discount-form/tests/combo-discount-form-pricing.test.tsx` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-discount-form/use-combo-discount-form.ts` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/tests/combo-test-fixtures.ts` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/src/ui/pdv/widgets/pages/discounts-page/tests/discount-test-fixtures.ts` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/tests/fixtures/mrp-module-fixture.ts` | Modify | T7 | FR-05, AC-09 | completed | none |
| `apps/web/tests/fixtures/pdv-module-fixture.ts` | Modify | T9 | FR-11, AC-21 | completed | none |
| `apps/web/tests/mrp/pages/new-product.page.test.ts` | Modify | T7 | FR-01, AC-01, AC-02 | completed | none |
| `apps/web/tests/mrp/pages/product-prices.page.test.ts` | Modify | T7 | FR-04, FR-05, FR-06, AC-09, AC-10, AC-12 | completed | none |
| `apps/web/tests/mrp/pages/product-settings.page.test.ts` | Modify | T8 | FR-08, AC-15, AC-16 | completed | none |
| `apps/web/tests/mrp/pages/product-accompaniments.page.test.ts` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/tests/mrp/pages/accompaniments-supplemental.page.test.ts` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/tests/mrp/pages/product-portions.page.test.ts` | Modify | T8 | FR-07, AC-14 | completed | none |
| `apps/web/tests/pdv/pages/new-sale.page.test.ts` | Modify | T9 | FR-10, FR-11, FR-12, AC-20, AC-21, AC-22 | completed | none |
| `apps/web/tests/pdv/pages/new-discount.page.test.ts` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/tests/pdv/pages/discount.page.test.ts` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/tests/pdv/pages/discounts.page.test.ts` | Modify | T10 | FR-16, AC-27 | completed | none |
| `apps/web/tests/pdv/pages/order.page.test.ts` | Modify | T9 | FR-15, AC-26 | completed | none |

### repository root

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `.dependency-cruiser.mjs` | Modify | T5 | FR-06, AC-12 | completed | none |

### documentation

| Path | Change | Task | FR/AC | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `documentation/features/mrp/resale-sale-packagings/spec.md` | Create | T11 | FR-01, AC-01 | completed | none |

## Criteria without a contracted path

- None
