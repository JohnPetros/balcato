---
title: Resale sale packagings
status: in_progress
revision: 5
source:
  type: issue
  ref: https://github.com/JohnPetros/balcato/issues/111
scope:
  - packages/core (MRP sale packagings; PDV catalog, pricing, orders and Combos)
  - packages/validation (MRP sale packaging, registration and event schemas; PDV order and Combo schemas)
  - apps/server (MRP REST and persistence, migration 0038, PDV persistence, provision and Combo revalidation job)
  - apps/web (MRP registration, Preços and settings dialogs; PDV New sale, Combo and order surfaces)
last_updated_at: 2026-12-22
---

# Resale sale packagings

> **Outcome:** delivered in [pull request 113](https://github.com/JohnPetros/balcato/pull/113). Evidence and requirement dispositions are in [evaluation.md](./evaluation.md).

## 1. Context and scope

**Objective:** A Resale is sold through sale packagings (`Embalagens de venda`). Each one has a
name, a quantity in the product stock unit, a price and a status, so the same stock can be sold
as a unit, a pack or a case. Managers configure them at registration and on Preços. Operators
pick one in PDV, and each sale writes off the packaging quantity times the quantity sold.

**Source:** GitHub issue [JohnPetros/balcato#111](https://github.com/JohnPetros/balcato/issues/111),
traced to the PRD amendment in commit `1533ae92`:

- [`documentation/prds/mrp.md`](../../../prds/mrp.md): PRQ-01, PRQ-05, PRQ-08, PRQ-09 (main),
  PRQ-10 and Journey L;
- [`documentation/prds/pdv.md`](../../../prds/pdv.md): PRQ-02, PRQ-04 (main), PRQ-05, PRQ-07,
  PRQ-08, PRQ-09, PRQ-10, PRQ-13, PRQ-14 and PRQ-16.

**Depth:** `complete`. The delivery replaces a persisted MRP concept, migrates live data and
Combo references, removes public routes, changes PDV request and snapshot contracts, and adds
several UI states in both modules.

**Baseline and gap:**

- **MRP storage:** stores one Resale price per product, or one per brand, in
  `resale_configurations`, with `price` and `is_active`.
- **Registration:** the form accepts one optional `resalePrice`.
- **Preços:** shows one price row with a status switch per product or brand, saved through
  `PUT .../resale-configuration`.
- **PDV sale:** sells a Resale at that price, one stock unit per unit sold. Its Resale dialog
  has no packaging choice.
- **Combos:** a Combo Resale component matches by product and brand only.
- **Revalidation bug:** a Single-stock Resale whose configuration is inactive does not
  deactivate its Combos.
- **Gap:** none of this can sell a pack or a case at its own price with its own write-off.

**Scope:**

- **MRP:**
  - the `SalePackaging` concept with its rules;
  - the registration section `Embalagens de venda e preços`;
  - the Preços sale packaging card, with Add, Edit and Remove dialogs and the inline status
    switch;
  - removal impact listing the Combos that require the packaging;
  - the Accompaniment price proposal from a sale packaging;
  - the unit change preview, category dependency, settings blocking dialog and product removal
    impact that name sale packagings.
- **PDV:**
  - catalog availability and card price from sale packagings;
  - the packaging choice in the Resale dialog;
  - cart lines, preview and registration with the packaging write-off;
  - the order snapshot and its displays;
  - Combo Resale components tied to an exact packaging, with exact matching and automatic
    deactivation.
- **Data:** a one-release migration of every Resale price and Combo component.

**Exclusions:**

- **Tax:** MRP PRQ-11 and the Tax PRD changes to sellable items, codes and barcodes per sale
  packaging. No Tax module exists in code yet.
- **Analytics:** quantity semantics for Resale lines (decision Q10). They are left for a
  separate issue.
- **Other exclusions:**
  - sale packagings for Portions;
  - sale packagings per brand inside the registration form;
  - prices derived from another packaging;
  - prices per sales channel;
  - barcode reading in PDV;
  - reordering sale packagings.
- **Pre-existing design debt, kept as a design follow-up:** the design review found these on
  the frames below, and none comes from this feature:
  - 10 px and tertiary labels on Order detail and New sale;
  - dialog headers off the `design.md` standard;
  - the all-red Remove product dialog.

**Resolved decisions and accepted assumptions:**

| ID | Decision |
| --- | --- |
| D-01 (Q1) | **One release.** Migration `0038` copies each `resale_configurations` row into a sale packaging named `Unidade`, with quantity `1` and the same price, `is_active` and `created_at`. It points Combo Resale components at them and leaves `resale_configurations` in place, unread, so the previous server keeps working while the release deploys (expand, then contract). A later issue drops the table. The `PUT .../resale-configuration` routes are removed. Accepted window effects: writes the previous server makes to the old table during the deploy window are not copied, and a Combo it creates or revises in that window has a Resale component without a packaging. Such a Combo stays active, never applies (FR-18), and is listed with that component invalid (FR-16) until the Manager edits it. The Combo revalidation job still accepts events queued in the old shape. Browser carts stored before the deploy are discarded. |
| D-02 (Q2) | A Combo Resale component with no matching configuration gets a null sale packaging, and its Combo is set inactive. Reactivating it needs an edit that picks a packaging. |
| D-03 (Q3) | MRP returns the removal impact of a sale packaging. It reads PDV Combos through a shared provision adapter (the global-search pattern). |
| D-04 (Q4) | Combo deactivation stays asynchronous: the existing outbox event and Inngest job, now checking the exact packaging. This also fixes the Single-stock inactive bug. |
| D-05 (Q5) | The status switch applies at once, with no warning, as the frames draw it. |
| D-06 (Q6) | Each sale packaging stores a `position`. Registration keeps the row order, a new packaging goes last, and a migrated `Unidade` is first. Tables, PDV and the "earliest-created" proposal rule all use this order. Packagings are never reordered, so position order equals creation order. Ties break by `created_at`, then `id`. |
| D-07 (Q7) | On registration, the suggested row is ignored when its name, trimmed and case-insensitive, is `Unidade`, its quantity is numerically `1` (`1`, `1,0`, `1,000`) and its price is empty. The form schema and the telemetry payload builder apply the same rule. |
| D-08 (Q8) | A catalog card shows `A partir de R$ <lowest selectable price>` when more than one packaging is selectable. With exactly one selectable, it shows that price and the packaging name. A By-brand card applies this across all brands. |
| D-09 (Q9) | The missing and outdated frames were drawn with the `design` workflow before this Spec. An independent design review left no P0 or P1 issue. |
| D-10 (Q10) | Analytics quantity semantics are excluded, for a separate issue. |
| D-11 | The PRD's English labels map to these pt-BR labels: `Sale packagings` = `Embalagens de venda`, `Packaging` = `Embalagem`, `Add sale packaging` = `Adicionar embalagem`, `Unit` = `Unidade`, `Sale packagings and prices` = `Embalagens de venda e preços`. |
| D-12 | A unit change keeps every numeric value and only relabels the unit (MRP PRQ-05). Its impact dialog lists each sale packaging with its quantity before and after the new unit. |
| D-13 | A Combo still requires at least two distinct products. Two packagings of the same product cannot be two components. |
| D-14 | In the By-brand Resale dialog, brands are never auto-selected, as the frames draw it; only a single selectable packaging is. This replaces today's auto-selection of the first brand. |
| D-15 | A price of `0,00` is valid (PRD: price ≥ 0). The validation frames' price message applies to an empty or malformed price. |

| Source requirement | Coverage | Boundary |
| --- | --- | --- |
| MRP PRQ-01 | partial | The `Sale packagings and prices` registration section and its atomic creation. Other registration behavior is unchanged. |
| MRP PRQ-05 | partial | Product removal impact, category dependencies and unit changes naming sale packagings. |
| MRP PRQ-08 | partial | The Accompaniment price proposal rule only. |
| MRP PRQ-09 | full for Resale | Sale packaging rules, the Preços surface, permissions and removal. Size and Accompaniment pricing are unchanged. |
| MRP PRQ-10 | partial | Unit change impact listing, and Resale dependencies opening Prices focused on sale packagings. |
| MRP PRQ-11 | deferred | No Tax consumer exists. |
| MRP Journey L | full | — |
| PDV PRQ-02 | partial | Resale sellability, partial availability and card price. |
| PDV PRQ-04 | full | — |
| PDV PRQ-05 | partial | The cart line shows and edits the packaging. |
| PDV PRQ-07, PRQ-08 | partial | Price, stock and Combo revalidation by packaging, and the preview token. |
| PDV PRQ-09 | partial | Sale packaging snapshot, older orders and cost per packaging quantity. |
| PDV PRQ-10, PRQ-16 | partial | Order detail and prints show the packaging. |
| PDV PRQ-13, PRQ-14 | partial | Exact Resale component with packaging, automatic deactivation and matching. |
| Tax PRD amendment | deferred | No Tax module in code. |

## 2. Behavior Contract

| ID | PRQ/source coverage | Required behavior |
| --- | --- | --- |
| FR-01 | MRP PRQ-01 | **Registration section.** When Resale and Single stock are selected, registration shows `Embalagens de venda e preços` after Stock. It starts with one suggested row (`Unidade`, `1`, empty price) and an `Adicionar embalagem` action. Each row has name, quantity with the product unit, price and a remove action, with no row limit. On submit, empty rows and the untouched suggested row (D-07) are ignored. A partly filled row needs all three fields, with errors beside each field, and blocks submit without losing values. Names are unique in the form, ignoring case. Rows are kept but not sent while Resale or Single stock is unselected. Fields stack on narrow screens. The section is absent for By-brand and for products that are not Resale. The old `Preço de revenda` field is removed. |
| FR-02 | MRP PRQ-01, PRQ-09 | **Atomic creation.** The product and its initial packagings are created in one transaction, active, in row order. Any invalid packaging rejects the whole registration and saves nothing. A Resale registered without packagings is saved and is not sellable. |
| FR-03 | MRP PRQ-09 | **Packaging rules.** A packaging has a trimmed, required name, unique within its list ignoring case. Quantity is greater than 0 with at most 3 decimals; price is at least 0 with at most 2 decimals. A Single-stock Resale has one list. A By-brand Resale has one list per brand and no unbranded list. A purchase packaging never affects a sale price or write-off. Deleting a brand removes its packagings. |
| FR-04 | MRP PRQ-09, Journey L | **Manager editing.** A Manager adds a packaging, active and last, and edits its name, quantity, price and status. Invalid values are rejected beside the field and keep the dialog open with its values. Any packaging may be deactivated, including the last active one. The status switch in the table applies at once (D-05). |
| FR-05 | MRP PRQ-09 | **Preços view.** For a Resale, Preços shows the `Embalagens de venda` table (Nome, Quantidade, Preço, Status, Ações) and `Adicionar embalagem`. A By-brand Resale shows one table per brand, named by the brand, with `Marca principal` on the main one. A brand without packagings shows an empty state offering `Adicionar embalagem`. Operators see the tables read-only, with status badges and no actions. Purchase packaging is not shown. |
| FR-06 | MRP PRQ-09, PDV PRQ-13 | **Removal.** Removing a packaging asks for confirmation and lists the Combos that require it, saying they will be deactivated. With none, it shows the no-Combos dialog. Removal never changes earlier orders. Those Combos are then deactivated asynchronously (D-04). |
| FR-07 | MRP PRQ-08, PRQ-09 | **Accompaniment proposal.** Before an Accompaniment price is first saved, the Link and Edit dialogs propose the price of the first active packaging with quantity `1` (D-06 order). For Single stock it comes from the product; for By-brand, from the main brand. The proposal is not saved, and with no such packaging the price must be entered. A saved Accompaniment price never follows later packaging changes. |
| FR-08 | MRP PRQ-05, PRQ-10 | **Dependent impact surfaces.** The unit change impact dialog lists each packaging, by brand when applicable, with its quantity before → after (D-12). It groups categories without impact on one `Sem impacto` line. Removing Resale shows the blocking dialog listing every packaging (active and inactive) with its brand and price, with `Ver embalagens` opening Preços focused on them. When the category removal has a `sale-packaging` dependency, which counts the packagings, this blocking dialog replaces the dependency list. The product removal impact counts `Embalagens de venda`. |
| FR-09 | Migration (D-01, D-02) | **Migration.** After `0038`, each former Resale price is an active or inactive `Unidade` packaging with quantity `1` and the same price, first in its list. Each Combo Resale component points to the packaging of its product and brand. A component without a match has no packaging, and its Combo is inactive. No code reads or writes `resale_configurations`, which stays in the database until a later issue drops it, and the `PUT .../resale-configuration` routes no longer exist. |
| FR-10 | PDV PRQ-02 | **Catalog.** A Resale is sellable when at least one active packaging, of at least one active brand when By-brand, has a balance of at least its quantity. Otherwise it is out of stock, and with no active packaging it is without price. A card shows the price per D-08, and the brand and packaging count or name per the frames (`Marca · Embalagem`). |
| FR-11 | PDV PRQ-04 | **Resale dialog.** It shows the brands when By-brand. It always starts with no brand selected (frame `By brand / No selection`), then shows the chosen brand's packagings under `Embalagem`, each with name, quantity written off, price and availability. A single selectable packaging is selected and stays visible. An unavailable packaging or brand is disabled with its reason. Changing brand or packaging updates price, write-off and the options. `Adicionar ao carrinho` is disabled without the required brand, a packaging or a whole quantity greater than 0. The quantity counts packagings. |
| FR-12 | PDV PRQ-05 | **Cart.** A Resale cart line shows `Marca · Embalagem · baixa N <unidade> cada`, with no brand for Single stock. Editing reopens the Resale dialog with brand, packaging and quantity filled in. Each addition creates its own line, including one with the same product, brand and packaging; editing, quantity changes and removal affect only that line. A browser cart stored before this release is discarded when read. |
| FR-13 | PDV PRQ-04, PRQ-07, PRQ-08 | **Pricing, preview and registration.** A Resale line's base price is its packaging's price. Consumption is packaging quantity × quantity sold, rounded to 3 decimals, from the product balance or the brand balance. A missing, inactive or foreign packaging, or a packaging of another brand, is rejected. Insufficient balance is a stock shortage in the product unit; negative stock is never allowed. The preview token is bound to the packaging: a token sent with a different packaging is invalid (400), as any other input mismatch is today. Tokens of earlier versions stay invalid, as unknown versions are today. |
| FR-14 | PDV PRQ-09 | **Snapshot.** Each new Resale line stores the packaging id, name and quantity per unit sold. A line's cost covers the whole consumed quantity. Lines from before this release keep no packaging and are read as one stock unit per unit, with no inferred name. |
| FR-15 | PDV PRQ-10, PRQ-16, PRQ-08 | **Order displays.** The success screen, order detail (desktop and mobile) and A4 and 80 mm prints show a Resale line's configuration as `Marca · Embalagem`. Lines from before this release show only the brand, if any. |
| FR-16 | PDV PRQ-13 | **Combo components.** A Combo Resale component requires the product, the brand when By-brand, and an active packaging of that product or brand. The Add product dialog lets the Manager pick it, and the component shows its packaging. Saving without a valid packaging is rejected. Reactivating a Combo with a packaging-less component (D-02) is rejected until it is edited. |
| FR-17 | PDV PRQ-13 | **Automatic deactivation.** When a product's sales configuration changes, any active Combo is deactivated if a Resale component's packaging was removed or deactivated, or no longer belongs to the component's product or brand. This now includes an inactive packaging on a Single-stock Resale. An event in the pre-release shape skips only the packaging check: an inactive or deleted product still deactivates the Combo, and Portion components are checked as before. |
| FR-18 | PDV PRQ-14 | **Combo matching.** A Combo Resale component matches a cart line only when product, brand and packaging all match. The order Combo snapshot stores the packaging id. |
| FR-19 | PDV PRQ-13, user request | **Single price.** On registration and on a Manager's Preços, a list that is only one `Unidade` packaging of quantity `1` shows as one price field with the action `Vender também em pacotes ou caixas`, instead of the rows or table of FR-01 and FR-05. The action adds a row on registration and opens the Add dialog on Preços. On Preços, a list with no packaging shows the same empty field. A saved single price has the status switch of D-05 beside it, reading `Ativa` or `Inativa · fora do PDV`, and an inactive `Unidade` stays in this view. Leaving the field saves the price, creating the `Unidade` packaging when there is none; leaving it empty changes nothing. By-brand lists apply the rule per brand. Removing the other packagings returns to the single price. On registration, removing every row also returns to the empty single price. While the user edits the registration rows the view does not change; it follows rows being added or removed. Operators see the tables. No stored data, API or PDV behavior changes. |

| ID | FR coverage | Requirement | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | FR-01 | Section visibility | The registration form | The Manager selects Resale with Single stock, then By-brand, then another category | The section appears after Stock with the suggested row and `Adicionar embalagem`, then disappears, and returns with the earlier rows when Resale with Single stock is selected again | Registration page and section widget tests; MV-01 |
| AC-02 | FR-01, FR-02 | Ignored and partial rows | The suggested row untouched, one empty added row, and one row with only a name | The Manager submits | It is blocked: the partial row shows `Informe uma quantidade maior que zero, com até três casas decimais.` and `Informe um preço válido, com até duas casas decimais.` beside its fields, and values are kept. After removing the partial row, the body has no `salePackagings`, or an empty array | Form schema cases via widget tests; registration page test; MV-01 |
| AC-03 | FR-01 | Duplicate names in form | Two rows named `Pack` and ` pack ` | The Manager submits | The second row shows a uniqueness error and nothing is sent | Section widget test |
| AC-04 | FR-02, FR-03 | Atomic creation | A valid Single-stock Resale with rows `Unidade 1 4,00` and `Pack com 6 6 21,00` | The registration is saved | The product exists with two active packagings at positions 0 and 1. With one invalid packaging (quantity 0, or a duplicate name ignoring case), the request fails with 400 or 409 and no product, balance or packaging exists | `register-product-use-case.test.ts`; `register-product.controller.test.ts` |
| AC-05 | FR-02 | No packaging | A Resale registered without packagings | PDV lists the catalog | The product is saved, and the catalog shows it without price, revealed only by a name search | `register-product-use-case.test.ts`; `list-order-catalog-use-case.test.ts` |
| AC-06 | FR-03, FR-04 | Add rules | A Single-stock and a By-brand Resale | The Manager adds packagings, with valid values, a duplicate name ignoring case and spaces, quantity `0`, `1,2345`, price `-1`, `1,234`, a By-brand product without a brand, and a Single-stock product with a brand | A valid add returns 201 with the new active packaging last. Duplicates return 409. Bad values return 422 (schema) or 400 (Core). A wrong mode returns 400 | `register-sale-packaging-use-case.test.ts`; `register-sale-packaging.controller.test.ts`; `register-brand-sale-packaging.controller.test.ts` |
| AC-07 | FR-04 | Edit and status | An active packaging, the only active one | The Manager edits name, quantity, price, and sets it inactive | The changes are saved. Deactivating the last active packaging succeeds, and the product or brand leaves the PDV catalog. A rename to an existing name in the same list returns 409. The same name in another brand's list is accepted | `update-sale-packaging-use-case.test.ts`; `update-sale-packaging.controller.test.ts`; `list-order-catalog-use-case.test.ts` |
| AC-08 | FR-04, FR-05, FR-06 | Authorization and tenancy | An Operator, and a Manager of another establishment | They call add, update, remove and removal impact | The Operator gets 403. The other Manager gets 404. Nothing changes | Use-case and controller tests for each route |
| AC-09 | FR-05 | Preços view | A Single-stock and a By-brand Resale with one brand without packagings, seen by a Manager and an Operator | Preços renders | The Manager sees the table, or one table per brand with `Marca principal`, the empty state with `Adicionar embalagem`, row actions and switches. The Operator sees the same data read-only with status badges | Sale packagings card widget tests; Playwright `tests/mrp/pages/product-prices.page.test.ts`; MV-02 |
| AC-10 | FR-04 | Dialog validation | The Add dialog | The Manager submits an empty name, quantity `0` and a duplicate name returned by the server | Each error shows beside its field, the dialog stays open with values, and focus moves to the first invalid field | Sale packaging dialog widget tests; MV-02 |
| AC-11 | FR-04 | Immediate switch | An active packaging | The Manager toggles its switch | One PATCH with `isActive: false` is sent, the row shows `Inativa` after refresh, and no confirmation appears. On failure, the switch reverts and the error toast shows | Card widget test; MV-02 |
| AC-12 | FR-06 | Removal impact and effect | A packaging required by two active Combos, and one required by none | The Manager opens Remove, then confirms | The dialog lists both Combos with `Remover e desativar combos`, or shows the no-Combos dialog. After confirmation, the packaging is gone and an event is published. The job deactivates the two Combos. Past orders keep their snapshot | `get-sale-packaging-removal-impact-use-case.test.ts`; `remove-sale-packaging-use-case.test.ts`; `revalidate-combos-for-product-use-case.test.ts`; removal controller tests; MV-02, MV-05 |
| AC-13 | FR-03 | Brand deletion | A By-brand Resale whose brand has packagings | The Manager removes the brand | Its packagings are removed with it, and the sales configuration event omits them | `remove-product-brand-use-case.test.ts`; brand removal controller test |
| AC-14 | FR-07 | Proposal | A Single-stock product with packagings `Pack 6` (first), `Unidade 1` inactive and `Avulso 1` active; and a By-brand product whose main brand has `Unidade 1` | The Link dialog opens with no saved price | It proposes `Avulso`'s price for the first product and the main brand's `Unidade` price for the second, with the copy from the frame. With no quantity-1 active packaging, there is no proposal and the price is required | `get-product-pricing-use-case.test.ts`; accompaniment price field widget test; Playwright `tests/mrp/pages/product-accompaniments.page.test.ts` |
| AC-15 | FR-08 | Unit change impact | A Resale in `g` with three packagings | The Manager starts a change to `kg` | The preview returns the packagings with brand, name and quantity. The dialog lists `Unidade · 250 g → 250 kg` and the others, the `Sem impacto` line, and no repeated footnote. Confirming keeps the numbers | `preview-product-unit-change-use-case.test.ts`; unit change dialog widget tests; MV-03 |
| AC-16 | FR-08 | Category dependencies | A Resale with packagings | The Manager removes the Resale category | The removal preview returns a `sale-packaging` dependency with the packaging count. The blocking dialog replaces the dependency list and lists every packaging with its brand and price. `Ver embalagens` opens `/products/$productId/prices?focus=sale-packagings`, scrolled to the card | `change-product-categories-use-case.test.ts`; `preview-product-category-removal-use-case.test.ts`; dependency dialog widget tests; Playwright `tests/mrp/pages/product-settings.page.test.ts`; MV-03 |
| AC-17 | FR-08 | Product removal impact | A Resale with 6 packagings | The Manager opens Remove product | The impact shows `6 embalagens de venda` | `get-product-removal-impact-use-case.test.ts`; remove product dialog widget test |
| AC-18 | FR-09 | Migration | A database at `0037` with Single and By-brand configurations (active and inactive) and Combos with Resale components, one with no matching configuration | `0038` is applied | Each configuration became a `Unidade` packaging at position 0 with quantity 1 and the same price, status and creation date. Components point to them. The orphan component has a null packaging and its Combo is inactive. `resale_configurations` still exists with its rows unchanged | MV-06 against a local database seeded at `0037` |
| AC-19 | FR-09 | Removed routes | The new server | A client calls `PUT /products/:id/resale-configuration` | It gets 404 | `.rest` example removal; MV-06 |
| AC-20 | FR-10 | Catalog availability and price | Single stock with `Unidade 1 R$ 4,00` and `Pack 6 R$ 21,00` and balance 5; and By-brand with Kibon packagings and Froneri out of stock | PDV lists the catalog | The first product is sellable, with `Pack` unavailable for stock and the card showing `R$ 4,00` and `Unidade`. With balance ≥ 6, it shows `A partir de R$ 4,00` and `2 embalagens`. The By-brand card shows `Kibon · 2 embalagens` and `A partir de R$ 6,00` | `list-order-catalog-use-case.test.ts`; sales catalog availability tests via the use case; catalog card widget tests; MV-04 |
| AC-21 | FR-11 | Resale dialog | The products of AC-20 | The Operator opens the Resale dialog, picks brands and packagings, and uses only the keyboard | Single option auto-selected and visible. Unavailable options disabled with their reason: a packaging reads `Estoque insuficiente: restam <n> <un>` when the balance is above zero and below its quantity, and `Sem estoque` when the balance is zero or unknown; a brand reads `Sem estoque`. By-brand starts with no brand. The CTA is disabled until brand, packaging and quantity are valid. The price total and `baixa N un cada` update on change | Resale dialog widget tests; Playwright `tests/pdv/pages/new-sale.page.test.ts`; MV-04 |
| AC-22 | FR-12 | Cart and storage | A cart with a Resale line, and a stored cart of version 2 | The cart renders, the line is edited, and the page reloads | The line shows `Kibon · Unidade · baixa 1 un cada`. Editing reopens the dialog with selections. The version 2 cart is discarded, and a version 3 cart is restored | Cart and storage tests; `use-new-sale-page.test.ts`; MV-04 |
| AC-23 | FR-13 | Pricing and consumption | A Resale line for `Pack 6` × 2 at R$ 21,00 | Preview and registration run | The base price is 21,00, the subtotal 42,00, and the consumption 12 from the right balance. A foreign, inactive or other-brand packaging fails with the order conflict. Balance 11 gives a shortage of 1 in the product unit | `preview-order-use-case.test.ts`; `register-order-use-case.test.ts`; `preview-order.controller.test.ts`; `register-order.controller.test.ts` |
| AC-24 | FR-13 | Preview token | A token issued for packaging A | Registration sends packaging B with that token, or a version 2 token | Both are rejected with 400 (`invalid`), nothing is written, and the web shows the existing registration failure | `register-order-use-case.test.ts`; preview token service test via `register-order.controller.test.ts` |
| AC-25 | FR-14 | Snapshot and cost | A registered Resale line | The order is read | `salePackaging` has id, name and quantity. The cost covers 12 units for `Pack 6` × 2. An order registered before `0038` reads with no `salePackaging` | `register-order-use-case.test.ts`; `get-order.controller.test.ts`; cost provider via `register-order.controller.test.ts` |
| AC-26 | FR-15 | Order displays | A new order with `Kibon · Caixa com 12` and an older order with only a brand | The success screen, detail (desktop, mobile) and prints render | They show `Kibon · Caixa com 12`; the older one shows `Kibon` with no packaging name | Order confirmation, order items and print document tests; Playwright `tests/pdv/pages/order.page.test.ts`; MV-04 |
| AC-27 | FR-16 | Combo component | The New Combo page | The Manager adds a By-brand Resale, picks brand and packaging, and saves; then saves a body without `salePackagingId`, or with an inactive or other-brand packaging | The first is saved with the packaging and listed with it. The others are rejected (422 schema, 400 Core) | `register-combo-use-case.test.ts`; `revise-combo-use-case.test.ts`; `create-combo.controller.test.ts`; combo product dialog tests; Playwright `tests/pdv/pages/new-discount.page.test.ts` |
| AC-28 | FR-16 | Reactivation of migrated orphans | An inactive Combo whose Resale component has no packaging | The Manager reactivates it, then edits it with a packaging and reactivates | The first is rejected with a message asking to choose the packaging; the second succeeds | `reactivate-combo-use-case.test.ts`; `reactivate-combo.controller.test.ts` |
| AC-29 | FR-17 | Deactivation | Active Combos on a Single-stock packaging and on a By-brand packaging | The packaging is deactivated, removed, or the event arrives in the real pre-release shape (`resaleConfigurations`, no `salePackagings`) | New-shape events deactivate the affected Combos, including on Single stock. An old-shape event skips only the packaging check: an inactive or deleted product still deactivates the Combo, and Portion components are checked as before | `revalidate-combos-for-product-use-case.test.ts`; `revalidate-combos-for-product-job.test.ts` |
| AC-30 | FR-18 | Matching | A Combo requiring `Pack 6` of product P | Cart lines with P `Unidade`, then P `Pack 6` | Only the second applies the Combo, and the order snapshot component carries the packaging id | `combo-allocation-strategy` via `preview-order-use-case.test.ts` and `register-order-use-case.test.ts` |
| AC-31 | FR-19 | Single price | A new Resale, a product with only an active `Unidade` of quantity 1, and a By-brand product with a brand without packagings | The Manager types a price, leaves the field, then uses `Vender também em pacotes ou caixas` | Registration sends one `Unidade` packaging. Preços saves the price with one POST or PATCH and no dialog. The switch deactivates and reactivates the price with one PATCH each. The action adds a row or opens the Add dialog. After the other packagings are removed, the single price returns | Section, card and hook widget tests; Playwright `tests/mrp/pages/new-product.page.test.ts` and `product-prices.page.test.ts` |

**Cross-cutting restrictions.**

| Concern | Contract |
| --- | --- |
| Tenancy | Every packaging read and write is scoped by the actor's establishment; ids from another establishment answer 404. |
| Atomicity | Registration with packagings, packaging changes with their event, and order registration with consumption each run in one MRP or PDV transaction (`database.run`). |
| History | No packaging change rewrites orders, order Combo snapshots, stock transactions or productions. |
| Accessibility | Dialog fields have labels and inline errors linked to the field. Disabled options state their reason in text, not colour alone. Every action is reachable by keyboard. |

### Design Contract

**Design source:** Doop canvas `Balcato` (`ams11lLQ8a`), pages `🍦 MRP` and `🧾 PDV`.
Locate frames by name. Every frame is `Draft`. `updatedAt` values are UTC and give provenance; a
frame that changes after this revision is a Design Contract change. Sample data is illustrative
only: product names, brands, prices and order contents differ between frames, and only the
structure, copy patterns and states below are contractual.

| Frame (page / name) | Route/surface/state | Viewport | Required visible inventory | Interaction/state coverage | Ambiguities or exclusions | Tokens/components | Validation target |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 🍦 MRP / `MRP / Product registration / Resale / Desktop` (`czlXG93KDI`, 2026-12-22T22:36:31Z) | `/products/new`, Revenda + Estoque único | 1440×960 | Card `Embalagens de venda e preços` after Estoque, with the helper `Opcional. Cada venda baixa do estoque a quantidade da embalagem. Sem uma embalagem ativa, o produto fica indisponível no PDV.` Row: Nome `Unidade`, Quantidade `1` with suffix `un`, Preço with `R$` and `0,00` placeholder, trash (`Remover embalagem`). `Adicionar embalagem` | Rows have no status | Porção disabled is existing behavior | Inline rows; `--color-category-resale*`, `--color-bg-muted` | AC-01, MV-01 |
| 🍦 MRP / `MRP / Product registration / Resale / Validation errors / Desktop` (`H-cGSxLy64`, 2026-12-22T22:36:31Z) | Same, submit with invalid rows | 1440×1140 | Messages under each field: `Já existe uma embalagem com este nome neste produto.`, `Informe uma quantidade maior que zero, com até três casas decimais.`, `Informe um preço válido, com até duas casas decimais.` | Danger outline; `Criar produto` stays enabled | The frame shows `0,00` as an invalid price. FR-03 keeps `0,00` valid; the price message applies to an empty or malformed price | `--color-danger` | AC-02, AC-03, MV-01 |
| 🍦 MRP / `MRP / Product registration / Resale and accompaniment / Desktop` (`aqyf60HOug`, 2026-12-22T22:36:31Z) | Revenda + Acompanhamento | 1440×1050 | `Preço como acompanhamento` field plus the packaging section, whose helper ends `…não é vendido como revenda no PDV.` | Both categories selected | Accompaniment price is independent of the packaging prices | `--color-category-accompaniment*` | AC-01, MV-01 |
| 🍦 MRP / `MRP / Product registration / Resale and accompaniment / Mobile` (`2blJOMp_Wy`, 2026-12-22T22:36:31Z) | Same at 390 px | 390×1160 | Each row is a stacked card `Embalagem 1` with trash in its header; fields stacked | — | The 30×30 trash is below 44 px: implement a 44×44 target (permitted deviation) | Inline | AC-01, MV-01 |
| 🍦 MRP / `MRP / Product registration / Resale / Price mode card / Desktop` (`rieTLuVMid`, 2026-12-22T23:54:04Z) | `/products/new`, the two states of the packaging card | 1200×557 | `Preço de revenda`, one `Preço` field, the helper `Opcional. Cada venda baixa 1 un do estoque. …` and `Vender também em pacotes ou caixas`; then the packaging rows | Takes the place of the one-row state in the frames above | — | Inline | AC-31 |
| 🍦 MRP / `MRP / Product detail / Pricing tab / Resale / Single price / Desktop` (`jEEDpiTLEh`, 2026-12-22T23:34:38Z) | `/products/$productId/prices`, Manager | 1200×581 | Single stock: title, helper, price field, status switch, action. By-brand: each brand with its price field, switch and action; a brand without a price has no switch | Saved on leaving the field; the switch applies at once, with `Ativa` and `Inativa · fora do PDV` | The brands make one table with `Marca`, `Preço` and `Status` headings while every brand has a single price; otherwise each brand has its own block | Inline | AC-31 |
| 🍦 MRP / `MRP / Product detail / Pricing tab / Resale / Single stock / Desktop` (`Hz51If_nZs`, 2026-12-19T23:38:04Z) | `/products/$productId/prices`, Manager | 1560×900 | Card `Embalagens de venda (3)` with description; table NOME, QUANTIDADE, PREÇO, STATUS, AÇÕES; inactive row `Inativa · fora do PDV`; info callout about active packagings; primary `Adicionar embalagem` | Row switch, `Editar`, `Remover`; inactive rows muted | No warning on the last active switch (D-05) | `Sale Packaging Row` (manager). Hardcoded `#F1F5F9` and `#86EFAC` map to the existing tab and status tokens | AC-09, AC-11, MV-02 |
| 🍦 MRP / `MRP / Product detail / Pricing tab / Sale packagings card / By brand / Desktop` (`NsfRgptVrb`, 2026-12-19T23:38:49Z) | Same, By-brand | 1200×858 | `Embalagens de venda (3 marcas)`; one block per brand with `Marca principal`, `N embalagens · M inativa`; empty brand with `Fora do PDV` and `Nenhuma embalagem de venda` and its body; note on purchase packaging independence | Secondary add per brand, primary add in the empty brand | Card only; the dialog title names the brand when By-brand (`… da marca Kibon`) | `Sale Packaging Row`, `--color-warning*` | AC-09, MV-02 |
| 🍦 MRP / `MRP / Product detail / Pricing tab / Sale packagings card / Operator / Desktop` (`esZEQlovUO`, 2026-12-19T23:38:52Z) | Same, Operator | 1200×359 | Description `… Só gerentes podem alterar as embalagens.`; no AÇÕES column; badges `Ativa` and `Inativa · fora do PDV` | Read-only | By-brand Operator follows the By-brand layout without actions | `Sale Packaging Row` (operator) | AC-09, MV-02 |
| 🍦 MRP / `MRP / Product detail / Pricing tab / Dialog / Add sale packaging / Desktop` (`Dnz9TY6rJA`, 2026-12-19T23:41:23Z) | Add dialog | 520×388 | `Adicionar embalagem de venda`, subtitle with the product; Nome, Quantidade with unit, `Preço de venda`; info `Cada <nome> vendido baixa <q> <un> do estoque.`; `Cancelar`, `Adicionar embalagem` | Close | No status field; new packagings are active | Icon tile `--color-primary-soft` | AC-06, AC-10, MV-02 |
| 🍦 MRP / `MRP / Product detail / Pricing tab / Dialog / Add sale packaging / Validation errors / Desktop` (`86QQQjtSVW`, 2026-12-19T23:41:26Z) | Add dialog, errors | 520×397 | The three registration messages under their fields; info line hidden | Primary stays enabled | Same `0,00` note as `H-cGSxLy64` | `--color-danger` | AC-10, MV-02 |
| 🍦 MRP / `MRP / Product detail / Pricing tab / Dialog / Edit sale packaging / Desktop` (`TLtSqwXdnG`, 2026-12-19T23:41:28Z) | Edit dialog | 520×521 | `Editar embalagem de venda`; fields; `Status da embalagem` switch with `Embalagens inativas não aparecem no PDV e continuam cadastradas.`; info adding `As vendas já registradas não mudam.`; `Salvar alterações` | Switch on/off | Combo effect of deactivating is not shown; it follows FR-17 | Switch `--color-success-vivid` | AC-07, MV-02 |
| 🍦 MRP / `MRP / Product detail / Pricing tab / Dialog / Remove sale packaging / Desktop` (`0VbKsmtPl4`, 2026-12-20T00:06:52Z) | Remove, Combos affected | 440×387 | `Remover <nome>?`, `Esta ação não pode ser desfeita.`, body, `N combos exigem esta embalagem e serão desativados:` with names, recovery hint, `Remover e desativar combos` | Destructive primary | — | `--color-danger-soft`, `--color-danger-vivid` | AC-12, MV-02 |
| 🍦 MRP / `MRP / Product detail / Pricing tab / Dialog / Remove sale packaging / No combos / Desktop` (`z5SqXVN8S7`, 2026-12-20T00:06:52Z) | Remove, no Combos | 440×291 | Same header and body; `Nenhum combo exige esta embalagem.`; `Remover embalagem` | Destructive primary | — | Inline | AC-12, MV-02 |
| 🍦 MRP / `MRP / Product detail / Settings tab / Dialog / Block / Resale / Desktop` (`T4KPCYpoz0`, 2026-12-21T20:50:57Z) | Settings, removing Revenda | 520×329 | `Categoria Revenda em uso`, `Este produto tem embalagens de venda configuradas.`; list `Marca — Embalagem · R$ x`; `Ver embalagens`, `Entendi` | Blocking | The list shows every packaging, active and inactive; the frame's sample is partial | `--color-warning-soft` | AC-16, MV-03 |
| 🍦 MRP / `MRP / Product detail / Settings tab / Dialog / Unit change notice / Desktop` (`7apaCb2drH`, 2026-12-21T20:54:54Z) | — | 440×242 | Reference copy only | — | Not implemented: the code has no notice step, and the impact dialog is the confirmation surface. Its title and scope differ from `1OtaOq45-m`; the impact dialog wins | — | none |
| 🍦 MRP / `MRP / Product detail / Settings tab / Dialog / Unit change impact / Desktop` (`1OtaOq45-m`, 2026-12-21T21:03:47Z) | Settings, unit change | 520×535 | `Alterar unidade de estoque`; `g → kg` block; `O que será atualizado`: categories with counts; under `Embalagens de venda N`, rows `<Marca · >Nome · <q> <old> → <q> <new>` with the new value in `--color-warning` 700; `Sem impacto: …`; no footnote; `Alterar unidade` | Cancel, confirm | Remaining review P2/P3 (bare `Saldos` count, primary button, text arrow) accepted | Inline | AC-15, MV-03 |
| 🍦 MRP / `MRP / Products / Dialog / Remove product / Desktop` (`6XSBwgaZNY`, 2026-12-21T20:52:45Z) | Product removal | 560×385 | Impact row `N embalagens de venda` with the `package` icon | Destructive | Sizes and packagings together is sample data | `--color-danger*` (pre-existing) | AC-17 |
| 🍦 MRP / `MRP / Product detail / Accompaniments tab / Dialog / Link accompaniment / Price suggestion / Desktop` (`DxLhaj8Htz`, 2026-12-21T20:57:26Z) | Link dialog, no saved price | 520×894 | Price prefilled with the proposal and the hint `Sugestão: preço da embalagem de venda Unidade (1 un).` under the price help | — | The packaging name comes from the proposal; By-brand copy per the UI section. The units of the sample are illustrative | Inline | AC-14 |
| 🧾 PDV / `PDV / New sale / Dialog / Resale configuration / Single stock / Desktop` (`HK9cRHq-To`, 2026-12-21T18:22:32Z) | Resale dialog, Single stock | 600×587 | `1. Embalagem` `N embalagens · Obrigatório`; option cards with `Baixa <q> <un> do estoque`, price, `N disponíveis`; `2. Quantidade` with `<n> × <Embalagem>: a baixa será de <total> <un> do estoque.`; price block; `Adicionar ao carrinho · R$ x` | Selected option, stepper | Quantity beyond availability is limited by the stepper as today | `Resale Configuration`, `Resale Option Card` | AC-21, MV-04 |
| 🧾 PDV / `PDV / New sale / Dialog / Resale configuration / Single stock / Single option / Desktop` (`266TuKs-0Q`, 2026-12-21T18:22:36Z) | One selectable packaging | 600×612 | Selected option; disabled option `Estoque insuficiente: restam <n> <un>`; note `<Embalagem> é a única embalagem disponível e já está selecionada.` | Auto-select, disabled | Count includes disabled options | Same | AC-21, MV-04 |
| 🧾 PDV / `PDV / New sale / Dialog / Resale configuration / By brand / Desktop` (`PwGllEyy3D`, 2026-12-21T18:22:39Z) | By-brand ready | 600×715 | `1. Marca` cards with packaging count and stock, `Sem estoque` disabled; `2. Embalagem` `N embalagens da <Marca>`; `3. Quantidade` with `… no estoque da marca <Marca>.` | Brand and packaging selected | — | Same | AC-21, MV-04 |
| 🧾 PDV / `PDV / New sale / Dialog / Resale configuration / By brand / No selection / Desktop` (`bVHoiaenWe`, 2026-12-21T18:22:52Z) | By-brand, opened | 600×550 | No brand selected even with one in stock; dashed placeholder `Escolha uma marca para ver as embalagens dela.`; footer `Falta escolher a marca e a embalagem.` and disabled CTA | CTA disabled | Brands are never auto-selected; packagings are, when one is selectable | Same | AC-21, MV-04 |
| 🧾 PDV / `PDV / New sale / Cart / Items with sale packaging / Desktop` (`uBI4dFu2-O`, 2026-12-19T23:49:44Z) | Cart lines | 390×406 | Line text `<Marca · >Embalagem · baixa <q> <un> cada`; each line shows its packaging | Edit, remove, stepper | Unit prices in this frame include the channel; the cart keeps its current base-price presentation (as `Sjszt88Vy3`); only the line text is taken from here | `Cart Item` | AC-22, MV-04 |
| 🧾 PDV / `PDV / Discounts / Dialog / Add product / Resale / Desktop` (`tXhnjsVoul`, 2026-12-19T23:51:44Z) | Combo Add product, Resale | 900×546 | List row `Revenda · <Marca> · <Embalagem>`; `Marca` chips with packaging counts; `Embalagem` with `O combo exige exatamente esta embalagem.` and `<q> <un> · R$ x`; quantity, unit price, subtotal; `Adicionar ao combo` | Selected chips | Inactive packagings are not offered. The `Revenda` pill uses the resale tokens (the frame's portion tokens are a drawing slip) | Inline | AC-27, MV-05 |
| 🧾 PDV / `PDV / New sale / Desktop` (`Sjszt88Vy3`, 2026-12-21T21:03:47Z) | `/sales/new` | 1481×1050 | Resale cards: `<Marca · >N embalagens` and `A partir de R$ x`, or `<Marca · >Embalagem` and plain price; cart line `Kibon · Unidade · baixa 1 un cada` | Added, available, out-of-stock card states | "A partir de" uses the lowest selectable packaging (D-08) | Existing card; `Payment Method Selector` | AC-20, AC-22, MV-04 |
| 🧾 PDV / `PDV / New sale / Mobile` (`2TuePyiuhm`, 2026-12-21T21:03:47Z) | `/sales/new` at 390 px | 390×844 | Same card copy in the two-column grid | — | No mobile Resale dialog frame: the dialog keeps its current responsive layout | `Mobile Top Bar` (excluded as today) | AC-20, MV-04 |
| 🧾 PDV / `PDV / New sale / Cart / Mobile` (`JUXY5h0HUK`, 2026-12-21T20:49:01Z) | Cart at 390 px | 390×844 | Line text as desktop | 44 px controls | Edit reopens the dialog (FR-12) | — | AC-22, MV-04 |
| 🧾 PDV / `PDV / New sale / Search with unavailable products / Desktop` (`_5PdeXaX3K`, 2026-12-21T21:04:28Z) | Name search | 1632×1050 | `Frooty · Unidade` `Sem estoque`; a Resale without an active packaging shows only the brand, `Preço não definido` and `Sem preço` | Disabled cards | Matches PDV PRQ-02: shown only in a name search | — | AC-05, AC-20, MV-04 |
| 🧾 PDV / `PDV / Order detail / Desktop` (`llb-po6tHB`, 2026-12-21T20:49:31Z) | `/orders/$orderId` | 1481×1050 | Resale line configuration `Kibon · Unidade` | Read-only | Write-off quantity is not shown on orders | Existing | AC-26, MV-04 |
| 🧾 PDV / `PDV / Order detail / Mobile` (`pXugJaeDFa`, 2026-12-21T20:49:31Z) | Detail at 390 px | 390×856 | `Kibon · Unidade · 1 × R$ 6,00` | — | — | Existing | AC-26, MV-04 |
| 🧾 PDV / `PDV / Order detail / Print A4 / Registered / Desktop` (`raIsKmnaK_`, 2026-12-21T20:49:37Z) | A4 print | 794×1123 | `Kibon · Unidade` under the product | Print | — | `order-print.css` | AC-26, MV-04 |
| 🧾 PDV / `PDV / Order detail / Print 80 mm / Registered / Desktop` (`tFTTSt21DZ`, 2026-12-21T20:49:37Z) | 80 mm print | 302×773 | Same | Print | — | `order-print.css` | AC-26, MV-04 |
| 🧾 PDV / `PDV / New sale / Order registered / Desktop` (`KIUqwy2Oub`, 2026-12-21T20:49:58Z) | Success screen | 1481×1050 | `Kibon · Unidade · 1 un.` (line quantity) | Static | — | Existing | AC-26, MV-04 |
| Components `Sale Packaging Row` (`cgn6of97as`, rev 2, 2026-12-19T23:41:20Z), `Resale Configuration` (`c47pxnzs5f`, rev 6, 2026-12-21T18:22:15Z), `Resale Option Card` (`cjvytqlhtr`, rev 5, 2026-12-21T18:22:14Z) | Building blocks | — | Row: status, manager/operator modes. Dialog: stock single/by-brand, states ready/no-selection. Option card: default/selected/disabled, brand/packaging | — | The `no-packaging` dialog state is not reachable: a Resale without an active packaging cannot be opened | — | AC-09, AC-21 |

**Required states and viewports.**

- **Desktop:** desktop frames are compared at their viewport.
- **Mobile:** mobile frames are compared at 390 px.
- **Surfaces with no mobile frame:** Preços, the MRP dialogs, the Resale dialog and the Combo
  dialog keep the existing responsive behavior of their current surfaces.
- **Permitted deviations:**
  - 44×44 touch targets where a frame draws smaller ones;
  - existing design tokens where a frame hardcodes a colour;
  - existing shared components (`Switch`, `Dialog`, inputs) where a frame draws them inline.

**Deferred and pre-existing items.** These are not required before implementation:

- **Review leftovers on `1OtaOq45-m`:** P2 and P3 items from the design review.
- **Older debt:** the pre-existing contrast and dialog-header issues in the Exclusions.
- **Combo discount on order detail:** no frame shows it. Order detail keeps its current Combo
  presentation.

## 3. Technical Contract

### packages/core

#### Domain

**Entity (proposed)** — `packages/core/src/mrp/domain/entities/sale-packaging.ts`, replacing
`ResaleConfiguration`:

```ts
export type SalePackaging = Entity & {
  establishmentId: string
  productId: string
  brandId?: string      // set for By-brand lists only
  name: string          // stored trimmed
  quantity: number      // product stock unit, > 0, ≤ 3 decimals
  price: number         // ≥ 0, ≤ 2 decimals
  isActive: boolean
  position: number      // D-06, ≥ 0, unique order inside its list
  createdAt: Date
  updatedAt: Date
}
```

**Structures (proposed, adjustable names):**

- `SalePackagingCreate` = `Omit<SalePackaging, 'id' | 'createdAt' | 'updatedAt'>`;
- `SalePackagingUpdate` = `Partial<Pick<SalePackaging, 'name' | 'quantity' | 'price' | 'isActive'>>`;
- `SalePackagingInput` = `{ name: string; quantity: number; price: number }`, used by
  registration and add;
- `UpdateSalePackagingInput` = `{ name?: string; quantity?: number; price?: number; isActive?: boolean }`;
- `SalePackagingPricing` replaces `ResalePricing`:

  ```ts
  export type SalePackagingPricing = {
    brand?: Brand               // By-brand list owner
    isPrimaryBrand: boolean
    salePackagings: readonly SalePackaging[]   // D-06 order
  }
  ```

  `ProductPricingDetails.resale` becomes `salePackagingLists: readonly SalePackagingPricing[]`.
  It has one list for Single stock and one per brand for By-brand, in brand order.
- `SalePackagingRemovalImpact` = `{ salePackagingName: string; combos: readonly { discountId: string; name: string; status: DiscountStatus }[] }`;
- `ProductUnitChangePreview.affected.salePackagings: readonly { salePackagingId: string; name: string; brandName?: string; quantity: number }[]`.
- **Renamed fields:**
  - `ProductRemovalImpact.removable.resaleConfigurations` → `salePackagings`;
  - `ProductCategoryDependency` kind `resale-configuration` → `sale-packaging`, with `salePackagingCount`;
  - `RegisterProductInput.resalePrice` → `salePackagings?: readonly SalePackagingInput[]`;
  - `ProductSalesConfiguration.resaleConfigurations` → `salePackagings?: readonly { salePackagingId; brandId?; brandName?; name; quantity; price; isActive }[]`. Every producer sets it. It is absent only in events serialized before `0038`, and that absence is the legacy marker that the transport schema and the use case share. Until the contract step, `ProductSalesConfiguration` also keeps the deprecated optional `resaleConfigurations` (its current shape), which no producer sets, so tests can build the real pre-release payload from the Core class;
  - `ProductSalesConfigurationSource.resaleConfigurations` → `salePackagings`.

**PDV structures (existing; partial changes):**

```ts
// sales-catalog-sale-packaging.ts (proposed)
export type SalesCatalogSalePackaging = {
  readonly salePackagingId: string
  readonly name: string
  readonly quantity: number
  readonly basePrice: number
  readonly isActive: boolean
  readonly isAvailable: boolean   // active and balance ≥ quantity
}
// SalesCatalogProduct: remove `resalePrice`; add `salePackagings` (Single stock list)
// SalesCatalogBrand: remove `basePrice`; add `salePackagings`
// CartLineInput: add `salePackagingId?: string` (required for Resale by the schema and Core)
// order-preview.ts: ResalePreviewLine gains `salePackagingId: string`;
//   PortionPreviewLine gains `salePackagingId?: never`. Preview and registration bodies,
//   token canonicalization and OrderCostProvider.resolve all read these lines.
// OrderLine: add `salePackaging?: SalePackagingSnapshot`
export type SalePackagingSnapshot = {
  readonly salePackagingId: string
  readonly name: string
  readonly quantity: number   // stock units consumed per unit sold
}
// ResaleDiscountComponent: add `salePackagingId?: string` (absent only for D-02 orphans)
```

`DiscountSnapshot` Resale components carry `salePackagingId`. Consumption is `round3(salePackaging.quantity × line.quantity)`, computed once in
`OrderLinePriceStrategy`. The cost provider looks the packaging quantity up by
`salePackagingId`.

**Errors:** the existing shared errors only, as the size flows use them:

- `BadRequestError` for invalid values, mode or a missing brand;
- `ConflictError` for duplicate names;
- `NotFoundError`;
- `AuthorizationError`.

PDV order conflicts reuse the existing order conflict reasons (unavailable configuration, stock
shortage, stale price).

**Events:** `ProductSalesConfigurationChangedEvent` keeps its name and topic. Its payload changes
as described above.

#### Use cases

| Use case | Input → result | Contract |
| --- | --- | --- |
| `RegisterSalePackagingUseCase` (new) | `{ actor, productId, brandId?, input: SalePackagingInput }` → `ProductPricingDetails` | Manager only. Product in establishment and Resale. Single stock: no `brandId`. By-brand: `brandId` of the product. Values via `SalePackagingValidationStrategy`. Name unique in its list ignoring case (`ConflictError`). Active, `position = max + 1`. Publishes the sales configuration event in the same transaction. |
| `UpdateSalePackagingUseCase` (new) | `{ actor, productId, salePackagingId, input: UpdateSalePackagingInput }` → `ProductPricingDetails` | Same checks. Allows deactivating the last active packaging (unlike sizes). Publishes the event. |
| `RemoveSalePackagingUseCase` (new) | `{ actor, productId, salePackagingId }` → `ProductPricingDetails` | Deletes it and publishes the event. PDV deactivates Combos asynchronously (D-04). |
| `GetSalePackagingRemovalImpactUseCase` (new) | `{ actor, productId, salePackagingId }` → `SalePackagingRemovalImpact` | Manager only. Reads Combos through `SalePackagingCombosProvider` (D-03). |
| `RegisterProductUseCase` | as today | Validates every packaging before writing (strategy plus duplicate check ignoring case). Creates them at positions 0..n inside the existing transaction. Rejects packagings for non-Resale or By-brand products (400). |
| `GetProductPricingUseCase` | as today | Builds `salePackagingLists`. The proposal (FR-07) is the first active packaging with `quantity === 1` in D-06 order, product or main brand. |
| `PreviewProductUnitChangeUseCase` | as today | Adds `salePackagings` with brand name and quantity. |
| `ChangeProductCategoriesUseCase`, `PreviewProductCategoryRemovalUseCase` | as today | Resale dependency `sale-packaging` counts packagings. |
| `GetProductRemovalImpactUseCase`, `RemoveProductUseCase` | as today | Count and remove packagings. |
| `RemoveProductBrandUseCase` | as today | Packagings go with the brand (DB cascade). The event payload omits them. |
| `RevalidateCombosForProductUseCase` (PDV) | as today | For each active Combo using the product, a Resale component is valid only when its `salePackagingId` is among the payload's active packagings with the component's brand. A missing id or a legacy payload (no `salePackagings` key) skips the packaging check (FR-17). |
| `ListCombosUseCase`, `RegisterComboUseCase`, `ReviseComboUseCase`, `ReactivateComboUseCase` (PDV) | as today | Validate and describe the packaging (FR-16). `configurationName` becomes `Marca · Embalagem`, or the packaging name. |
| `RegisterOrderUseCase` (PDV) | as today | Catalog, Combo and replay keys include `salePackagingId`. Lines snapshot the packaging. |
| `PreviewOrderUseCase`, `ListOrderCatalogUseCase` (PDV) | unchanged source | Packaging behavior reaches them through the changed strategies, structures and catalog provider. Only their tests change. |

Business rules stay in these use cases and their existing strategies:

- `SalesCatalogAvailabilityStrategy`;
- `OrderLinePriceStrategy`;
- `OrderCartPricingStrategy`;
- `OrderPreviewInputValidationStrategy`;
- `ComboAllocationStrategy`;
- `ProductSalesConfigurationStrategy`.

They change in place. The new `SalePackagingValidationStrategy` mirrors
`ProductSizeValidationStrategy` and replaces `ResalePriceValidationStrategy`.

#### Interfaces

- **`SalePackagingsRepository` (new)** takes over every use of `ResaleConfigurationsRepository`, which keeps only `removeAll()` until the contract step. It provides:
  - `add`, `addMany`;
  - `findById`;
  - `findManyByProductId` (D-06 order);
  - `findManyByProductAndBrand`;
  - `countByProductId`;
  - `replace`, `remove`, `removeByProductId`, `removeAll`;
  - `findMaxPosition`.
- **`MrpDatabaseRepositories`:** exposes `salePackagingsRepository`.
- **`SalePackagingCombosProvider` (new, MRP):** provides
  `findCombosRequiring({ establishmentId, productId, salePackagingId })`, returning
  `{ discountId, name, status }[]`. The server provides it. The use case never imports PDV.
- **`MrpService` (web contract):**
  - removes `saveProductResaleConfiguration`;
  - adds `registerSalePackaging(productId, input, brandId?)`;
  - adds `updateSalePackaging(productId, salePackagingId, input)`;
  - adds `removeSalePackaging(productId, salePackagingId)`;
  - adds `getSalePackagingRemovalImpact(productId, salePackagingId)`.
- **`ProductTelemetryFieldName<'product_creation'>`:** replaces `resalePrice` with
  `salePackagings`, `salePackagings.*.name`, `salePackagings.*.quantity` and
  `salePackagings.*.price`.

### packages/validation

- **New `mrp/register-sale-packaging-schema.ts`:** strict `{ name, quantity, price }` with the
  size bounds:
  - name trimmed, 1–120 characters;
  - quantity positive, below 10^15, 3 decimals;
  - price non-negative, below 10^16, 2 decimals.

  The new `mrp/update-sale-packaging-schema.ts` is partial, adds `isActive`, and needs at least
  one field (as the size schemas are split).
- **`mrp/register-product-schema.ts`:** `resalePrice` → `salePackagings` (optional array of the
  register sale packaging object). Duplicate names are left to Core.
- **`mrp/product-sales-configuration-changed-event-schema.ts`:** the payload accepts either the
  new `salePackagings` array or the pre-release `resaleConfigurations` array (FR-17), exactly one of
  them. Both fields exist in the Core payload type, so the transport and domain payloads describe
  the same fields. A payload without `salePackagings` is legacy.
- **PDV schemas:**
  - `pdv/preview-order-schema.ts` and `pdv/register-order-schema.ts`: a Resale line requires a
    `salePackagingId` uuid. A Portion line rejects it.
  - `pdv/save-combo-schema.ts`: `resaleComponentSchema` requires `salePackagingId`.
- **Web form schemas:**
  - New `web/sale-packaging-form-schema.ts`: string fields in pt-BR format with the frame messages
    `Informe o nome da embalagem.` (empty name),
    `Informe uma quantidade maior que zero, com até três casas decimais.`,
    `Informe um preço válido, com até duas casas decimais.` (empty or malformed), and
    `Já existe uma embalagem com este nome neste produto.` (local or server duplicate).
  - `web/product-registration-form-schema.ts`: rows are checked by a helper that applies D-07,
    partial-row and duplicate rules. The helper keeps `superRefine` within the function-length
    rule.
  - `web/product-pricing-search-schema.ts`: `focus` becomes `'sizes' | 'sale-packagings'`.
    `resale` is caught to `sale-packagings`.
  - `web/product-settings-search-schema.ts`: only if it refers to the old focus value.
  - `web/product-creation-telemetry-payload-schema.ts`: the new field names.
- **Removed:**
  - `mrp/resale-price-schema.ts`;
  - `mrp/save-product-resale-configuration-schema.ts`;
  - `web/resale-configuration-form-schema.ts`.

  `index.ts` exports follow.

### apps/server

#### REST

All new routes sit under the existing `MrpController` (`/products`). They are Manager only and
return `ProductPricingResponseDto` unless noted:

| Method and path | Success | Errors |
| --- | --- | --- |
| `POST /products/:productId/sale-packagings` | 201 | 400 mode/values, 404 product, 409 name, 422 body |
| `POST /products/:productId/brands/:brandId/sale-packagings` | 201 | 400, 404 product/brand, 409, 422 |
| `PATCH /products/:productId/sale-packagings/:salePackagingId` | 200 | 400, 404, 409, 422 |
| `DELETE /products/:productId/sale-packagings/:salePackagingId` | 200 | 404 |
| `GET /products/:productId/sale-packagings/:salePackagingId/removal-impact` | 200 `SalePackagingRemovalImpactResponseDto` | 404 |

All return 401 without a session and 403 for an Operator.

- **Removed routes:** `PUT /products/:productId/resale-configuration` and
  `PUT /products/:productId/brands/:brandId/resale-configuration`.
- **Changed DTOs:**
  - `ProductPricingResponseDto`: `salePackagingLists`;
  - `ProductUnitChangePreviewResponseDto`: `affected.salePackagings`;
  - `ProductRemovalImpactResponseDto`: `salePackagings`;
  - `ProductCategoryRemovalImpactResponseDto`: dependency kind `sale-packaging`;
  - `SalesCatalogProductResponseDto` and `SalesCatalogBrandResponseDto`: `salePackagings`;
  - `OrderResponseDto`: line `salePackaging?`;
  - `ComboResponseDto`: component `salePackagingId?` and its description.
- **`.rest` examples** (`apps/server/rest-client/mrp/products.rest`, `pdv/orders.rest`,
  `pdv/discounts.rest`) cover every new route and outcome, drop the removed ones, and add
  `salePackagingId` to Resale lines and components.

#### Database

**New table `sale_packagings`** (`sale-packaging-model.ts`):

| Column | Type | Rule |
| --- | --- | --- |
| `id` | uuid | primary key |
| `establishment_id` | uuid not null | tenant |
| `product_id` | uuid not null | FK `products.id` on delete cascade |
| `brand_id` | uuid null | FK `product_brands.id` on delete cascade |
| `name` | text not null | trimmed |
| `quantity` | numeric(18,3) not null | check `> 0` |
| `price` | numeric(18,2) not null | check `>= 0` |
| `is_active` | boolean not null | default `true` |
| `position` | integer not null | check `>= 0` |
| `created_at`, `updated_at` | timestamptz not null | — |

**Indexes on `sale_packagings`:**

- `(establishment_id, product_id, brand_id, position)`;
- unique `(establishment_id, product_id, lower(btrim(name)))` where `brand_id is null`;
- unique `(establishment_id, product_id, brand_id, lower(btrim(name)))` where
  `brand_id is not null`.

A unique-index violation is translated to `ConflictError`, as for sizes.

**PDV columns:**

- **`discount_components`:** `sale_packaging_id uuid null`. The kind check becomes:
  - Portion: size set, brand null, packaging null;
  - Resale: size null.
- **`order_discount_components`:** `sale_packaging_id uuid null`, with the same check.
- **`order_lines`:** `sale_packaging_id uuid null`, `sale_packaging_name text null` and
  `sale_packaging_quantity numeric(18,3) null`.
  - New check `pdv_order_lines_sale_packaging_fields_valid`: the three columns are all null, or
    all set with `kind = 'resale'` and quantity `> 0`.
  - Lines from before the migration stay null (FR-14).

**Migration `0038_resale_sale_packagings`:**

- Generate it with
  `pnpm --filter server db:migration:generate --name resale_sale_packagings` after the model
  changes.
  - `resale-configuration-model.ts` stays in the Drizzle schema, unchanged and unused by
    repositories, so the generator emits no drop and no rename prompt. The generator output is
    `CREATE TABLE "sale_packagings"`, the new columns, foreign keys, indexes and checks.
  - If drizzle-kit still asks whether a table was created or renamed, answer **create**. If the
    output contains any `DROP`, stop and record a finding.
- Append the backfill at the end of the generated file, after every statement it depends on,
  following the `0030` and `0012` precedent. The migrator runs the file in one transaction.

  The backfill steps are:
  1. Insert into `sale_packagings` one row per `resale_configurations` row: `gen_random_uuid()`,
     the same establishment, product and brand, name `Unidade`, quantity `1`, the same price,
     `is_active`, `created_at` and `updated_at`, and position `0`.
  2. Set `discount_components.sale_packaging_id` for `kind = 'resale'` from the packaging with
     the same establishment (through `discounts`), product and brand (`is not distinct from`).
  3. Set `discounts.status = 'inactive'` for every Combo that still has a Resale component with a
     null packaging (D-02).
  4. Leave `order_discount_components`, `order_lines` and `resale_configurations` untouched.
     History keeps null.
- Any other generated diff is a finding, not part of this delivery.
- **Contract step (later issue):** drop `resale_configurations`, its model, the reduced
  repository and the deprecated `resaleConfigurations` event field once this release is live
  everywhere.

**Repositories and mappers:**

- New `DrizzleSalePackagingsRepository`, `DrizzleSalePackagingMapper` and the row type.
- `DrizzleProductSalesConfigurationSourcesRepository` loads packagings.
- The order mapper and repository write and read the line packaging columns and the Combo
  component packaging id.
- The discounts repository maps `salePackagingId`.
- Kept until the contract step: the model, and the repository reduced to `removeAll()`. The
  repository is `ResaleConfigurationsRepository` in Core and `DrizzleResaleConfigurationsRepository`
  in the server. `MrpSeeder.clear()` keeps emptying the kept table through it, as the seeder rule
  requires. Removed: the mapper and the row type.

**Seeds and fixtures:**

- `mrp-seeder.ts` and `shared/database/seed.ts` create packagings instead of the four Resale
  configurations: `Unidade` plus one pack.
- `mrp-module-fixture.ts` and `pdv-module-fixture.ts` gain helpers to register packagings and
  Resale lines with packagings.
- MV-06 builds `0037` data with SQL in a disposable local database. It never runs `db:seed`
  implicitly.

#### Messaging

`RevalidateCombosForProductJob` keeps its trigger and idempotency. It parses the event with the
schema above. The job test builds the legacy case as a `ProductSalesConfigurationChangedEvent`
whose payload has the real pre-release `resaleConfigurations` array and no `salePackagings`. It
sends that event's `name` and `payload`. Its retries are unchanged. The outbox
write stays in the MRP transaction of each packaging use case.

#### Provision

- **`apps/server/src/shared/provision/mrp-sale-packaging-combos/pdv-sale-packaging-combos-provider.ts`
  (new):** implements `SalePackagingCombosProvider`. It uses `DiscountsRepository.findManyByProductId`
  and filters components by `salePackagingId`. The focused module
  `mrp-sale-packaging-combos-provision.module.ts` registers it under the new
  `MRP_PROVIDERS.salePackagingCombos` token, imports only `PdvDatabaseModule`, and is imported by
  `MrpModule`, as `IdentityModule` imports `GlobalSearchProvisionModule`. The base
  `ProvisionModule` is unchanged.
- **`.dependency-cruiser.mjs`:** add the two files to the `server-shared-boundary` exemption,
  plus rules mirroring the global-search ones. The module may import only the PDV database
  module and the MRP and PDV constants. The adapter may import only `@/pdv/constants` and Core.
- **`mrp-sales-catalog-provider.ts`:** builds `salePackagings` per product or brand in D-06
  order. A packaging is available when it is active and the balance is ≥ its quantity.
- **Consumption:** it is computed once, in Core (`OrderLinePriceStrategy`), as packaging
  quantity × quantity. It travels in the `OrderRegisteredEvent` consumptions, which
  `mrp-stock-provider.ts` forwards unchanged, so that file does not change.
- **`mrp-order-cost-provider.ts`:** it reads each Resale line's packaging by `salePackagingId`
  from MRP and multiplies the unit cost by its quantity. This is the same quantity lookup it
  does for sizes; no business rule moves into the provider.
- **`pdv/provision/preview-token/node-preview-token-service.ts`:** token version 3.
  `canonicalizeInput` includes `salePackagingId` per Resale line, so a token binds its packaging.
  `verify` keeps today's semantics: an input mismatch or an unknown version is `'invalid'` (400 in
  `RegisterOrderUseCase`). Only `'stale'` leads to repricing.

### apps/web

#### UI

- **Registration (`product-registration-page`):**
  - A new `product-sale-packaging-fields/` section with a row component replaces
    `product-sale-price-fields/` for Resale. The Accompaniment price field stays, as
    `accompaniment-price-field` inside the form.
  - Rows use whole-array `setValue`, like sizes.
  - The page hook builds `salePackagings` per D-07.
  - Telemetry uses the new field names.
- **Preços (`product-pricing-slot`):**
  - `product-sale-packagings-card/` (table, rows with an inline `Switch`, empty state, read-only
    variant) replaces `product-resale-settings-card/`.
  - `sale-packaging-dialog/` handles Add and Edit. Edit includes the status switch.
  - `remove-sale-packaging-dialog/` loads the impact and shows the Combos or no-Combos variant.
  - `action-dialogs/` and the slot hook wire them in.
  - Focus `sale-packagings` scrolls to the card, keyed by `id`, not by heading text.
- **Settings:**
  - `unit-change-dialog/` lists packagings with before → after and the `Sem impacto` line, and
    drops the footnote.
  - `category-dependency-dialog/`: the `sale-packaging` item label and path.
  - The Block / Resale dialog lists packagings with `Ver embalagens`.
  - `remove-product-dialog/`: `Embalagens de venda`.
- **Accompaniment:** `price-suggestion` copy becomes
  `Sugestão: preço da embalagem de venda Unidade (1 un).`, or for By-brand
  `Sugestão: preço da embalagem Unidade (1 un) da marca principal.`. The packaging name comes
  from the proposal.
- **PDV New sale:**
  - **Resale dialog:** `resale-configuration-dialog/` adds the `Embalagem` option group. By-brand
    starts with no brand selected (D-14). A disabled option states its reason. The
    CTA is gated.
  - **Catalog:** `new-sale-catalog-card` shows the price per D-08.
  - **Cart:** `new-sale-cart` shows the line text. The cart and page hooks carry
    `salePackagingId`. `new-sale-cart-storage.ts` moves to `STORAGE_VERSION = 3` and discards
    versions 1 and 2.
- **PDV Combo:** `combo-product-dialog/` lets the Manager pick brand and packaging for a Resale.
  The Combo form shows `Marca · Embalagem`.
- **PDV order surfaces:**
  - `order-confirmation` (`use-order-confirmation.ts`), `order-details-page/order-items` and
    `order-print-document` join `[size, brand, salePackaging]` names with ` · `.
  - The `'Unidade'` fallback is removed.
- **Accessibility:** option groups use radio semantics with names. Inline errors use
  `aria-describedby`. Switches have the packaging name in their accessible label.

#### Routes

`/_authenticated/products/$productId/prices` accepts `focus=sale-packagings`. An old
`focus=resale` link resolves to it.

#### REST

- **`apps/web/src/rest/services/mrp-service.ts`:** the new methods replace
  `saveProductResaleConfiguration`.
- **New hooks** in `apps/web/src/ui/mrp/hooks/`:
  - `use-register-sale-packaging-action.ts`;
  - `use-update-sale-packaging-action.ts`;
  - `use-remove-sale-packaging-action.ts`;
  - `use-sale-packaging-removal-impact-query.ts`.

  Each one invalidates the product pricing query on success, as the size hooks do.
- **Removed:** `use-save-product-resale-configuration-action.ts`.
- **PDV service:** its types flow from Core. Order and preview bodies carry `salePackagingId`.

### Path map

#### packages/core

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/core/src/mrp/domain/entities/sale-packaging.ts` | Create | FR-03, AC-04, AC-06 | Entity |
| `packages/core/src/mrp/domain/entities/resale-configuration.ts` | Remove | FR-09, AC-18 | Replaced by `SalePackaging` |
| `packages/core/src/mrp/domain/entities/index.ts` | Modify | FR-03, AC-06 | Exports |
| `packages/core/src/mrp/domain/entities/fakers/sale-packaging-faker.ts` | Create | FR-03, AC-06 | Test data |
| `packages/core/src/mrp/domain/entities/fakers/resale-configuration-faker.ts` | Remove | FR-09, AC-18 | Replaced |
| `packages/core/src/mrp/domain/entities/fakers/index.ts` | Modify | FR-03, AC-06 | Exports |
| `packages/core/src/mrp/domain/structures/sale-packaging-create.ts` | Create | FR-03, AC-06 | Create shape |
| `packages/core/src/mrp/domain/structures/sale-packaging-update.ts` | Create | FR-04, AC-07 | Update shape |
| `packages/core/src/mrp/domain/structures/sale-packaging-input.ts` | Create | FR-01, FR-04, AC-04, AC-06 | Registration and add input |
| `packages/core/src/mrp/domain/structures/update-sale-packaging-input.ts` | Create | FR-04, AC-07 | Update input |
| `packages/core/src/mrp/domain/structures/sale-packaging-pricing.ts` | Create | FR-05, AC-09 | Pricing list per product or brand |
| `packages/core/src/mrp/domain/structures/sale-packaging-removal-impact.ts` | Create | FR-06, AC-12 | Removal impact |
| `packages/core/src/mrp/domain/structures/resale-configuration-create.ts` | Remove | FR-09, AC-18 | Replaced |
| `packages/core/src/mrp/domain/structures/resale-configuration-update.ts` | Remove | FR-09, AC-18 | Replaced |
| `packages/core/src/mrp/domain/structures/save-product-resale-configuration-input.ts` | Remove | FR-09, AC-19 | Replaced |
| `packages/core/src/mrp/domain/structures/resale-pricing.ts` | Remove | FR-05, AC-09 | Replaced by `SalePackagingPricing` |
| `packages/core/src/mrp/domain/structures/product-pricing-details.ts` | Modify | FR-05, FR-07, AC-09, AC-14 | `salePackagingLists` |
| `packages/core/src/mrp/domain/structures/register-product-input.ts` | Modify | FR-01, FR-02, AC-04 | `salePackagings` |
| `packages/core/src/mrp/domain/structures/product-sales-configuration.ts` | Modify | FR-17, AC-29 | Event payload packagings |
| `packages/core/src/mrp/domain/structures/product-sales-configuration-source.ts` | Modify | FR-17, AC-29 | Source packagings |
| `packages/core/src/mrp/domain/structures/fakers/product-sales-configuration-source-faker.ts` | Modify | FR-17, AC-29 | Test data |
| `packages/core/src/mrp/domain/structures/product-unit-change-preview.ts` | Modify | FR-08, AC-15 | Packaging list |
| `packages/core/src/mrp/domain/structures/product-category-dependency.ts` | Modify | FR-08, AC-16 | `sale-packaging` kind |
| `packages/core/src/mrp/domain/structures/product-removal-impact.ts` | Modify | FR-08, AC-17 | `salePackagings` count |
| `packages/core/src/mrp/domain/structures/index.ts` | Modify | FR-03, AC-06 | Exports |
| `packages/core/src/mrp/domain/strategies/sale-packaging-validation-strategy.ts` | Create | FR-03, AC-04, AC-06 | Value rules |
| `packages/core/src/mrp/domain/strategies/resale-price-validation-strategy.ts` | Remove | FR-03, AC-06 | Replaced |
| `packages/core/src/mrp/domain/strategies/product-sales-configuration-strategy.ts` | Modify | FR-17, AC-29 | Build payload packagings |
| `packages/core/src/mrp/domain/strategies/index.ts` | Modify | FR-03, AC-06 | Exports |
| `packages/core/src/mrp/interfaces/sale-packagings-repository.ts` | Create | FR-03, FR-04, AC-06, AC-07 | Repository contract |
| `packages/core/src/mrp/interfaces/resale-configurations-repository.ts` | Modify | FR-09, AC-18 | Reduced to `removeAll()` until the contract step |
| `packages/core/src/mrp/interfaces/sale-packaging-combos-provider.ts` | Create | FR-06, AC-12 | PDV Combo reader |
| `packages/core/src/mrp/interfaces/mrp-database.ts` | Modify | FR-03, AC-06 | Repository in transaction |
| `packages/core/src/mrp/interfaces/mrp-service.ts` | Modify | FR-04, FR-06, AC-09, AC-12 | Web contract methods |
| `packages/core/src/mrp/interfaces/index.ts` | Modify | FR-06, AC-12 | Exports |
| `packages/core/src/mrp/use-cases/register-sale-packaging-use-case.ts` | Create | FR-03, FR-04, AC-06, AC-08 | Add |
| `packages/core/src/mrp/use-cases/update-sale-packaging-use-case.ts` | Create | FR-04, AC-07, AC-08 | Edit and status |
| `packages/core/src/mrp/use-cases/remove-sale-packaging-use-case.ts` | Create | FR-06, AC-08, AC-12 | Remove |
| `packages/core/src/mrp/use-cases/get-sale-packaging-removal-impact-use-case.ts` | Create | FR-06, AC-08, AC-12 | Impact |
| `packages/core/src/mrp/use-cases/save-product-resale-configuration-use-case.ts` | Remove | FR-09, AC-19 | Replaced |
| `packages/core/src/mrp/use-cases/register-product-use-case.ts` | Modify | FR-02, AC-04, AC-05 | Atomic packagings |
| `packages/core/src/mrp/use-cases/get-product-pricing-use-case.ts` | Modify | FR-05, FR-07, AC-09, AC-14 | Lists and proposal |
| `packages/core/src/mrp/use-cases/preview-product-unit-change-use-case.ts` | Modify | FR-08, AC-15 | Packaging list |
| `packages/core/src/mrp/use-cases/change-product-categories-use-case.ts` | Modify | FR-08, AC-16 | Dependency kind |
| `packages/core/src/mrp/use-cases/preview-product-category-removal-use-case.ts` | Modify | FR-08, AC-16 | Dependency kind |
| `packages/core/src/mrp/use-cases/get-product-removal-impact-use-case.ts` | Modify | FR-08, AC-17 | Packaging count |
| `packages/core/src/mrp/use-cases/remove-product-use-case.ts` | Modify | FR-08, AC-17 | Remove packagings |
| `packages/core/src/mrp/use-cases/remove-product-brand-use-case.ts` | Modify | FR-03, AC-13 | Event without the brand's packagings |
| `packages/core/src/mrp/use-cases/index.ts` | Modify | FR-04, AC-06 | Exports |
| `packages/core/src/mrp/use-cases/tests/register-sale-packaging-use-case.test.ts` | Create | FR-03, FR-04, AC-06, AC-08 | Add rules |
| `packages/core/src/mrp/use-cases/tests/update-sale-packaging-use-case.test.ts` | Create | FR-04, AC-07, AC-08 | Edit rules |
| `packages/core/src/mrp/use-cases/tests/remove-sale-packaging-use-case.test.ts` | Create | FR-06, AC-08, AC-12 | Removal and event |
| `packages/core/src/mrp/use-cases/tests/get-sale-packaging-removal-impact-use-case.test.ts` | Create | FR-06, AC-08, AC-12 | Impact |
| `packages/core/src/mrp/use-cases/tests/save-product-resale-configuration-use-case.test.ts` | Remove | FR-09, AC-19 | Replaced |
| `packages/core/src/mrp/use-cases/tests/register-product-use-case.test.ts` | Modify | FR-02, AC-04, AC-05 | Atomic cases |
| `packages/core/src/mrp/use-cases/tests/get-product-pricing-use-case.test.ts` | Modify | FR-05, FR-07, AC-09, AC-14 | Lists and proposal |
| `packages/core/src/mrp/use-cases/tests/preview-product-unit-change-use-case.test.ts` | Modify | FR-08, AC-15 | Packaging list |
| `packages/core/src/mrp/use-cases/tests/change-product-categories-use-case.test.ts` | Modify | FR-08, AC-16 | Dependency |
| `packages/core/src/mrp/use-cases/tests/preview-product-category-removal-use-case.test.ts` | Modify | FR-08, AC-16 | Dependency |
| `packages/core/src/mrp/use-cases/tests/get-product-removal-impact-use-case.test.ts` | Modify | FR-08, AC-17 | Count |
| `packages/core/src/mrp/use-cases/tests/remove-product-use-case.test.ts` | Modify | FR-08, AC-17 | Removal |
| `packages/core/src/mrp/use-cases/tests/remove-product-brand-use-case.test.ts` | Modify | FR-03, AC-13 | Brand removal |
| `packages/core/src/mrp/use-cases/tests/register-product-brand-use-case.test.ts` | Modify | FR-17, AC-29 | Event payload fixture |
| `packages/core/src/mrp/use-cases/tests/register-product-size-use-case.test.ts` | Modify | FR-17, AC-29 | Event payload fixture |
| `packages/core/src/mrp/use-cases/tests/update-product-size-use-case.test.ts` | Modify | FR-17, AC-29 | Event payload fixture |
| `packages/core/src/mrp/use-cases/tests/remove-product-size-use-case.test.ts` | Modify | FR-17, AC-29 | Event payload fixture |
| `packages/core/src/mrp/use-cases/tests/update-product-brand-use-case.test.ts` | Modify | FR-17, AC-29 | Event payload fixture |
| `packages/core/src/mrp/use-cases/tests/set-primary-product-brand-use-case.test.ts` | Modify | FR-07, AC-14 | Main brand proposal fixture |
| `packages/core/src/mrp/use-cases/tests/link-product-accompaniment-use-case.test.ts` | Modify | FR-07, AC-14 | Fixture names |
| `packages/core/src/mrp/use-cases/tests/link-accompaniment-portions-use-case.test.ts` | Modify | FR-07, AC-14 | Fixture names |
| `packages/core/src/mrp/use-cases/tests/update-product-accompaniment-use-case.test.ts` | Modify | FR-07, AC-14 | Fixture names |
| `packages/core/src/mrp/use-cases/tests/remove-product-accompaniment-use-case.test.ts` | Modify | FR-17, AC-29 | Fixture names |
| `packages/core/src/mrp/use-cases/tests/update-global-accompaniment-use-case.test.ts` | Modify | FR-17, AC-29 | Fixture names |
| `packages/core/src/mrp/use-cases/tests/remove-global-accompaniment-use-case.test.ts` | Modify | FR-17, AC-29 | Fixture names |
| `packages/core/src/pdv/domain/structures/sales-catalog-sale-packaging.ts` | Create | FR-10, AC-20 | Catalog packaging |
| `packages/core/src/pdv/domain/structures/sale-packaging-snapshot.ts` | Create | FR-14, AC-25 | Line snapshot |
| `packages/core/src/pdv/domain/structures/sales-catalog-product.ts` | Modify | FR-10, AC-20 | Packagings |
| `packages/core/src/pdv/domain/structures/sales-catalog-brand.ts` | Modify | FR-10, AC-20 | Packagings |
| `packages/core/src/pdv/domain/structures/cart-line-input.ts` | Modify | FR-13, AC-23 | `salePackagingId` |
| `packages/core/src/pdv/domain/structures/order-preview.ts` | Modify | FR-13, AC-23, AC-24 | `salePackagingId` on `ResalePreviewLine`, `never` on `PortionPreviewLine` |
| `packages/core/src/pdv/domain/structures/order-line.ts` | Modify | FR-14, AC-25 | Snapshot |
| `packages/core/src/pdv/domain/structures/resale-discount-component.ts` | Modify | FR-16, AC-27 | `salePackagingId` |
| `packages/core/src/pdv/domain/structures/discount-snapshot.ts` | Modify | FR-18, AC-30 | Component packaging |
| `packages/core/src/pdv/domain/structures/index.ts` | Modify | FR-10, AC-20 | Exports |
| `packages/core/src/pdv/domain/structures/fakers/sales-catalog-product-faker.ts` | Modify | FR-10, AC-20 | Test data |
| `packages/core/src/pdv/domain/entities/fakers/combo-faker.ts` | Modify | FR-16, AC-27 | Test data |
| `packages/core/src/pdv/domain/entities/fakers/order-faker.ts` | Modify | FR-14, AC-25 | Test data |
| `packages/core/src/pdv/domain/strategies/sales-catalog-availability-strategy.ts` | Modify | FR-10, AC-20 | Availability per packaging |
| `packages/core/src/pdv/domain/strategies/order-line-price-strategy.ts` | Modify | FR-13, AC-23 | Price and consumption |
| `packages/core/src/pdv/domain/strategies/order-cart-pricing-strategy.ts` | Modify | FR-13, AC-23 | Cart pricing |
| `packages/core/src/pdv/domain/strategies/order-preview-input-validation-strategy.ts` | Modify | FR-13, AC-23 | Packaging checks |
| `packages/core/src/pdv/domain/strategies/combo-allocation-strategy.ts` | Modify | FR-18, AC-30 | Exact match |
| `packages/core/src/pdv/use-cases/list-combos-use-case.ts` | Modify | FR-16, AC-27 | Component validity and name |
| `packages/core/src/pdv/use-cases/revalidate-combos-for-product-use-case.ts` | Modify | FR-17, AC-29 | Exact packaging, legacy payload |
| `packages/core/src/pdv/use-cases/register-order-use-case.ts` | Modify | FR-13, FR-14, FR-18, AC-23, AC-24, AC-25, AC-30 | Keys, snapshot, consumption |
| `packages/core/src/pdv/use-cases/register-combo-use-case.ts` | Modify | FR-16, AC-27 | Packaging required |
| `packages/core/src/pdv/use-cases/revise-combo-use-case.ts` | Modify | FR-16, AC-27 | Packaging required |
| `packages/core/src/pdv/use-cases/reactivate-combo-use-case.ts` | Modify | FR-16, AC-28 | Reject orphans |
| `packages/core/src/pdv/use-cases/tests/list-combos-use-case.test.ts` | Modify | FR-16, AC-27 | Cases |
| `packages/core/src/pdv/use-cases/tests/revalidate-combos-for-product-use-case.test.ts` | Modify | FR-06, FR-17, AC-12, AC-29 | Cases |
| `packages/core/src/pdv/use-cases/tests/register-order-use-case.test.ts` | Modify | FR-13, FR-14, FR-18, AC-23, AC-24, AC-25, AC-30 | Cases |
| `packages/core/src/pdv/use-cases/tests/preview-order-use-case.test.ts` | Modify | FR-13, FR-18, AC-23, AC-30 | Cases |
| `packages/core/src/pdv/use-cases/tests/list-order-catalog-use-case.test.ts` | Modify | FR-02, FR-04, FR-10, AC-05, AC-07, AC-20 | Cases |
| `packages/core/src/pdv/use-cases/tests/register-combo-use-case.test.ts` | Modify | FR-16, AC-27 | Cases |
| `packages/core/src/pdv/use-cases/tests/revise-combo-use-case.test.ts` | Modify | FR-16, AC-27 | Cases |
| `packages/core/src/pdv/use-cases/tests/reactivate-combo-use-case.test.ts` | Modify | FR-16, AC-28 | Orphan rejection |
| `packages/core/src/pdv/use-cases/tests/list-combo-products-use-case.test.ts` | Modify | FR-16, AC-27 | Catalog fixture |
| `packages/core/src/pdv/use-cases/tests/cancel-order-use-case.test.ts` | Modify | FR-14, AC-25 | Snapshot fixture |
| `packages/core/src/shared/interfaces/product-telemetry-field-name.ts` | Modify | FR-01, AC-02 | Field names |

#### packages/validation

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/validation/src/mrp/register-sale-packaging-schema.ts` | Create | FR-03, FR-04, AC-06 | Add body |
| `packages/validation/src/mrp/update-sale-packaging-schema.ts` | Create | FR-04, AC-07 | Update body |
| `packages/validation/src/mrp/resale-price-schema.ts` | Remove | FR-01, AC-02 | Replaced |
| `packages/validation/src/mrp/save-product-resale-configuration-schema.ts` | Remove | FR-09, AC-19 | Replaced |
| `packages/validation/src/mrp/register-product-schema.ts` | Modify | FR-02, AC-04 | `salePackagings` |
| `packages/validation/src/mrp/product-sales-configuration-changed-event-schema.ts` | Modify | FR-17, AC-29 | New and legacy payloads |
| `packages/validation/src/pdv/preview-order-schema.ts` | Modify | FR-13, AC-23 | `salePackagingId` |
| `packages/validation/src/pdv/register-order-schema.ts` | Modify | FR-13, AC-23 | `salePackagingId` |
| `packages/validation/src/pdv/save-combo-schema.ts` | Modify | FR-16, AC-27 | Component packaging |
| `packages/validation/src/web/sale-packaging-form-schema.ts` | Create | FR-04, AC-10 | Dialog form |
| `packages/validation/src/web/resale-configuration-form-schema.ts` | Remove | FR-05, AC-09 | Replaced |
| `packages/validation/src/web/product-registration-form-schema.ts` | Modify | FR-01, AC-02, AC-03 | Rows, D-07 |
| `packages/validation/src/web/product-pricing-search-schema.ts` | Modify | FR-08, AC-16 | Focus value |
| `packages/validation/src/web/product-settings-search-schema.ts` | Modify | FR-08, AC-16 | Focus reference |
| `packages/validation/src/web/product-creation-telemetry-payload-schema.ts` | Modify | FR-01, AC-02 | Field names |
| `packages/validation/src/index.ts` | Modify | FR-03, AC-06 | Exports |

#### apps/server

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `apps/server/src/mrp/database/drizzle/models/sale-packaging-model.ts` | Create | FR-03, AC-06 | Table |
| `apps/server/src/mrp/database/drizzle/models/index.ts` | Modify | FR-03, AC-06 | Exports |
| `apps/server/src/mrp/database/drizzle/mappers/drizzle-sale-packaging-mapper.ts` | Create | FR-03, AC-06 | Row mapping |
| `apps/server/src/mrp/database/drizzle/mappers/drizzle-resale-configuration-mapper.ts` | Remove | FR-09, AC-18 | Replaced |
| `apps/server/src/mrp/database/drizzle/types/entities/sale-packaging.ts` | Create | FR-03, AC-06 | Row type |
| `apps/server/src/mrp/database/drizzle/types/entities/resale-configuration.ts` | Remove | FR-09, AC-18 | Replaced |
| `apps/server/src/mrp/database/drizzle/types/entities/index.ts` | Modify | FR-03, AC-06 | Exports |
| `apps/server/src/mrp/database/drizzle/repositories/drizzle-sale-packagings-repository.ts` | Create | FR-03, FR-04, AC-06, AC-07 | Repository, conflict translation |
| `apps/server/src/mrp/database/drizzle/repositories/drizzle-resale-configurations-repository.ts` | Modify | FR-09, AC-18 | Reduced to `removeAll()` for the seeder |
| `apps/server/src/mrp/database/drizzle/repositories/drizzle-mrp-database.ts` | Modify | FR-03, AC-06 | Transaction repositories |
| `apps/server/src/mrp/database/drizzle/repositories/drizzle-product-sales-configuration-sources-repository.ts` | Modify | FR-17, AC-29 | Load packagings |
| `apps/server/src/mrp/database/drizzle/repositories/index.ts` | Modify | FR-03, AC-06 | Exports |
| `apps/server/src/mrp/database/index.ts` | Modify | FR-03, AC-06 | Exports |
| `apps/server/src/mrp/database/mrp-database.module.ts` | Modify | FR-03, AC-06 | Providers |
| `apps/server/src/mrp/constants/mrp-repositories.ts` | Modify | FR-03, AC-06 | Token |
| `apps/server/src/mrp/database/mrp-seeder.ts` | Modify | FR-09, AC-18 | Seed packagings |
| `apps/server/src/shared/database/seed.ts` | Modify | FR-09, AC-18 | Seed packagings |
| `apps/server/src/shared/database/drizzle/migrations/0038_resale_sale_packagings.sql` | Generate | FR-09, AC-18 | Generated DDL plus the appended backfill |
| `apps/server/src/shared/database/drizzle/migrations/meta/0038_snapshot.json` | Generate | FR-09, AC-18 | Snapshot |
| `apps/server/src/shared/database/drizzle/migrations/meta/_journal.json` | Generate | FR-09, AC-18 | Journal entry |
| `apps/server/src/mrp/rest/controllers/register-sale-packaging.controller.ts` | Create | FR-04, AC-06, AC-08 | Single-stock add |
| `apps/server/src/mrp/rest/controllers/register-brand-sale-packaging.controller.ts` | Create | FR-04, AC-06, AC-08 | By-brand add |
| `apps/server/src/mrp/rest/controllers/update-sale-packaging.controller.ts` | Create | FR-04, AC-07, AC-08 | Edit |
| `apps/server/src/mrp/rest/controllers/remove-sale-packaging.controller.ts` | Create | FR-06, AC-08, AC-12 | Remove |
| `apps/server/src/mrp/rest/controllers/get-sale-packaging-removal-impact.controller.ts` | Create | FR-06, AC-08, AC-12 | Impact |
| `apps/server/src/mrp/rest/controllers/save-single-resale-configuration.controller.ts` | Remove | FR-09, AC-19 | Route removed |
| `apps/server/src/mrp/rest/controllers/save-brand-resale-configuration.controller.ts` | Remove | FR-09, AC-19 | Route removed |
| `apps/server/src/mrp/rest/controllers/index.ts` | Modify | FR-04, AC-06 | Exports |
| `apps/server/src/mrp/mrp.module.ts` | Modify | FR-04, FR-06, AC-06, AC-12 | Controllers and provider |
| `apps/server/src/mrp/rest/schemas/product-schemas.ts` | Modify | FR-04, AC-06 | Schema wiring |
| `apps/server/src/mrp/rest/dtos/product-pricing-response.dto.ts` | Modify | FR-05, AC-09 | Lists |
| `apps/server/src/mrp/rest/dtos/sale-packaging-removal-impact-response.dto.ts` | Create | FR-06, AC-12 | Impact DTO |
| `apps/server/src/mrp/rest/dtos/product-unit-change-preview-response.dto.ts` | Modify | FR-08, AC-15 | Packagings |
| `apps/server/src/mrp/rest/dtos/product-removal-impact-response.dto.ts` | Modify | FR-08, AC-17 | Count |
| `apps/server/src/mrp/rest/dtos/index.ts` | Modify | FR-06, AC-12 | Exports |
| `apps/server/src/mrp/rest/controllers/tests/register-sale-packaging.controller.test.ts` | Create | FR-04, AC-06, AC-08 | Single-stock add |
| `apps/server/src/mrp/rest/controllers/tests/register-brand-sale-packaging.controller.test.ts` | Create | FR-04, AC-06, AC-08 | By-brand add |
| `apps/server/src/mrp/rest/controllers/tests/update-sale-packaging.controller.test.ts` | Create | FR-04, AC-07, AC-08 | Edit |
| `apps/server/src/mrp/rest/controllers/tests/remove-sale-packaging.controller.test.ts` | Create | FR-06, AC-08, AC-12 | Remove |
| `apps/server/src/mrp/rest/controllers/tests/get-sale-packaging-removal-impact.controller.test.ts` | Create | FR-06, AC-08, AC-12 | Impact with Combos |
| `apps/server/src/mrp/rest/controllers/tests/save-single-resale-configuration.controller.test.ts` | Remove | FR-09, AC-19 | Route removed |
| `apps/server/src/mrp/rest/controllers/tests/save-brand-resale-configuration.controller.test.ts` | Remove | FR-09, AC-19 | Route removed |
| `apps/server/src/mrp/rest/controllers/tests/register-product.controller.test.ts` | Modify | FR-02, AC-04 | Atomic cases |
| `apps/server/src/mrp/rest/controllers/tests/get-product-pricing.controller.test.ts` | Modify | FR-05, FR-07, AC-09, AC-14 | Lists |
| `apps/server/src/mrp/rest/controllers/tests/get-product-removal-impact.controller.test.ts` | Modify | FR-08, AC-17 | Count |
| `apps/server/src/mrp/rest/controllers/tests/remove-product.controller.test.ts` | Modify | FR-08, AC-17 | Removal |
| `apps/server/src/mrp/rest/controllers/tests/update-product-brand.controller.test.ts` | Modify | FR-03, AC-13 | Fixture |
| `apps/server/src/mrp/rest/controllers/tests/update-product-size.controller.test.ts` | Modify | FR-17, AC-29 | Fixture |
| `apps/server/src/mrp/rest/controllers/tests/link-product-accompaniment.controller.test.ts` | Modify | FR-07, AC-14 | Fixture |
| `apps/server/src/mrp/rest/controllers/tests/link-accompaniment-portions.controller.test.ts` | Modify | FR-07, AC-14 | Fixture |
| `apps/server/src/mrp/rest/controllers/tests/update-product-accompaniment.controller.test.ts` | Modify | FR-07, AC-14 | Fixture |
| `apps/server/src/mrp/rest/controllers/tests/remove-product-accompaniment.controller.test.ts` | Modify | FR-07, AC-14 | Fixture |
| `apps/server/src/mrp/rest/controllers/tests/mrp-controller-test-helpers.ts` | Modify | FR-04, AC-06 | Helpers |
| `apps/server/src/mrp/rest/controllers/tests/remove-product-brand.controller.test.ts` | Modify | FR-03, AC-13 | Brand removal case |
| `apps/server/src/mrp/fixtures/mrp-module-fixture.ts` | Modify | FR-04, AC-06 | Packaging helpers |
| `apps/server/src/shared/provision/mrp-sale-packaging-combos/pdv-sale-packaging-combos-provider.ts` | Create | FR-06, AC-12 | Combo reader adapter |
| `apps/server/src/shared/provision/mrp-sale-packaging-combos/mrp-sale-packaging-combos-provision.module.ts` | Create | FR-06, AC-12 | Registration |
| `apps/server/src/mrp/constants/mrp-providers.ts` | Modify | FR-06, AC-12 | `MRP_PROVIDERS.salePackagingCombos` token |
| `apps/server/src/shared/provision/pdv-order-registration/mrp-sales-catalog-provider.ts` | Modify | FR-10, AC-20 | Packagings and availability |
| `apps/server/src/shared/provision/pdv-order-registration/mrp-order-cost-provider.ts` | Modify | FR-14, AC-25 | Cost quantity |
| `apps/server/src/pdv/provision/preview-token/node-preview-token-service.ts` | Modify | FR-13, AC-24 | Token v3 |
| `apps/server/src/pdv/database/drizzle/models/discount-component-model.ts` | Modify | FR-16, AC-27 | Packaging column |
| `apps/server/src/pdv/database/drizzle/models/order-discount-component-model.ts` | Modify | FR-18, AC-30 | Packaging column |
| `apps/server/src/pdv/database/drizzle/models/order-line-model.ts` | Modify | FR-14, AC-25 | Snapshot columns |
| `apps/server/src/pdv/database/drizzle/mappers/drizzle-order-mapper.ts` | Modify | FR-14, AC-25 | Snapshot mapping |
| `apps/server/src/pdv/database/drizzle/mappers/drizzle-combo-mapper.ts` | Modify | FR-16, AC-27 | Component mapping |
| `apps/server/src/pdv/database/drizzle/repositories/drizzle-orders-repository.ts` | Modify | FR-14, FR-18, AC-25, AC-30 | Write and read |
| `apps/server/src/pdv/database/drizzle/repositories/drizzle-discounts-repository.ts` | Modify | FR-16, AC-27 | Write and read |
| `apps/server/src/pdv/rest/dtos/sales-catalog-product-response.dto.ts` | Modify | FR-10, AC-20 | Packagings |
| `apps/server/src/pdv/rest/dtos/sales-catalog-brand-response.dto.ts` | Modify | FR-10, AC-20 | Packagings |
| `apps/server/src/pdv/rest/dtos/sales-catalog-sale-packaging-response.dto.ts` | Create | FR-10, AC-20 | Packaging DTO |
| `apps/server/src/pdv/rest/dtos/order-response.dto.ts` | Modify | FR-14, AC-25 | Line snapshot |
| `apps/server/src/pdv/rest/dtos/combo-response.dto.ts` | Modify | FR-16, AC-27 | Component packaging |
| `apps/server/src/pdv/rest/dtos/index.ts` | Modify | FR-10, AC-20 | Exports |
| `apps/server/src/pdv/messaging/inngest/jobs/tests/revalidate-combos-for-product-job.test.ts` | Modify | FR-17, AC-29 | Both shapes |
| `apps/server/src/pdv/fixtures/pdv-module-fixture.ts` | Modify | FR-13, AC-23 | Resale lines |
| `apps/server/src/pdv/rest/controllers/tests/preview-order.controller.test.ts` | Modify | FR-13, AC-23 | Cases |
| `apps/server/src/pdv/rest/controllers/tests/register-order.controller.test.ts` | Modify | FR-13, FR-14, AC-23, AC-24, AC-25 | Cases |
| `apps/server/src/pdv/rest/controllers/tests/get-order.controller.test.ts` | Modify | FR-14, AC-25 | Snapshot and legacy |
| `apps/server/src/pdv/rest/controllers/tests/list-order-catalog.controller.test.ts` | Modify | FR-10, AC-20 | Packagings |
| `apps/server/src/pdv/rest/controllers/tests/sales-catalog-controller-test-helpers.ts` | Modify | FR-10, AC-20 | Helpers |
| `apps/server/src/pdv/rest/controllers/tests/create-combo.controller.test.ts` | Modify | FR-16, AC-27 | Cases |
| `apps/server/src/pdv/rest/controllers/tests/update-combo.controller.test.ts` | Modify | FR-16, AC-27 | Cases |
| `apps/server/src/pdv/rest/controllers/tests/reactivate-combo.controller.test.ts` | Modify | FR-16, AC-28 | Orphan |
| `apps/server/src/pdv/rest/controllers/tests/list-combo-products.controller.test.ts` | Modify | FR-16, AC-27 | Packagings |
| `apps/server/src/pdv/rest/controllers/tests/combo-controller-test-helpers.ts` | Modify | FR-16, AC-27 | Helpers |
| `apps/server/src/analytics/rest/controllers/tests/get-sales-analytics.controller.test.ts` | Modify | FR-13, AC-23 | Resale line fixtures only |
| `apps/server/rest-client/mrp/products.rest` | Modify | FR-04, FR-06, FR-09, AC-06, AC-12, AC-19 | Routes |
| `apps/server/rest-client/pdv/orders.rest` | Modify | FR-13, AC-23 | `salePackagingId` |
| `apps/server/rest-client/pdv/discounts.rest` | Modify | FR-16, AC-27 | Component packaging |

#### apps/web

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `apps/web/src/rest/services/mrp-service.ts` | Modify | FR-04, FR-06, AC-09, AC-12 | New methods |
| `apps/web/src/ui/mrp/hooks/use-register-sale-packaging-action.ts` | Create | FR-04, AC-10 | Add |
| `apps/web/src/ui/mrp/hooks/use-update-sale-packaging-action.ts` | Create | FR-04, AC-11 | Edit and switch |
| `apps/web/src/ui/mrp/hooks/use-remove-sale-packaging-action.ts` | Create | FR-06, AC-12 | Remove |
| `apps/web/src/ui/mrp/hooks/use-sale-packaging-removal-impact-query.ts` | Create | FR-06, AC-12 | Impact |
| `apps/web/src/ui/mrp/hooks/use-save-product-resale-configuration-action.ts` | Remove | FR-05, AC-09 | Replaced |
| `apps/web/src/routes/_authenticated/products/$productId/prices.tsx` | Modify | FR-08, AC-16 | Focus |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/index.tsx` | Modify | FR-01, AC-01 | Section slot |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/use-product-registration-page.ts` | Modify | FR-01, AC-01, AC-02 | Rows and payload |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/use-product-registration-telemetry.ts` | Modify | FR-01, AC-02 | Field names, D-07 |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/index.tsx` | Create | FR-01, AC-01 | Section |
| `apps/web/src/ui/mrp/utils/is-single-unit-packaging.ts` | Create | FR-19, AC-31 | The `Unidade` of quantity 1 rule |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/single-sale-price/index.tsx` | Create | FR-19, AC-31 | Single price on registration |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/use-product-sale-packaging-fields.ts` | Create | FR-19, AC-31 | Which view registration shows |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/sale-packaging-row/index.tsx` | Create | FR-01, AC-02, AC-03 | Row |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/sale-packaging-row/sale-packaging-field/index.tsx` | Create | FR-01, AC-01 | Row field |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/tests/product-sale-packaging-fields.test.tsx` | Create | FR-01, AC-01, AC-02, AC-03 | Section tests |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/index.tsx` | Modify | FR-01, AC-01 | Remove Resale price field |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/product-sale-price-fields/index.tsx` | Modify | FR-01, AC-01 | Accompaniment only |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/product-sale-price-fields/sale-price-field/index.tsx` | Modify | FR-01, AC-01 | Accompaniment name only |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/product-sale-price-fields/tests/product-sale-price-fields.test.tsx` | Modify | FR-01, AC-01 | Cases |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-registration-form/tests/product-registration-form.test.tsx` | Modify | FR-01, AC-01 | Cases |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/tests/product-registration-page.test.tsx` | Modify | FR-01, AC-01, AC-02 | Cases |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/tests/use-product-registration-page.test.ts` | Modify | FR-01, AC-02 | Payload |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/use-sale-packaging-fields.ts` | Create | FR-01, AC-02 | Row logic |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/index.tsx` | Modify | FR-05, AC-09 | Card |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/use-product-pricing-slot.ts` | Modify | FR-05, FR-08, AC-09, AC-16 | Dialog state, focus |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/action-dialogs/index.tsx` | Modify | FR-04, FR-06, AC-10, AC-12 | Dialogs |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/index.tsx` | Create | FR-05, AC-09 | Card |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/sale-packagings-table/index.tsx` | Create | FR-05, AC-09 | Table |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/sale-packagings-table/sale-packaging-row/index.tsx` | Create | FR-04, FR-05, AC-09, AC-11 | Row and switch |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/sale-packagings-empty-state/index.tsx` | Create | FR-05, AC-09 | Empty brand |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/use-product-sale-packagings-card.ts` | Create | FR-04, AC-11 | Switch action |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/tests/product-sale-packagings-card.test.tsx` | Create | FR-05, AC-09, AC-11 | Card tests |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/tests/use-product-sale-packagings-card.test.ts` | Create | FR-04, AC-11 | Hook tests |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-sale-packagings/index.tsx` | Create | FR-05, AC-09 | Brand group |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/by-brand-sale-packagings/index.tsx` | Create | FR-05, AC-09 | By-brand list |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/packagings-note/index.tsx` | Create | FR-05, AC-09 | Note |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/is-single-price-list.ts` | Create | FR-19, AC-31 | Which lists show one price |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-heading/index.tsx` | Create | FR-19, AC-31 | Brand name and badges |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-row/single-price-field/index.tsx` | Create | FR-19, AC-31 | Price input |
| `apps/server/src/mrp/rest/dtos/sale-packaging-requiring-combo-response.dto.ts` | Create | FR-06, AC-12 | Combo in a removal impact |
| `apps/server/src/mrp/rest/dtos/product-unit-change-sale-packaging-response.dto.ts` | Create | FR-08, AC-15 | Packaging in a unit change preview |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/sale-packaging-list/index.tsx` | Create | FR-01, AC-01 | Row list |
| `apps/web/src/ui/mrp/widgets/pages/product-registration-page/product-sale-packaging-fields/tests/use-product-sale-packaging-fields.test.ts` | Create | FR-19, AC-31 | View hook tests |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-sale-packagings/add-packaging-button/index.tsx` | Create | FR-05, AC-09 | Add action of a brand |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-sale-packagings/use-brand-sale-packagings.ts` | Create | FR-05, FR-19, AC-31 | Brand display rules |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/brand-sale-packagings/tests/use-brand-sale-packagings.test.ts` | Create | FR-05, AC-09 | Brand hook tests |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-row/tests/use-single-price-row.test.ts` | Create | FR-19, AC-31 | Save tests |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-columns.ts` | Create | FR-19, AC-31 | Columns of the brand price table |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-row/use-single-price-row.ts` | Create | FR-19, AC-31 | Save on leaving the field |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-price-row/index.tsx` | Create | FR-19, AC-31 | Single price on Preços |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/sale-packagings-header/index.tsx` | Create | FR-05, AC-09 | Card header |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-sale-packagings-card/single-sale-packagings/index.tsx` | Create | FR-05, AC-09 | Single list |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/index.tsx` | Create | FR-04, AC-10 | Add and Edit |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/use-sale-packaging-dialog.ts` | Create | FR-04, AC-10 | Form logic |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/tests/sale-packaging-dialog.test.tsx` | Create | FR-04, AC-10 | Tests |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/tests/use-sale-packaging-dialog.test.ts` | Create | FR-04, AC-10 | Tests |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/dialog-field/index.tsx` | Create | FR-04, AC-10 | Field |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/sale-packaging-dialog-footer/index.tsx` | Create | FR-04, AC-10 | Actions |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/sale-packaging-dialog-header/index.tsx` | Create | FR-04, AC-10 | Header |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/sale-packaging-fields/index.tsx` | Create | FR-04, AC-10 | Fields |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/sale-packaging-dialog/sale-packaging-status-field/index.tsx` | Create | FR-04, AC-10 | Status |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/index.tsx` | Create | FR-06, AC-12 | Removal |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/use-remove-sale-packaging-dialog.ts` | Create | FR-06, AC-12 | Logic |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/tests/remove-sale-packaging-dialog.test.tsx` | Create | FR-06, AC-12 | Tests |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/tests/use-remove-sale-packaging-dialog.test.ts` | Create | FR-06, AC-12 | Tests |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/removal-dialog-footer/index.tsx` | Create | FR-06, AC-12 | Actions |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/remove-sale-packaging-dialog/removal-impact/index.tsx` | Create | FR-06, AC-12 | Affected Combos |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/index.tsx` | Remove | FR-05, AC-09 | Replaced |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/read-only-resale-list/index.tsx` | Remove | FR-05, AC-09 | Replaced |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/resale-settings-row/index.tsx` | Remove | FR-05, AC-09 | Replaced |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/use-product-resale-settings-card.ts` | Remove | FR-05, AC-09 | Replaced |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/tests/product-resale-settings-card.test.tsx` | Remove | FR-05, AC-09 | Replaced |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/product-resale-settings-card/tests/use-product-resale-settings-card.test.ts` | Remove | FR-05, AC-09 | Replaced |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/tests/product-pricing-slot.test.tsx` | Modify | FR-05, AC-09 | Cases |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/tests/use-product-pricing-slot.test.ts` | Modify | FR-05, FR-08, AC-09, AC-16 | Cases |
| `apps/web/src/ui/mrp/widgets/slots/product-pricing-slot/use-product-pricing-actions.ts` | Create | FR-05, AC-09 | Card actions |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/index.tsx` | Modify | FR-08, AC-15 | Packaging list |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/use-unit-change-dialog.ts` | Modify | FR-08, AC-15 | Rows |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/impact-row/index.tsx` | Modify | FR-08, AC-15 | Nested list |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/tests/unit-change-dialog.test.tsx` | Modify | FR-08, AC-15 | Cases |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/unit-change-dialog/tests/use-unit-change-dialog.test.ts` | Modify | FR-08, AC-15 | Cases |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/dependency-item/index.tsx` | Modify | FR-08, AC-16 | Label |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/get-dependency-path.ts` | Modify | FR-08, AC-16 | Focus |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/dependency-item/tests/dependency-item.test.tsx` | Modify | FR-08, AC-16 | Cases |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/tests/category-dependency-dialog.test.tsx` | Modify | FR-08, AC-16 | Cases |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/tests/use-category-dependency-dialog.test.ts` | Modify | FR-08, AC-16 | Cases |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/category-dependency-dialog-body/index.tsx` | Create | FR-08, AC-16 | Dialog body |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/index.tsx` | Modify | FR-08, AC-16 | Block / Resale view |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/sale-packaging-block/index.tsx` | Create | FR-08, AC-16 | Packaging list |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/category-dependency-dialog/use-category-dependency-dialog.ts` | Modify | FR-08, AC-16 | Reads packagings |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/remove-product-dialog/index.tsx` | Modify | FR-08, AC-17 | Label |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/remove-product-dialog/tests/remove-product-dialog.test.tsx` | Modify | FR-08, AC-17 | Cases |
| `apps/web/src/ui/mrp/widgets/slots/product-settings-slot/remove-product-dialog/sale-packagings-impact-row/index.tsx` | Create | FR-08, AC-17 | Removal impact row |
| `apps/web/src/ui/mrp/widgets/slots/product-stock-slot/tests/product-stock-slot.test.tsx` | Modify | FR-05, AC-09 | Fixture only |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/price-help/price-suggestion/index.tsx` | Modify | FR-07, AC-14 | Copy |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/price-help/index.tsx` | Modify | FR-07, AC-14 | Suggestion type |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/tests/accompaniment-price-field.test.tsx` | Modify | FR-07, AC-14 | Cases |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/find-suggested-packaging.ts` | Create | FR-07, AC-14 | Proposal packaging name |
| `apps/web/src/ui/mrp/widgets/components/accompaniment-price-field/index.tsx` | Modify | FR-07, AC-14 | Suggestion type |
| `apps/web/src/ui/mrp/widgets/components/product-accompaniment-dialog/use-product-accompaniment-dialog.ts` | Modify | FR-07, AC-14 | Proposal source |
| `apps/web/src/ui/mrp/widgets/components/product-accompaniment-dialog/tests/product-accompaniment-dialog.test.tsx` | Modify | FR-07, AC-14 | Cases |
| `apps/web/src/ui/mrp/widgets/components/product-accompaniment-dialog/tests/use-product-accompaniment-dialog.test.ts` | Modify | FR-07, AC-14 | Cases |
| `apps/web/src/ui/mrp/widgets/slots/product-portions-slot/link-portions-dialog/link-portions-fields.ts` | Modify | FR-07, AC-14 | Proposal source |
| `apps/web/src/ui/mrp/widgets/slots/product-portions-slot/link-portions-dialog/tests/use-link-portions-dialog.test.ts` | Modify | FR-07, AC-14 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/use-new-sale-page.ts` | Modify | FR-12, AC-22 | Line packaging |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart-storage.ts` | Modify | FR-12, AC-22 | Version 3 |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/tests/use-new-sale-page.test.ts` | Modify | FR-12, AC-22 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/index.tsx` | Modify | FR-11, AC-21 | Packaging group |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/use-resale-configuration-dialog.ts` | Modify | FR-11, AC-21 | Selection rules |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/tests/resale-configuration-dialog.test.tsx` | Modify | FR-11, AC-21 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/tests/use-resale-configuration-dialog.test.ts` | Modify | FR-11, AC-21 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/resale-option-group/index.tsx` | Create | FR-11, AC-21 | Option group |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/resale-option-group/resale-option-card/index.tsx` | Create | FR-11, AC-21 | Option card |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/resale-price-summary/index.tsx` | Create | FR-11, AC-21 | Price summary |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/resale-configuration-dialog/resale-quantity-field/index.tsx` | Create | FR-11, AC-21 | Quantity |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-catalog/use-new-sale-catalog.ts` | Modify | FR-10, AC-20 | Card price |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-catalog/tests/new-sale-catalog.test.tsx` | Modify | FR-10, AC-20 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-catalog/tests/use-new-sale-catalog.test.ts` | Modify | FR-10, AC-20 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart/index.tsx` | Modify | FR-12, AC-22 | Line text |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart/use-new-sale-cart.ts` | Modify | FR-12, AC-22 | Line match |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart/tests/new-sale-cart.test.tsx` | Modify | FR-12, AC-22 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/new-sale-cart/tests/use-new-sale-cart.test.ts` | Modify | FR-12, AC-22 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/order-confirmation/use-order-confirmation.ts` | Modify | FR-15, AC-26 | Line text |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/order-confirmation/tests/use-order-confirmation.test.ts` | Modify | FR-15, AC-26 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/order-confirmation/tests/order-confirmation.test.tsx` | Modify | FR-15, AC-26 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/order-registration-dialog/tests/order-registration-dialog.test.tsx` | Modify | FR-13, AC-24 | Fixture |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/portion-configuration-dialog/tests/portion-configuration-dialog.test.tsx` | Modify | FR-10, AC-20 | Catalog fixture |
| `apps/web/src/ui/pdv/widgets/pages/new-sale-page/portion-configuration-dialog/tests/use-portion-configuration-dialog.test.ts` | Modify | FR-10, AC-20 | Catalog fixture |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/order-items/index.tsx` | Modify | FR-15, AC-26 | Line text |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/order-items/order-item-configuration/index.tsx` | Create | FR-15, AC-26 | Line text |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/tests/order-details-page.test.tsx` | Modify | FR-15, AC-26 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/order-details-page/cancel-order-dialog/index.tsx` | Modify | FR-15, AC-26 | Line key includes packaging |
| `apps/web/src/ui/pdv/widgets/components/order-print/order-print-document/use-order-print-document.ts` | Modify | FR-15, AC-26 | Line text |
| `apps/web/src/ui/pdv/widgets/components/order-print/order-print-document/tests/use-order-print-document.test.ts` | Modify | FR-15, AC-26 | Cases |
| `apps/web/src/ui/pdv/widgets/components/order-print/order-print-document/tests/order-print-document.test.tsx` | Modify | FR-15, AC-26 | Cases |
| `apps/web/src/ui/pdv/widgets/components/order-print/tests/order-print.test.tsx` | Modify | FR-15, AC-26 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/index.tsx` | Modify | FR-16, AC-27 | Packaging pick |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/use-combo-product-dialog.ts` | Modify | FR-16, AC-27 | Selection |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/combo-product-row/index.tsx` | Modify | FR-16, AC-27 | Row copy |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/tests/combo-product-dialog.test.tsx` | Modify | FR-16, AC-27 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/tests/use-combo-product-dialog.test.ts` | Modify | FR-16, AC-27 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/combo-option-group/index.tsx` | Create | FR-16, AC-27 | Option chips |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-product-dialog/combo-quantity-summary/index.tsx` | Create | FR-16, AC-27 | Quantity and subtotal |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-discount-form/tests/combo-discount-form-pricing.test.tsx` | Modify | FR-16, AC-27 | Cases |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/combo-discount-form/use-combo-discount-form.ts` | Modify | FR-16, AC-27 | Missing packaging message |
| `apps/web/src/ui/pdv/widgets/pages/combo-discount-page/tests/combo-test-fixtures.ts` | Modify | FR-16, AC-27 | Fixtures |
| `apps/web/src/ui/pdv/widgets/pages/discounts-page/tests/discount-test-fixtures.ts` | Modify | FR-16, AC-27 | Fixtures |
| `apps/web/tests/fixtures/mrp-module-fixture.ts` | Modify | FR-05, AC-09 | Mocked transport |
| `apps/web/tests/fixtures/pdv-module-fixture.ts` | Modify | FR-11, AC-21 | Mocked transport |
| `apps/web/tests/mrp/pages/new-product.page.test.ts` | Modify | FR-01, AC-01, AC-02 | Registration |
| `apps/web/tests/mrp/pages/product-prices.page.test.ts` | Modify | FR-04, FR-05, FR-06, AC-09, AC-10, AC-12 | Preços |
| `apps/web/tests/mrp/pages/product-settings.page.test.ts` | Modify | FR-08, AC-15, AC-16 | Settings |
| `apps/web/tests/mrp/pages/product-accompaniments.page.test.ts` | Modify | FR-07, AC-14 | Proposal |
| `apps/web/tests/mrp/pages/accompaniments-supplemental.page.test.ts` | Modify | FR-07, AC-14 | Proposal |
| `apps/web/tests/mrp/pages/product-portions.page.test.ts` | Modify | FR-07, AC-14 | Proposal |
| `apps/web/tests/pdv/pages/new-sale.page.test.ts` | Modify | FR-10, FR-11, FR-12, AC-20, AC-21, AC-22 | New sale |
| `apps/web/tests/pdv/pages/new-discount.page.test.ts` | Modify | FR-16, AC-27 | Combo |
| `apps/web/tests/pdv/pages/discount.page.test.ts` | Modify | FR-16, AC-27 | Combo |
| `apps/web/tests/pdv/pages/discounts.page.test.ts` | Modify | FR-16, AC-27 | Combo list |
| `apps/web/tests/pdv/pages/order.page.test.ts` | Modify | FR-15, AC-26 | Order detail |

#### repository root

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `.dependency-cruiser.mjs` | Modify | FR-06, AC-12 | Boundary exemption and rules for the Combo reader adapter |

#### documentation

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `documentation/features/mrp/resale-sale-packagings/spec.md` | Create | FR-01, AC-01 | This contract |

### Cross-layer flow and decisions

1. **Configure.**
   1. The Manager adds, edits, toggles or removes a packaging through the MRP routes.
   2. The use case validates the request, writes it and stores the sales configuration event in
      the outbox, all in one transaction.
   3. The web refreshes the pricing query.
2. **Revalidate.** The Inngest job reads the event and runs `RevalidateCombosForProductUseCase`.
   This deactivates Combos whose packaging is gone, inactive or foreign.
3. **Sell.**
   1. PDV reads the catalog through `MrpSalesCatalogProvider`, with packagings and availability.
   2. The Operator picks brand, packaging and quantity.
   3. The preview prices the line by the packaging and returns a token bound to
      `salePackagingId`.
   4. Registration rechecks everything. It writes the line snapshot and consumes
      `packaging quantity × quantity` through `MrpStockProvider`, in one transaction.
4. **Remove with impact.** The web reads the removal impact. MRP calls
   `SalePackagingCombosProvider`, which reads PDV discounts through the server adapter, then the
   web confirms and removes.

| Decision | Chosen approach | Alternative | Reason and accepted trade-off |
| --- | --- | --- | --- |
| Storage | One `sale_packagings` table with nullable `brand_id` and partial unique name indexes | Separate tables for Single and By-brand | Mirrors `resale_configurations` and sizes. A single query feeds pricing, catalog and events. |
| Release (D-01) | Expand in `0038` (create, backfill, repoint) and keep the old table; contract in a later issue; old routes removed now | Drop the table in `0038` | Server CD applies migrations before the new server starts and rollback does not undo them, so a drop would break the running server and allow only forward repair (user decision after review). Old web tabs get 404 or 422 on Resale writes until they reload, and nothing is written. Recorded as the migration strategy of `documentation/architecture.md` §11 and §13. |
| Combo impact read (D-03) | MRP interface implemented by a server provision adapter over PDV repositories | The web calls a PDV endpoint and joins on its own | Keeps the impact in one response and keeps Core modules independent. |
| Deactivation timing (D-04) | Asynchronous through the existing job | Deactivate Combos inside the MRP transaction | Keeps MRP free of PDV writes. A short window remains where a Combo references a removed packaging, and registration rejects such Combos anyway. |
| Legacy events | Skip the packaging check for old-shape payloads | Drop old events | The migration already reconciled Resale components. Portion checks still run. |
| Preview token | Version 3 binds `salePackagingId`; older versions stay `invalid` | Accept v2 tokens, or treat them as `stale` | A v2 token cannot prove the packaging price. Accepting legacy claims would weaken the token's input binding. Pre-release tabs already fail the new strict schema, and stored carts are discarded (FR-12), so no open cart reaches registration with a v2 token. |
| Order of packagings (D-06) | Stored `position` | Sort by `created_at` only | Registration rows share one timestamp, so a position keeps the typed order. |

## 4. Verification Contract

| Acceptance | Checker and permitted boundary | Expected assertion | Evidence target |
| --- | --- | --- | --- |
| AC-01 | `product-sale-packaging-fields.test.tsx`, `product-registration-page.test.tsx`; MV-01 | Section shown and hidden by category and stock control, rows kept | `evaluation.md` |
| AC-02 | `product-sale-packaging-fields.test.tsx`, `use-product-registration-page.test.ts`; Playwright `tests/mrp/pages/new-product.page.test.ts`; MV-01 | Field errors for partial rows; suggested and empty rows not sent | `evaluation.md` |
| AC-03 | `product-sale-packaging-fields.test.tsx` | Duplicate error, no request | `evaluation.md` |
| AC-04 | `register-product-use-case.test.ts`; `register-product.controller.test.ts` | Positions 0..n; nothing saved on an invalid or duplicate row | `evaluation.md` |
| AC-05 | `register-product-use-case.test.ts`; `list-order-catalog-use-case.test.ts` | Saved without packagings; catalog without price | `evaluation.md` |
| AC-06 | `register-sale-packaging-use-case.test.ts`; `register-sale-packaging.controller.test.ts`; `register-brand-sale-packaging.controller.test.ts` | 201, 400, 409, 422 cases | `evaluation.md` |
| AC-07 | `update-sale-packaging-use-case.test.ts`; `update-sale-packaging.controller.test.ts`; `list-order-catalog-use-case.test.ts` | Last active can be deactivated; per-list uniqueness | `evaluation.md` |
| AC-08 | Each new use-case test and controller test | 403 Operator, 404 other establishment, no write | `evaluation.md` |
| AC-09 | `product-sale-packagings-card.test.tsx`, `product-pricing-slot.test.tsx`; Playwright `tests/mrp/pages/product-prices.page.test.ts`; MV-02 | Manager and Operator views per frame | `evaluation.md` |
| AC-10 | `sale-packaging-dialog.test.tsx`, `use-sale-packaging-dialog.test.ts`; MV-02 | Inline errors, values kept, focus on first error | `evaluation.md` |
| AC-11 | `product-sale-packagings-card.test.tsx`, `use-product-sale-packagings-card.test.ts`; MV-02 | One PATCH; revert on failure | `evaluation.md` |
| AC-12 | `get-sale-packaging-removal-impact-use-case.test.ts`, `remove-sale-packaging-use-case.test.ts`, `revalidate-combos-for-product-use-case.test.ts`, removal controller tests, `remove-sale-packaging-dialog.test.tsx`; MV-02, MV-05 | Combos listed; removal publishes; job deactivates | `evaluation.md` |
| AC-13 | `remove-product-brand-use-case.test.ts` | Packagings gone with the brand; event omits them | `evaluation.md` |
| AC-14 | `get-product-pricing-use-case.test.ts`; `accompaniment-price-field.test.tsx`; Playwright `tests/mrp/pages/product-accompaniments.page.test.ts` | Proposal source and copy | `evaluation.md` |
| AC-15 | `preview-product-unit-change-use-case.test.ts`; `unit-change-dialog.test.tsx`; MV-03 | Before → after list, `Sem impacto` | `evaluation.md` |
| AC-16 | Category use-case tests; dependency dialog tests; `use-product-pricing-slot.test.ts`; Playwright `tests/mrp/pages/product-settings.page.test.ts`; MV-03 | Kind, count, focus link | `evaluation.md` |
| AC-17 | `get-product-removal-impact-use-case.test.ts`; `remove-product-dialog.test.tsx` | `6 embalagens de venda` | `evaluation.md` |
| AC-18 | MV-06 | Backfill, repointing, orphan inactive, old table kept | `evaluation.md` |
| AC-19 | MV-06; `products.rest` | 404 on old routes | `evaluation.md` |
| AC-20 | `list-order-catalog-use-case.test.ts`; `list-order-catalog.controller.test.ts`; catalog widget tests; MV-04 | Availability and card price per D-08 | `evaluation.md` |
| AC-21 | Resale dialog tests; Playwright `tests/pdv/pages/new-sale.page.test.ts`; MV-04 | Auto-select, disabled reasons, gated CTA, keyboard | `evaluation.md` |
| AC-22 | Cart and storage tests; `use-new-sale-page.test.ts`; MV-04 | Line text, edit, v2 discarded | `evaluation.md` |
| AC-23 | `preview-order-use-case.test.ts`; `register-order-use-case.test.ts`; order controller tests | Price, consumption, rejections, shortage | `evaluation.md` |
| AC-24 | `register-order-use-case.test.ts`; `register-order.controller.test.ts` | 400 invalid on packaging change and on a v2 token | `evaluation.md` |
| AC-25 | `register-order-use-case.test.ts`; `get-order.controller.test.ts`; `register-order.controller.test.ts` | Snapshot, cost, legacy null | `evaluation.md` |
| AC-26 | Confirmation, order items and print tests; Playwright `tests/pdv/pages/order.page.test.ts`; MV-04 | `Marca · Embalagem`; legacy brand only | `evaluation.md` |
| AC-27 | Combo use-case and controller tests; combo dialog tests; Playwright `tests/pdv/pages/new-discount.page.test.ts` | Packaging required and shown | `evaluation.md` |
| AC-28 | `reactivate-combo-use-case.test.ts`; `reactivate-combo.controller.test.ts` | Orphan rejected until edited | `evaluation.md` |
| AC-29 | `revalidate-combos-for-product-use-case.test.ts`; `revalidate-combos-for-product-job.test.ts` | Exact packaging, Single-stock fix, legacy payload | `evaluation.md` |
| AC-30 | `preview-order-use-case.test.ts`; `register-order-use-case.test.ts` | Exact matching; snapshot packaging id | `evaluation.md` |
| AC-31 | `product-sale-packaging-fields.test.tsx`, `product-sale-packagings-card.test.tsx`, `use-single-price-row.test.ts`; Playwright `tests/mrp/pages/new-product.page.test.ts`, `product-prices.page.test.ts` | One field, save on leave, expand and return | `evaluation.md` |

**Test boundaries.**

- **Behavior-only checkers:** Core strategies are exercised through their use cases. Web REST
  services and hooks are exercised through their widgets and pages. Validation schemas are
  exercised through server controller tests and web widget tests.
- **Mocked transport:** Playwright tests with mocked transport (`apps/web/tests/fixtures/*`)
  prove the web contract only.
- **Test integrity:** modified tests keep their case and assertion counts. Cases about the
  removed Resale price are converted into sale packaging or Accompaniment cases, not deleted,
  as `check:test-integrity` requires. Removed test files go with their removed sources.
- **Real integration:** server controller tests prove it, and MV-01 to MV-06 against the
  running stack. Never run the full web integration suite locally. Run only the touched files.

**Targeted mutation checks (Core).**

- **Scope** (`packages/core`-relative):
  - `src/mrp/use-cases/register-sale-packaging-use-case.ts` (AC-06, AC-08);
  - `src/mrp/use-cases/update-sale-packaging-use-case.ts` (AC-07, AC-08);
  - `src/mrp/use-cases/remove-sale-packaging-use-case.ts` (AC-12);
  - `src/mrp/use-cases/get-sale-packaging-removal-impact-use-case.ts` (AC-12);
  - `src/mrp/use-cases/register-product-use-case.ts` (AC-04, AC-05);
  - `src/mrp/use-cases/get-product-pricing-use-case.ts` (AC-14);
  - `src/mrp/use-cases/preview-product-unit-change-use-case.ts` (AC-15);
  - `src/pdv/use-cases/revalidate-combos-for-product-use-case.ts` (AC-29);
  - `src/pdv/use-cases/register-order-use-case.ts` (AC-23, AC-24, AC-25, AC-30);
  - `src/pdv/use-cases/register-combo-use-case.ts` (AC-27);
  - `src/pdv/use-cases/revise-combo-use-case.ts` (AC-27);
  - `src/pdv/use-cases/reactivate-combo-use-case.ts` (AC-28);
  - `src/pdv/use-cases/list-combos-use-case.ts` (AC-27);
  - `src/mrp/use-cases/remove-product-brand-use-case.ts` (AC-13).
- **Command:**
  `pnpm --filter @balcato/core test:mutation --files <the scope above, space-separated>`.
- **Pass conditions:**
  - Each new file scores at least 70%.
  - Each changed file at or above 70% stays at or above it. Each changed file below 70% does not
    drop.
  - No surviving mutant sits in these places:
    - the per-list name uniqueness check;
    - the last-active allowance;
    - the quantity-1 proposal filter;
    - the exact-packaging Combo check, including Single stock;
    - the legacy-payload branch;
    - the consumption multiplication;
    - the orphan reactivation guard.
  - Any other surviving, uncovered or equivalent mutant in changed lines gets a new test, or an
    equivalence justified in Evaluation.
- **CI:** Core CI runs `--all` in four shards and enforces the module and per-file thresholds.

| Command | Purpose and prerequisites |
| --- | --- |
| `pnpm --filter @balcato/core test` | Core use-case tests |
| `pnpm --filter @balcato/core test:mutation --files …` | Targeted mutation checks above |
| `pnpm --filter server db:migration:generate --name resale_sale_packagings` | Generate `0038` after the model changes; then append the backfill |
| `pnpm --filter server db:migration:apply` | Apply to the local database (Docker PostgreSQL running) for MV-06 |
| `pnpm --filter server test` | Server controller and job tests (Docker PostgreSQL running) |
| `pnpm --filter web test` | Web widget and hook tests |
| `pnpm --filter web test:integration -- <touched files>` | Playwright suites listed in the Path map only |
| `pnpm check:types`, `pnpm check:code`, `pnpm check:architecture` | Static, type and dependency checks |
| `pnpm check:test-integrity`, `pnpm test:coverage` | Test integrity and coverage floors |
| `pnpm check:spec-implementation -- documentation/features/mrp/resale-sale-packagings/spec.md` | Path map against Git |

**REST-client parity:** every new route and outcome has an example in
`apps/server/rest-client/mrp/products.rest`. Resale lines and components in
`apps/server/rest-client/pdv/orders.rest` and `pdv/discounts.rest` carry `salePackagingId`.
Parity is recorded separately and does not prove HTTP integration.

### MV-01 — Register a Resale with sale packagings

- **Acceptance:** AC-01, AC-02, AC-04.
- **Prerequisites:**
  - **Services:** `docker compose ps` healthy, the server on `http://localhost:3336` and the web
    on `http://localhost:4000`.
  - **Account:** a Manager, using `pnpm --filter web test:auth:setup` state.
- **Viewport and frames:**
  - At 1440×1050, compare with `MRP / Product registration / Resale / Desktop`,
    `MRP / Product registration / Resale / Validation errors / Desktop` and
    `MRP / Product registration / Resale and accompaniment / Desktop`.
  - At 390×844, compare with `MRP / Product registration / Resale and accompaniment / Mobile`.

1. Open `/products/new`. Select Revenda and Estoque único. Check the section and the suggested
   row.
2. Add `Pack com 6`, `6` and leave its price empty. Submit and check the inline errors.
3. Fill the price and submit. Open Preços and check `Unidade`, if priced, and `Pack com 6` in
   order.
4. Repeat at 390 px and check that fields stack.

**Expected proof:**

- The `POST /products` body has `salePackagings`, and the response is 201.
- There are no console errors or failed requests.
- Focus is visible.

**Capture and comparison:** fresh Playwright CLI screenshots in
`apps/web/.playwright-cli/screenshots/` per frame state. Record the paths and the comparison in
Evaluation.

**Cleanup:** remove the test product through the UI and stop the processes started.

### MV-02 — Manage sale packagings on Preços

- **Acceptance:** AC-09, AC-10, AC-11, AC-12.
- **Prerequisites:**
  - The stack of MV-01.
  - **Products:** a Single-stock Resale and a By-brand Resale with Kibon (packagings) and
    Froneri (none).
  - **Combo:** one active Combo requiring `Pack com 6`.
  - **Accounts:** a Manager and an Operator.
- **Viewport and frames:** 1440×1050. Compare with:
  - `MRP / Product detail / Pricing tab / Resale / Single stock / Desktop`;
  - `MRP / Product detail / Pricing tab / Sale packagings card / By brand / Desktop`;
  - `.../Operator / Desktop`;
  - the Add, Add / Validation errors, Edit, Remove and Remove / No combos dialog frames.

1. As Manager, add `Caixa com 12` to Kibon. Try a duplicate name and check the error.
2. Toggle a packaging's switch. Check the immediate update.
3. Remove `Pack com 6`. Check the Combo listed and `Remover e desativar combos`. Confirm.
4. As Operator, open Preços and check the read-only view.

**Expected proof:**

- The PATCH, DELETE and GET removal-impact requests succeed.
- The Combo shows `Inativo` on `/discounts` within a minute (Inngest dev server running).

**Capture and comparison:** as MV-01.

**Cleanup:** restore the removed packaging or the test data.

### MV-03 — Unit change and category dependencies

- **Acceptance:** AC-15, AC-16.
- **Prerequisites:** the stack of MV-01, a Manager, and a Resale in `g` with three packagings.
- **Viewport and frames:** 1440×1050. Compare with:
  - `MRP / Product detail / Settings tab / Dialog / Unit change impact / Desktop`;
  - `.../Unit change notice / Desktop`;
  - `.../Block / Resale / Desktop`.

1. Open Configurações and change the unit to `kg`. Check the packaging list before → after and
   the `Sem impacto` line. Cancel.
2. Unselect Revenda and save. Check the Block / Resale dialog. Select `Ver embalagens`.

**Expected proof:**

- The URL is `/products/<id>/prices?focus=sale-packagings`, and the card is scrolled into view.
- No unit changed.

**Capture and comparison:** as MV-01.

**Cleanup:** none.

### MV-04 — Sell by packaging in PDV

- **Acceptance:** AC-20, AC-21, AC-22, AC-26.
- **Prerequisites:**
  - The stack of MV-01.
  - **Products:** the products of MV-02 with stock.
  - **Account:** an Operator.
  - **Channel:** an active channel.
- **Viewport and frames:**
  - At 1481×1050, compare with:
    - `PDV / New sale / Desktop`;
    - `PDV / New sale / Search with unavailable products / Desktop`;
    - the Resale configuration dialog frames (Single stock, Single option, By brand, By brand /
      No selection);
    - `PDV / New sale / Cart / Items with sale packaging / Desktop`;
    - `PDV / New sale / Order registered / Desktop`;
    - `PDV / Order detail / Desktop`;
    - the Print A4 and 80 mm / Registered / Desktop frames.
  - At 390×844, compare with `PDV / New sale / Mobile`, `PDV / New sale / Cart / Mobile` and
    `PDV / Order detail / Mobile`.

1. Open `/sales/new`. Check the card prices.
2. Open the By-brand Resale. Using only the keyboard, pick Kibon and `Caixa com 12`, quantity 2,
   and add.
3. Edit the line and change it to `Unidade`. Check that the cart text updates.
4. Register with a payment method. Check the success screen, the order detail and both prints.
5. Reload `/sales/new` with a version 2 cart in `localStorage`. Check that it is discarded.

**Expected proof:**

- The `POST /orders` lines carry `salePackagingId`, and the response is 201.
- The stock history shows the packaging quantity × 2 written off.
- There are no console errors.

**Capture and comparison:** as MV-01.

**Cleanup:** cancel the test order with stock restoration.

### MV-05 — Combo with a sale packaging

- **Acceptance:** AC-12, AC-27, AC-30.
- **Prerequisites:** the stack of MV-01, a Manager, the Inngest dev server and the products of
  MV-02.
- **Viewport and frame:** 1440×1050, `PDV / Discounts / Dialog / Add product / Resale / Desktop`.

1. Create a Combo with a Portion and the Resale `Pack com 6`.
2. In New sale, add the Resale as `Unidade` and check that no Combo applies. Change it to
   `Pack com 6` and check that it applies.
3. Deactivate `Pack com 6` in Preços. Check that the Combo becomes inactive.

**Expected proof:** the preview response shows the Combo only in the second case, and the
discount status changes after the job runs.

**Capture and comparison:** as MV-01.

**Cleanup:** remove the test Combo.

### MV-06 — Migration of existing Resale prices

- **Acceptance:** AC-18, AC-19.
- **Prerequisites:**
  - A disposable local database at migration `0037`: a fresh Docker volume created for this
    run, never the shared development data.
  - SQL inserting Single and By-brand `resale_configurations` (active and inactive), and Combos
    with Resale components, one of them without a matching configuration.

1. Apply the migrations with `pnpm --filter server db:migration:apply`.
2. Query `sale_packagings`, `discount_components` and `discounts`.
3. Start the server and call the old `PUT .../resale-configuration` route from `products.rest`.

**Expected proof:**

- One `Unidade` packaging exists per configuration, with the same price, status and dates, at
  position 0.
- The components point to them, and the orphan's Combo is `inactive`.
- `resale_configurations` still has its rows, nothing in the new server reads it, and the old
  route returns 404.

**Capture and comparison:** query output recorded in Evaluation.

**Cleanup:** remove the disposable volume created for this run only.

## 5. Documentation alignment and revision history

| Authority | Applies to | Alignment |
| --- | --- | --- |
| [`documentation/prds/mrp.md`](../../../prds/mrp.md) | PRQ-01, 05, 08, 09, 10; Journey L | Confirmed. Amended in `1533ae92` before this Spec, and unchanged by it. |
| [`documentation/prds/pdv.md`](../../../prds/pdv.md) | PRQ-02, 04, 05, 07, 08, 09, 10, 13, 14, 16 | Confirmed (same commit) |
| [`documentation/prds/tax.md`](../../../prds/tax.md) | Sellable items, codes and barcodes per packaging | Deferred. No Tax module in code |
| [`documentation/modules.md`](../../../modules.md) | MRP owns sale packagings; PDV owns Combos and orders | Confirmed. MRP reads Combos only through a provision adapter |
| [`documentation/architecture.md`](../../../architecture.md) §11, §13, §19 | Migration before dependent code; API compatibility; rollback | Expand-and-contract migration, old table kept for a later drop, old routes removed (D-01) |
| [`documentation/design.md`](../../../design.md) | Tokens and components | Confirmed. Pre-existing deviations are listed as exclusions |
| [`documentation/tooling.md`](../../../tooling.md) | Commands, migration generation, mutation testing | Confirmed |
| [`code-conventions-rules.md`](../../../rules/code-conventions-rules.md), [`core-package-rules.md`](../../../rules/core-package-rules.md), [`use-case-testing-rules.md`](../../../rules/use-case-testing-rules.md) | `packages/core` | Rule Pack |
| [`validation-package-rules.md`](../../../rules/validation-package-rules.md) | `packages/validation` | Rule Pack |
| [`rest-layer-rules.md`](../../../rules/rest-layer-rules.md), [`database-layer-rules.md`](../../../rules/database-layer-rules.md), [`messaging-layer-rules.md`](../../../rules/messaging-layer-rules.md), [`provision-layer-rules.md`](../../../rules/provision-layer-rules.md), [`controllers-testing-rules.md`](../../../rules/controllers-testing-rules.md), [`jobs-testing-rules.md`](../../../rules/jobs-testing-rules.md), [`server-app-layer-rules.md`](../../../rules/server-app-layer-rules.md) | `apps/server` | Rule Pack |
| [`ui-layer-rules.md`](../../../rules/ui-layer-rules.md), [`web-app-routing-rules.md`](../../../rules/web-app-routing-rules.md), [`widget-testing-rules.md`](../../../rules/widget-testing-rules.md) | `apps/web` | Rule Pack |
| [`doop-rules.md`](../../../rules/doop-rules.md), [`sdd.md`](../../../sdd.md) | Design Contract and frame renames | Rule Pack. The completed `order-payment-method/spec.md` keeps its historical frame names, as `sdd.md` keeps completed records; the renamed frames are the same ids |

| Revision | Date | Material change and reason |
| --- | --- | --- |
| 1 | 2026-12-21 | Initial contract from issue #111 with decisions D-01 to D-15. Frames drawn and reviewed beforehand (D-09). Independent Spec review resolved before opening:<br>- D-01 changed to expand-and-contract, by user decision;<br>- the By-brand add controller gets its own test;<br>- the Combo reader is registered in `MrpModule` with its token and dependency-cruiser rules;<br>- the migration keeps the old model so nothing is dropped;<br>- token mismatches stay `invalid`;<br>- `order-preview.ts` carries the packaging;<br>- consumption is computed once in Core;<br>- legacy events are marked by an absent `salePackagings`;<br>- the schema files are split;<br>- a test-integrity note is added;<br>- the completed spec edit is dropped;<br>- the mutation scope is widened.<br><br>Re-review: the legacy event keeps a deprecated Core field; the old repository is reduced to `removeAll()` for the seeder; Combos written during the deploy window are accepted under D-01. |
| 2 | 2026-12-22 | Wording aligned with the built and reviewed behavior, approved by the user; no code change.<br>- FR-12: cart lines never merge, as PDV PRQ-05 requires;<br>- AC-21: an unavailable packaging shows the remaining balance when there is one, as frame `266TuKs-0Q` does;<br>- FR-17 and AC-29: a pre-release event skips only the packaging check, as the Technical Contract states;<br>- FR-08 and AC-16: the Resale blocking dialog replaces the category dependency list, so no separate dependency link exists on screen. |
| 3 | 2026-12-22 | By user request, the registration packaging card moves from before the Stock card to after it (FR-01, AC-01, Design Contract). Frames updated. |
| 4 | 2026-12-22 | By user request, a single `Unidade` packaging shows as one price field on registration and Preços (FR-19, AC-31, two frames). The single price has a status switch, by user request. |
| 5 | 2026-12-22 | After review: the registration view changes only when rows are added or removed, never while the user types (FR-19). |
