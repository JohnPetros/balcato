---
title: Scoops Fiscal early-access request
status: completed
revision: 2
source:
  type: issue
  ref: https://github.com/JohnPetros/scoops/issues/92
scope:
  - packages/core (Billing domain, interfaces and use cases)
  - packages/validation (Billing request and response schemas, the Communication event schema, the web form schema, the server environment)
  - packages/email (the team alert template and an optional layout footer)
  - apps/server (Billing REST and database, Communication messaging)
  - apps/web (Subscription page card and dialog, REST client)
  - Doop canvas `Scoops`, page `💳 Billing` (read only for implementation)
last_updated_at: 2026-12-13
---

# Completed outcome

Revision 2 delivered the Scoops Fiscal early-access request across Core, Validation, Email, Server and Web: a Manager in any access state asks for early access from the Subscription page, Scoops keeps one request per shop and emails the team, and the plan, charges and access never change. All 19 acceptance criteria passed and all 41 checks passed on `3d4b2318`. Launch follow-up stays deferred until Fiscal is sold; see the [Evaluation](./evaluation.md).

# Scoops Fiscal early-access request

## 1. Context and scope

**Objective:** while `Scoops Fiscal` is not for sale, a Manager can tell Scoops that the shop wants
it. Scoops keeps one request per shop, emails the Scoops team about each new request, and never
changes the plan, charges or access because of it.

**Baseline and gap:**

- The Subscription page has no `Scoops Fiscal` card. Core has only `BillingPlanCode.Complete`, and
  nothing describes the planned Fiscal offer.
- No table, route, event or job exists for an early-access request.
- Communication sends emails only to users (invitation, onboarding, password recovery). No setting
  holds a Scoops team address, and the shared email layout always ends with "Se você não solicitou
  esta ação…", which does not fit a team alert.
- The web subscription page shows its error view for `grace-period`, `deletion-scheduled` and
  `deleted`. That gap is outside this delivery.

**Depth:** complete. The delivery spans five workspaces, adds a table, an outbox event and an email
job, and has several UI states.

**Scope:** the planned Fiscal offer constant, the request record, `GET` and `POST
/subscriptions/fiscal-early-access-request`, the team alert email, the `Fiscal Early Access Card`
in the five Manager views of the Subscription page (trial, pending initial payment, active,
scheduled cancellation, blocked) and the request dialog.

**Exclusions:**

| Excluded | Owner |
| --- | --- |
| Audit of the request (PRQ-15) and metrics (PRQ-18) | Their own deliveries; PRQ-21 only provides the fact |
| Selling, upgrading to or quoting `Scoops Fiscal`, and invoice quota | PRQ-19, PRQ-20 and the Tax module |
| Launch follow-up: replacing the card with the regular offer and working the kept requests | PRQ-21 Launch, when Fiscal launches |
| Public pricing page card | `Billing / Public pricing / …` frames, not in issue 92 |
| A web view for `grace-period`, `deletion-scheduled` and `deleted` | Existing gap; the card follows that view when it exists |
| A seeded paying shop | MV-03 switches the local trial shop for the check instead (Q11A) |
| Listing, closing or deleting requests, and any team-side screen | Not in PRQ-21 |
| Deciding the demand target that justifies building Tax | Product decision before launch, not a delivery criterion |

**Resolved decisions:**

| ID | Decision |
| --- | --- |
| Q1B | The card appears in the five existing Manager views: trial, pending initial payment, active, scheduled cancellation and blocked. The server accepts a request in any access state, `pending` included, and records it. |
| Q2A | A separate Manager-only `GET` returns the shop's request; 404 means none, and the card treats it as "no request yet". The subscription summary does not change. |
| Q3A | `POST` answers `201` with a new request and `200` with the existing one. The dialog shows **Sent** or **Already sent** from that status. |
| Q4A | The WhatsApp field reuses the Brazilian phone rule (area code ≥ 11, 10 or 11 digits, landlines accepted) and is optional: an empty value means "not given". The web masks it as `(00) 00000-0000`. |
| Q5A | The comment is optional, at most 500 characters: "Use no máximo 500 caracteres.". |
| Q6A | The team address is the server setting `SCOOPS_TEAM_ALERT_EMAIL`, default `scoops.app.team@gmail.com` in every environment. |
| Q7A | The email holds everything: shop name, the Manager's name and email, both answers, WhatsApp, comment, access state and the date and time in São Paulo. Subject: `Novo pedido de acesso antecipado ao Scoops Fiscal — <shop name>`. Its footer drops the "se você não solicitou" line. |
| Q8A | While the card checks for a request it shows a quiet "Verificando sua solicitação…" status in the action area. If the check fails it shows "Não foi possível verificar sua solicitação." and `Tentar novamente` as quiet status text, never an alert. |
| Q9A | Answers stay while the dialog is open, including after a failed send. Closing and reopening the dialog starts empty. |
| Q10A | `GET` and `POST` return only the request id, its time (`requestedAt`) and the sender's name. The **Sent** dialog shows the answers from the form just sent. |
| Q11A | For the manual check of a paying shop, MV-03 temporarily sets the local trial shop's subscription to `active` with one SQL update and restores it afterwards. |

**Fixed by repository authority:** the event is written to the outbox inside the Billing
transaction (Communication PRQ-08); the routes live under the `@SubscriptionsController()` route group, are Manager-only
and carry no billing-access guard, so a blocked shop can send; a unique index on the shop and the
serializable retry of `BillingDatabase.run` keep one request and one event per shop; the request
stores the effective access state from `BillingAccessStrategy`; no phone number, comment or email
address goes to telemetry or logs.

| Source requirement | Coverage | Boundary |
| --- | --- | --- |
| Billing PRQ-21 Early-access request | Partial | Everything except **Launch**, which waits for Fiscal to launch. "Plan selection before checkout" is met by the trial and blocked views, which hold the subscribe action; the web has no other plan-selection surface. |
| Billing PRQ-01 Commercial plan and offer | Partial | Only the `Scoops Fiscal` "Em breve" card with its planned price, quota and overage. |
| Billing PRQ-05 Access states | Partial | The request is open in every access state, including blocked, and changes none. |
| Billing PRQ-17 Navigation, responsiveness and accessibility | Partial | The card and dialog: Manager-only, 320 px, WCAG 2.2 AA. |
| Communication PRQ-01 Channels and recipients | Partial | The team alert goes by email to the configured address. |
| Communication PRQ-03 Billing messages | Partial | Only the early-access team alert. |
| Communication PRQ-08 Initiation consistency | Partial | The request is saved only with its outbox event; delivery retries without losing it. |
| Journey Q | Full | Success, already sent and failure. |

## 2. Behavior Contract

Examples assume the shop `Gelato do Bairro`, the Manager `Carlo Mendes`
(`carlo@gelatodobairro.com.br`), the shop time zone `America/Sao_Paulo` and a request sent on
20 June 2026 at 14:32 São Paulo time. All copy is pt-BR as drawn in the frames; stored values stay
canonical kebab-case English.

Answer values and their labels:

| Question | Value | Label |
| --- | --- | --- |
| NFC-e today (`nfceIssuance`) | `other-system` | Sim, com outro sistema |
| | `manual` | Sim, à mão |
| | `not-yet-needed` | Ainda não, mas preciso |
| | `unsure` | Não sei |
| Monthly sales (`monthlySalesRange`) | `up-to-500` | Até 500 |
| | `501-to-1000` | 501 a 1.000 |
| | `1001-to-3000` | 1.001 a 3.000 |
| | `over-3000` | Mais de 3.000 |

| ID | PRQ/source coverage | Required behavior |
| --- | --- | --- |
| FR-01 | Billing PRQ-01, PRQ-21 Interface, PRQ-17, Issue 92 | **Card.** A Manager sees the `Scoops Fiscal` card in the trial, pending initial payment, active, scheduled cancellation and blocked views: right after the plan card in trial, pending initial payment and active; right after the "Continuam disponíveis…" line in blocked; last on the page in scheduled cancellation. It has a tile with the receipt icon, title "Scoops Fiscal", the text badge "Em breve", "Tudo do Scoops Completo, mais a emissão de NFC-e das suas vendas no balcão e por entrega.", "1.000 notas por ciclo · R$ 0,10 por nota extra · ainda não disponível para contratação", "Preço previsto" "R$ 199,90/mês". The card is a region named "Plano Scoops Fiscal". Operators never reach it: the page is Manager-only and the card makes no request for them. |
| FR-02 | PRQ-21 Empty state, Q2A, Q8A | **Card state.** The card asks the server for the shop's request. While that runs, the action area shows the quiet status "Verificando sua solicitação…". With no request (404) it shows `Solicitar acesso antecipado` and "É uma solicitação, não uma compra.". With a request it hides the badge and the button and shows "Solicitação enviada", "Em 20 de junho de 2026 por Carlo" (date in the shop time zone, sender's first name) and "Vamos entrar em contato em breve.". If the check fails it shows "Não foi possível verificar sua solicitação." and `Tentar novamente`, which repeats the check. None of these states is an alert. |
| FR-03 | PRQ-21 Dialog, Questions, Q4A, Q5A, Q9A | **Dialog.** `Solicitar acesso antecipado` opens the dialog "Solicitar acesso antecipado ao Scoops Fiscal" with "Isto é uma solicitação, não uma compra. Nada é cobrado e seu plano continua o mesmo. O preço previsto de R$ 199,90/mês pode mudar até o lançamento.". It holds two required single-choice groups, "Sua loja emite NFC-e hoje?" and "Quantas vendas a loja faz por mês?", with the options of the table above; "WhatsApp para contato (opcional)" with placeholder "(00) 00000-0000", the mask and the hint "Usamos este número só para falar sobre o Scoops Fiscal."; "Comentário (opcional)" with placeholder "Conte o que você espera da emissão de notas"; and `Cancelar` and `Enviar solicitação`. The dialog opens empty every time. `X`, `Esc` and `Cancelar` close it without a request and return focus to `Solicitar acesso antecipado`. |
| FR-04 | PRQ-21 Questions, Accessibility, Q4A, Q5A | **Validation.** On send, a missing NFC-e answer shows "Escolha uma resposta para enviar.", a missing sales range shows "Escolha uma faixa para enviar.", an invalid WhatsApp shows "Informe o DDD e o número completo." and a comment over 500 characters shows "Use no máximo 500 caracteres.". Each message is tied to its field, focus moves to the first invalid field and no request is sent. The server applies the same rules and answers 422 to an invalid body. |
| FR-05 | PRQ-21 Action blocked, Feedback | **Sending.** While the request runs, every control is disabled, the send button reads "Enviando…" and the dialog cannot be closed. A second send cannot start. |
| FR-06 | PRQ-21 Record, Authorization, PRQ-05, Q1B, Q3A, Q10A | **Create.** `POST /subscriptions/fiscal-early-access-request` by a Manager whose shop has no request stores one request with the shop, the Manager's id and name, the two answers, the WhatsApp digits when given, the trimmed comment when given, the shop's effective access state at that moment and the time, then answers `201` with `{ id, requestedAt, requestedByName }`. It works in every access state, blocked and `pending` included, and requires no billing access. |
| FR-07 | PRQ-21 One per establishment, Q3A | **One per shop.** When the shop already has a request, any Manager's `POST` stores nothing, starts no alert and answers `200` with the existing `{ id, requestedAt, requestedByName }`. Two concurrent first requests leave exactly one request and one alert; the other answers `200` with it. |
| FR-08 | PRQ-21 Feedback, Journey Q step 3, Q10A | **Result.** After `201` the dialog shows "Solicitação enviada" / "Vamos entrar em contato em breve. Nada muda na sua assinatura até lá." with the rows "Enviada em" ("20 de junho de 2026, por Carlo"), "Emite NFC-e hoje", "Vendas por mês" and, when given, "WhatsApp" (masked), all from the form just sent, and `Fechar`. After `200` it shows "Sua loja já enviou uma solicitação" / "Enviada em 20 de junho de 2026 por Ana. Não é preciso enviar de novo: vamos entrar em contato em breve." with `Fechar`. Either result is announced, and the card shows the sent state of FR-02 without a page reload. |
| FR-09 | PRQ-21 Feedback, Journey Q failure | **Failure.** When the send fails (network, timeout, 5xx), the dialog stays open with every answer kept and shows the alert "Não foi possível enviar agora. Suas respostas foram mantidas. Tente de novo em instantes." with `Tentar de novo`, which sends the same answers again. |
| FR-10 | PRQ-21 Authorization, PRQ-17, Q2A | **Read and permissions.** `GET /subscriptions/fiscal-early-access-request` returns the shop's request as `200 { id, requestedAt, requestedByName }` or `404` "Solicitação não encontrada.". Both routes answer `401` without a session and `403` to an Operator, and only ever read or write the caller's shop. |
| FR-11 | PRQ-21 No commercial effect, Journey Q step 4 | **No commercial effect.** Sending never changes the subscription, its status, the plan, the payment method, a charge, billing access or Asaas. |
| FR-12 | PRQ-21 Team alert, Comm PRQ-01, PRQ-03, PRQ-08, Q6A, Q7A | **Team alert.** Each new request, and only a new one, writes one outbox event in the same transaction as the request. If the event cannot be written, nothing is stored and the route fails. A Communication job then sends one email to `SCOOPS_TEAM_ALERT_EMAIL` with the subject `Novo pedido de acesso antecipado ao Scoops Fiscal — Gelato do Bairro`, and the shop name, the Manager's name and email, both answer labels, WhatsApp (or "Não informado"), comment (or "Não informado"), the access-state label and "20 de junho de 2026, 14:32 (horário de Brasília)". Delivery retries without touching the request, and a retried event never sends a second email. |
| FR-13 | PRQ-21 Privacy, PRQ-16 | **Privacy.** The WhatsApp number and the comment are shown only in the team email and the sender's own **Sent** dialog. No API response, other user's screen, application log or telemetry event carries them or the Manager's email. The outbox row and the Inngest event history hold them only as the transport of the team alert. |
| FR-14 | PRQ-21 Responsiveness, Accessibility, PRQ-17 | **Responsive and accessible.** The card and the dialog work from 320 px with no horizontal scroll and 44 px touch targets on mobile. Each choice group is a labelled radio group usable with arrow keys; "Em breve" is text; errors, the sent result and the failure are announced; focus stays inside the open dialog. |

| ID | FR coverage | Requirement | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | FR-01 | Card in the five views | A Manager and each of the five access states | The Subscription page loads | The card shows its title, badge text, description, facts and planned price, in the place the Design Contract names for that view | Web component test of the five views; MV-01, MV-03 |
| AC-02 | FR-02 | Card loading, empty, sent and failed | The request check is pending, 404, 200 or fails | The card renders | It shows the matching state of FR-02 with no `role="alert"`; `Tentar novamente` repeats the check | Web component test of the card; Playwright route test |
| AC-03 | FR-03, FR-14 | Dialog opens empty and closes cleanly | The card shows `Solicitar acesso antecipado` | The Manager opens the dialog, changes answers, closes it with `Esc` and opens it again | The dialog has the FR-03 copy and fields, closing sends nothing, focus returns to the button, and the reopened dialog is empty | Web component test of the dialog; MV-01 |
| AC-04 | FR-04, FR-14 | Field errors | The dialog is open | The Manager sends with no answers, then with `(10) 1234-5678` and a 501-character comment | The FR-04 messages show on their fields, focus moves to the first invalid field and no request is sent | Web component test of the dialog |
| AC-05 | FR-04, FR-06 | Server validation | A Manager session | `POST` with an unknown answer value, no sales range, an invalid phone or a 501-character comment | `422` and nothing stored | Server controller test |
| AC-06 | FR-05 | No double send | A send is running | The Manager presses `Enviar solicitação` again or `Esc` | Controls are disabled, the button reads "Enviando…", one request is sent and the dialog stays open | Web component test of the dialog |
| AC-07 | FR-06, FR-11 | First request stored | A trial shop with no request | A Manager sends valid answers | `201 { id, requestedAt, requestedByName: "Carlo Mendes" }`; one row with the answers, digits-only WhatsApp, trimmed comment and `accessStatus: trial`; subscription and charges unchanged | Server controller test; Core use-case test; MV-01 |
| AC-08 | FR-06 | Any access state | Shops whose effective state is blocked, `pending` (no subscription) or `cancellation-scheduled` | A Manager sends | `201` and the stored `accessStatus` is that effective state | Core use-case test; server controller test (blocked); MV-02 |
| AC-09 | FR-07 | Second request | The shop already has a request by "Ana" | Another Manager sends | `200` with Ana's request; no new row and no new outbox event | Core use-case test; server controller test |
| AC-10 | FR-07 | Concurrent first requests | A shop with no request | Two Managers send at the same moment | One row, one outbox event; one `201` and one `200` with the same id | Server controller test against PostgreSQL |
| AC-11 | FR-08 | Sent result | The server answers `201` | The send finishes | The **Sent** result shows the answers just sent, WhatsApp masked only when given; it is announced; after `Fechar` the card shows "Solicitação enviada" and the date without reload | Web component test; MV-01 |
| AC-12 | FR-08 | Already sent result | The server answers `200` | The send finishes | "Sua loja já enviou uma solicitação" with the stored date and first name; the card shows the sent state | Web component test; Playwright route test |
| AC-13 | FR-09 | Failure keeps answers | The send fails with 503 or a network error | The Manager presses `Tentar de novo` | The FR-09 alert shows, every answer is still filled, and the retry sends the same body | Web component test; Playwright route test |
| AC-14 | FR-10 | Read the request | A shop with and one without a request | A Manager calls `GET` | `200` with `{ id, requestedAt, requestedByName }` only, or `404` "Solicitação não encontrada." | Server controller test; Core use-case test |
| AC-15 | FR-10, FR-01 | Permissions and tenancy | An Operator session, no session, and a Manager of another shop | Each calls `GET` and `POST` | `403`, `401`, and only the caller's shop is read or written | Server controller test |
| AC-16 | FR-12 | Event with the request | A new request | The transaction commits | Exactly one `billing/fiscal-early-access.requested` outbox event with the FR-12 snapshot; when writing the event fails, no request row exists and the route answers 500 | Core use-case test; server controller test with the events trigger |
| AC-17 | FR-12 | Team email | The event is delivered, then delivered again with the same id | The job runs | One email in Mailpit to `SCOOPS_TEAM_ALERT_EMAIL` with the FR-12 subject and fields and without the "se você não solicitou" line; a redelivered event with the same id runs no second send (Inngest event-id deduplication; in production the Resend idempotency key also blocks a repeat) | Server job test; MV-01 |
| AC-18 | FR-13 | Privacy | A request with WhatsApp and comment | Responses, card and telemetry are inspected | No response, card or telemetry payload carries the phone, comment or Manager email | Server controller test of response shape; web card test; MV-01 network check |
| AC-19 | FR-14 | 320 px and keyboard | A 320 × 720 viewport | The Manager uses only the keyboard to open the dialog, answer with arrow keys, send and close | No horizontal scroll; every control reachable; radio groups move with arrows; results announced | MV-01 |

### Design Contract

The design source is the Doop canvas `Scoops`, page `💳 Billing`, section `Section / Billing /
Subscription`. Builders read the frames, the components `Fiscal Early Access Card` and `Choice
Option` and the tokens through the Doop MCP, read only. All frames are `draft`. A frame whose
`updatedAt` moves after this revision is a Design Contract change.

| Frame (page / name) | Route/surface/state | Viewport | Required visible inventory | Interaction/state coverage | Ambiguities or exclusions | Tokens/components | Validation target |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 💳 Billing / `Billing / Subscription / Trial / Fiscal coming soon / Desktop` (2026-12-12T14:40:10Z) | `/subscription`, trial | 1481 × 1033 | Card between the plan card and the payment/billing cards | coming-soon card, action enabled | History block below is existing trial content | `Fiscal Early Access Card` state `coming-soon` size `desktop` | AC-01, MV-01 |
| 💳 Billing / `Billing / Subscription / Trial / Fiscal coming soon / Mobile` (2026-12-12T14:56:02Z) | trial | 390 × 1074 | Card after the plan card; price row under a divider; full-width 44 px button; hint centred | coming-soon | — | size `mobile` | AC-01, AC-19, MV-01 |
| 💳 Billing / `Billing / Subscription / Pending initial payment / Fiscal coming soon / Desktop` (2026-12-12T15:24:56Z) | pending initial payment | 1481 × 1050 | Card after the plan card, below the Asaas status banner | coming-soon | — | size `desktop` | AC-01 |
| 💳 Billing / `Billing / Subscription / Pending initial payment / Fiscal coming soon / Mobile` (2026-12-12T15:26:35Z) | pending initial payment | 390 × 1350 | Card after the plan card | coming-soon | — | size `mobile` | AC-01 |
| 💳 Billing / `Billing / Subscription / Active / Fiscal request sent / Desktop` (2026-12-12T14:40:57Z) | active, request exists | 1481 × 1007 | Card after the plan card; "Solicitação enviada" pill, "Em 20 de junho de 2026 por Carlo", "Vamos entrar em contato em breve."; no badge, no button | sent | Sender shown by first name | state `sent` | AC-01, AC-02, AC-11, MV-03 |
| 💳 Billing / `Billing / Subscription / Active / Fiscal request sent / Mobile` (2026-12-12T14:55:37Z) | active, request exists | 390 × 1369 | As desktop, stacked | sent | — | size `mobile` | AC-02, MV-03 |
| 💳 Billing / `Billing / Subscription / Scheduled cancellation / Fiscal coming soon / Desktop` (2026-12-12T15:34:05Z) | cancellation scheduled | 1481 × 1050 | Card last, after "O que acontece em 15 de julho", so the cancellation story stays together | coming-soon | Differs from the other views on purpose (design review) | size `desktop` | AC-01 |
| 💳 Billing / `Billing / Subscription / Scheduled cancellation / Fiscal coming soon / Mobile` (2026-12-12T15:34:12Z) | cancellation scheduled | 390 × 1265 | Card last, after "O que acontece em 15 de julho" | coming-soon | Same placement as desktop | size `mobile` | AC-01 |
| 💳 Billing / `Billing / Subscription / Blocked / Fiscal coming soon / Desktop` (2026-12-12T14:52:55Z) | blocked | 1481 × 1050 | Card right after the "Continuam disponíveis…" line | coming-soon; request allowed while blocked | — | size `desktop` | AC-01, AC-08, MV-02 |
| 💳 Billing / `Billing / Subscription / Blocked / Fiscal coming soon / Mobile` (2026-12-12T14:55:38Z) | blocked | 390 × 966 | Same order, stacked | coming-soon | — | size `mobile` | AC-01, MV-02 |
| 💳 Billing / `Billing / Subscription / Fiscal card / Loading / Desktop` (2026-12-12T15:27:51Z) | card while the request is checked | 1214 × 174 | Badge, copy and price as coming-soon; action area replaced by a spinner icon and "Verificando sua solicitação…" | loading; `aria-busy`, status text, no alert | — | state `loading` | AC-02 |
| 💳 Billing / `Billing / Subscription / Fiscal card / Loading / Mobile` (2026-12-12T15:34:28Z) | same | 390 × 324 | Status centred under the price row, in a 67 px slot so the page does not move when it resolves | loading | — | state `loading` size `mobile` | AC-02 |
| 💳 Billing / `Billing / Subscription / Fiscal card / Load failed / Desktop` (2026-12-12T15:27:53Z) | check failed | 1214 × 174 | Secondary `Tentar novamente` with a rotate icon in the button slot, "Não foi possível verificar sua solicitação." below it in the hint slot | failed; quiet status text, not an alert | — | state `failed` | AC-02 |
| 💳 Billing / `Billing / Subscription / Fiscal card / Load failed / Mobile` (2026-12-12T15:34:29Z) | same | 390 × 324 | Full-width 44 px `Tentar novamente`, text centred below | failed | — | state `failed` size `mobile` | AC-02 |
| 💳 Billing / `Billing / Subscription / Dialog / Fiscal early access / Desktop` (2026-12-12T14:51:33Z) | dialog, empty | 568 × 819 (panel 520) | Header tile + title + subtitle; two radio groups of `Choice Option` 232 × 40 in two columns; WhatsApp with hint; comment; `Cancelar` and `Enviar solicitação` | default | — | `Choice Option`, dialog layout | AC-03, MV-01 |
| 💳 Billing / `Billing / Subscription / Dialog / Fiscal early access / Invalid data / Desktop` (2026-12-12T14:51:35Z) | dialog, errors | 568 × 869 | Error options and messages under each group | error | — | `Choice Option` state `error` | AC-04 |
| 💳 Billing / `Billing / Subscription / Dialog / Fiscal early access / Sending / Desktop` (2026-12-12T14:51:38Z) | dialog, sending | 568 × 819 | All controls disabled; "Enviando…" | disabled | — | state `disabled` | AC-06 |
| 💳 Billing / `Billing / Subscription / Dialog / Fiscal early access / Failed / Desktop` (2026-12-12T14:51:40Z) | dialog, send failed | 568 × 899 | Danger banner with FR-09 copy and `Tentar de novo`; answers kept | failure, retry | — | — | AC-13 |
| 💳 Billing / `Billing / Subscription / Dialog / Fiscal early access / Sent / Desktop` (2026-12-12T14:52:05Z) | result `201` | 488 × 386 | Success tile, title, text, four rows, `Fechar` | announced status | Comment is not shown | — | AC-11 |
| 💳 Billing / `Billing / Subscription / Dialog / Fiscal early access / Already sent / Desktop` (2026-12-12T14:52:10Z) | result `200` | 488 × 286 | Title, date and first name, `Fechar` | announced status | — | — | AC-12 |
| 💳 Billing / `Billing / Subscription / Dialog / Fiscal early access / Mobile` (2026-12-12T14:52:39Z) | dialog, mobile | 390 × 844 | Two-column options, 44 px controls, `Cancelar` and `Enviar solicitação` side by side | default | — | `Choice Option` size `mobile` | AC-19, MV-01 |
| 💳 Billing / `Billing / Subscription / Dialog / Fiscal early access / Sent / Mobile` (2026-12-12T14:52:39Z) | result, mobile | 390 × 431 | As desktop, 44 px `Fechar` | announced status | — | — | AC-11, MV-01 |

**Required states and viewports:**

- The Invalid data, Sending and Failed states have no mobile frame. On mobile they keep the Mobile
  dialog layout and show the same messages, disabled controls and banner as their desktop frames.
  The Already sent mobile result follows the Sent / Mobile layout. These are accepted text-defined
  states, checked in MV-01 at 390 px and 320 px.
- Below 390 px the mobile layouts shrink to 320 px without horizontal scroll (AC-19).
- The frames' sample names ("Carlo", "Ana") and dates are illustrative.
- The older frame `Billing / Subscription / Plan card / Fiscal unavailable / Desktop` is superseded
  by the card and is not an implementation target.

## 3. Technical Contract

### Cross-layer flow and decisions

```text
Web card ──GET /subscriptions/fiscal-early-access-request──▶ GetFiscalEarlyAccessRequestUseCase ──▶ 200 | 404
Web dialog ─POST same path─▶ RequestFiscalEarlyAccessUseCase
   └─ BillingDatabase.run (SERIALIZABLE, one retry)
        ├─ find by shop ── exists ─▶ 200 existing
        └─ none ─▶ add request + eventsRepository.add(FiscalEarlyAccessRequestedEvent) ─▶ 201
Outbox relay ─▶ Inngest `billing/fiscal-early-access.requested` (id = outbox row id)
   └─ SendFiscalEarlyAccessAlertEmailJob ─▶ render template ─▶ EmailProvider.send(idempotencyKey = event id, to = SCOOPS_TEAM_ALERT_EMAIL)
```

| Decision | Chosen approach | Alternative | Reason and accepted trade-off |
| --- | --- | --- | --- |
| Where the card reads its state | Separate Manager-only `GET` (Q2A) | A field on the subscription summary | Keeps the summary and its many consumers unchanged; costs one more request per page load. |
| Duplicate answer | `200` with the existing request (Q3A) | `409` | The web needs the stored date and sender; `RestResponse.throwError()` drops a 409 body. |
| Snapshot in the event | The event carries every email field, taken from the session account and the request | The job reads Billing and Identity | Communication must not read Billing data or reproduce its rules (Comm PRQ-03); the outbox row then holds the phone and comment, like other outbox payloads hold emails. |
| Planned offer | A Core constant `ScoopsFiscalPlannedOffer` outside `BillingPlanCode` | Add `scoops-fiscal` to `BillingPlanCode` | Fiscal is not sellable; adding a plan code would reach checkout and subscriptions. |
| Label ownership | Web copy and the email job each hold the pt-BR labels of the 8 answers and 9 access states | One shared label map | `@scoops/email` cannot import Core and the web keeps its own copy; the duplication is small and covered by tests on both sides. |

### packages/core

#### Domain

Structures (new, in `domain/structures`):

```ts
// fiscal-nfce-issuance.ts
export const FiscalNfceIssuance = {
  OtherSystem: 'other-system',
  Manual: 'manual',
  NotYetNeeded: 'not-yet-needed',
  Unsure: 'unsure',
} as const
export type FiscalNfceIssuance = (typeof FiscalNfceIssuance)[keyof typeof FiscalNfceIssuance]

// fiscal-monthly-sales-range.ts
export const FiscalMonthlySalesRange = {
  UpTo500: 'up-to-500',
  From501To1000: '501-to-1000',
  From1001To3000: '1001-to-3000',
  Over3000: 'over-3000',
} as const

// scoops-fiscal-planned-offer.ts: planned, not sellable
export const ScoopsFiscalPlannedOffer = {
  name: 'Scoops Fiscal',
  plannedMonthlyPrice: 199.9,
  currency: 'BRL',
  interval: 'monthly',
  invoicesPerCycle: 1000,
  extraInvoicePrice: 0.1,
} as const
```

Entity (new) `FiscalEarlyAccessRequest`, following `SubscriptionCancellation`:

```ts
export type FiscalEarlyAccessRequest = Entity & {
  establishmentId: string
  requestedByUserId: string
  requestedByName: string            // snapshot at request time
  nfceIssuance: FiscalNfceIssuance
  monthlySalesRange: FiscalMonthlySalesRange
  whatsapp?: string                  // 10 or 11 digits
  comment?: string                   // trimmed, 1–500 characters
  accessStatus: BillingAccessStatus  // effective state, `pending` included
  requestedAt: Date
  createdAt: Date
  updatedAt: Date
}

// fiscal-early-access-request-create.ts (one exported type per file, as the Core Rules require)
export type FiscalEarlyAccessRequestCreate = Omit<FiscalEarlyAccessRequest, 'id' | 'createdAt' | 'updatedAt'>
```

A `FiscalEarlyAccessRequestFaker` joins the entity fakers.

Event (new) `FiscalEarlyAccessRequestedEvent`, `_NAME = 'billing/fiscal-early-access.requested'`,
payload: `requestId`, `establishmentId`, `establishmentName`, `requestedByUserId`,
`requestedByName`, `requestedByEmail`, `nfceIssuance`, `monthlySalesRange`, `whatsapp?`,
`comment?`, `accessStatus`, `requestedAt`.

#### Use cases

`RequestFiscalEarlyAccessUseCase(database: BillingDatabase, datetimeProvider: DatetimeProvider)`

- Request: `establishmentId`, `establishmentName`, `userId`, `userName`, `userEmail`,
  `nfceIssuance`, `monthlySalesRange`, `whatsapp?`, `comment?` (already validated and normalised).
- Result: `{ request: FiscalEarlyAccessRequest; created: boolean }`.
- In one `database.run`: read the shop's request; when it exists return it with `created: false`.
  Otherwise read the subscription, compute the access state with `BillingAccessStrategy` at `now`,
  add the request and add the event, and return `created: true`. It never touches the subscription
  or calls a provider (FR-11).
- **Concurrent first requests (AC-10).** The use case always reads before it inserts, inside the
  same SERIALIZABLE transaction, so PostgreSQL reports the losing insert as a serialization failure
  (`40001`), not a unique violation. `DrizzleBillingDatabase.run` retries it once; the retry reads
  the committed row and returns it with `created: false` and no event. Unlike the other Billing
  repositories, `DrizzleFiscalEarlyAccessRequestsRepository.add` never turns a unique violation
  (`23505`) into `ConflictError`: it lets the database error pass unchanged, so a race can never
  answer 409. AC-10 proves the outcome against PostgreSQL.

`GetFiscalEarlyAccessRequestUseCase(database: BillingDatabase)` returns the shop's request or
throws `NotFoundError('Solicitação não encontrada.')`.

#### Interfaces

- New `FiscalEarlyAccessRequestsRepository`: `add(create)`, `findByEstablishmentId(id)`,
  `removeAll()`.
- `BillingDatabaseRepositories` gains `fiscalEarlyAccessRequestsRepository`.
- `BillingService` (web consumer) gains `getFiscalEarlyAccessRequest(): Promise<RestResponse<FiscalEarlyAccessRequestSummary>>`
  and `requestFiscalEarlyAccess(input): Promise<RestResponse<{ request: FiscalEarlyAccessRequestSummary; created: boolean }>>`,
  where `FiscalEarlyAccessRequestSummary = Pick<FiscalEarlyAccessRequest, 'id' | 'requestedAt' | 'requestedByName'>`
  is declared and exported in the interface file as its only `export type`. The summary never carries the phone or the comment (FR-13).

### packages/validation

- `fiscalNfceIssuanceSchema` and `fiscalMonthlySalesRangeSchema`: `z.enum` of the Core values.
- `optionalBrazilianPhoneSchema`: `''`, whitespace or absent → `undefined`; otherwise
  `brazilianPhoneSchema` (digits only, same message).
- `requestFiscalEarlyAccessSchema` (server body): both answers required, `whatsapp` optional phone,
  `comment` trimmed, empty → `undefined`, max 500 with "Use no máximo 500 caracteres.". Unknown
  keys are stripped.
- `fiscalEarlyAccessRequestResponseSchema`: `{ id: uuid, requestedAt: ISO datetime,
  requestedByName: string }`.
- `fiscalEarlyAccessRequestedEventSchema` (Communication consumer): the full event payload.
- `fiscalEarlyAccessFormSchema` (web): the form's string fields, with the FR-04 messages for a
  missing answer ("Escolha uma resposta para enviar.", "Escolha uma faixa para enviar.").
- `serverEnvSchema` gains `SCOOPS_TEAM_ALERT_EMAIL: z.string().email().default('scoops.app.team@gmail.com')`.

### packages/email

- New template `FiscalEarlyAccessRequestAlertEmail` with `renderFiscalEarlyAccessRequestAlertEmail(props)
  => { subject, html }` and `PreviewProps`, exported from the templates barrel. Props are
  display-ready strings (labels, formatted date). It renders the FR-12 fields as a definition list
  with "Não informado" for missing WhatsApp or comment.
- `EmailLayout` gains an optional footer text. Omitted, it keeps today's footer, so the identity
  emails do not change.

### apps/server

#### REST

Both controllers are separate classes, one per action, under the `@SubscriptionsController()` route group (`/subscriptions`). They use
`@RequiredProfiles([UserProfile.Manager])` and `@CurrentAccount()`, and have no
`@RequiresBillingAccess()`.

| Method and path | Body | Answers |
| --- | --- | --- |
| `GET /subscriptions/fiscal-early-access-request` | — | `200 FiscalEarlyAccessRequestResponseDto`, `401`, `403`, `404` "Solicitação não encontrada.", `500` |
| `POST /subscriptions/fiscal-early-access-request` | `requestFiscalEarlyAccessSchema` through `ZodValidationPipe` | `201` new, `200` existing (same DTO), `401`, `403`, `422`, `500` |

The `POST` handler sets the status from `created`. Shop name, user name and email come from the
session `Account`, never from the body. `apps/server/rest-client/billing/subscriptions.rest` gains
both requests; the `POST` example carries `Origin: http://localhost:4000` like the existing writes.

#### Database

New table `billing_fiscal_early_access_requests` and enums, generated with
`pnpm --filter server db:migration:generate --name billing_fiscal_early_access` as migration
`0036_billing_fiscal_early_access`. The migration is never hand-written:

| Column | Type | Rule |
| --- | --- | --- |
| `id` | uuid | primary key |
| `establishment_id` | uuid | not null; unique index `billing_fiscal_early_access_requests_establishment_unique` |
| `requested_by_user_id` | uuid | not null |
| `requested_by_name` | text | not null |
| `nfce_issuance` | enum `billing_fiscal_nfce_issuance` | not null, values from Core |
| `monthly_sales_range` | enum `billing_fiscal_monthly_sales_range` | not null, values from Core |
| `whatsapp` | text | null |
| `comment` | text | null |
| `access_status` | enum `billing_access_status` | not null; Subscription status values plus `pending` |
| `requested_at` | timestamptz | not null |
| `created_at`, `updated_at` | timestamptz | as the other Billing tables |

No existing data changes. The Drizzle repository, mapper and type follow the cancellation ones, and
`DrizzleBillingDatabase` exposes the repository inside `run`. A new token
`BILLING_REPOSITORIES.fiscalEarlyAccessRequests` is bound with `useExisting` and exported by the
billing database module, so the seeder clears the table through it; the test fixtures clear it too.

#### Messaging

`SendFiscalEarlyAccessAlertEmailJob`, ID `communication/send-fiscal-early-access-alert-email`,
retries 5, triggered by `FiscalEarlyAccessRequestedEvent._NAME` with
`fiscalEarlyAccessRequestedEventSchema`. One `step.run` maps values to pt-BR labels, formats
`requestedAt` in `America/Sao_Paulo`, renders the template and calls
`emailProvider.send({ idempotencyKey: event.id, to, subject, html })`, where `to` is
`SCOOPS_TEAM_ALERT_EMAIL` read through the injected `EnvProvider`, never `process.env`. It
is registered in `CommunicationMessagingModule` and in the `AppModule` Inngest function list. Its
telemetry records only the job id, run id and outcome.

`SCOOPS_TEAM_ALERT_EMAIL` is added to `apps/server/.env.example` and the root `.env.example`.

### apps/web

#### UI

- `FiscalEarlyAccessCard` widget: owns the request query and the dialog's open state, renders the
  four card states of FR-02, and is placed in the five views as the Design Contract names. It keeps
  its state out of `use-subscription-page.ts`.
- `FiscalEarlyAccessDialog` widget on `BillingDialogLayout`: react-hook-form with
  `fiscalEarlyAccessFormSchema`; two radio-group fields styled as `Choice Option`; WhatsApp with
  `maskPhone`; comment; a result panel for **Sent** and **Already sent**; the FR-09 banner. The form
  resets on every open (Q9A). On success the query cache is set to the returned request, so the
  card switches without a refetch. After closing from a result, focus moves to the card's region.
- Dates use the shop time zone and the long Brazilian format already used for the cancellation
  text; the sender is shown by first name.
- Copy lives in `billing-copy.ts`.

#### REST

`BillingService` gains `getFiscalEarlyAccessRequest()` (404 → no request) and
`requestFiscalEarlyAccess(input)` (201 → `created: true`, 200 → `created: false`), with a mapper from
the response schema.

### Path map

#### packages/core

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/core/src/billing/domain/structures/fiscal-nfce-issuance.ts` | Create | FR-03, FR-06, AC-05 | NFC-e answer values |
| `packages/core/src/billing/domain/structures/fiscal-monthly-sales-range.ts` | Create | FR-03, FR-06, AC-05 | Sales range values |
| `packages/core/src/billing/domain/structures/scoops-fiscal-planned-offer.ts` | Create | FR-01, AC-01 | Planned Fiscal offer, outside the plan codes |
| `packages/core/src/billing/domain/structures/fiscal-early-access-request-summary.ts` | Create | FR-06, AC-07 | Summary type, one per file |
| `packages/core/src/billing/domain/structures/index.ts` | Modify | FR-01, FR-06 | Export the structures |
| `packages/core/src/billing/domain/entities/fiscal-early-access-request.ts` | Create | FR-06, AC-07 | Request entity |
| `packages/core/src/billing/domain/entities/fiscal-early-access-request-create.ts` | Create | FR-06, AC-07 | Creation type |
| `packages/core/src/billing/domain/entities/index.ts` | Modify | FR-06 | Export the entity and its creation type |
| `packages/core/src/billing/domain/entities/fakers/fiscal-early-access-request-faker.ts` | Create | AC-07, AC-09 | Test data |
| `packages/core/src/billing/domain/entities/fakers/index.ts` | Modify | AC-07 | Export the faker |
| `packages/core/src/billing/domain/events/fiscal-early-access-requested-event.ts` | Create | FR-12, AC-16 | Outbox event |
| `packages/core/src/billing/domain/events/index.ts` | Modify | FR-12 | Export the event |
| `packages/core/src/billing/interfaces/fiscal-early-access-requests-repository.ts` | Create | FR-06, FR-07, FR-10 | Repository port |
| `packages/core/src/billing/interfaces/billing-database.ts` | Modify | FR-06, FR-12 | Add the repository to the transaction |
| `packages/core/src/billing/interfaces/billing-service.ts` | Modify | FR-02, FR-08 | Web service methods |
| `packages/core/src/billing/interfaces/index.ts` | Modify | FR-06 | Export the port |
| `packages/core/src/billing/use-cases/request-fiscal-early-access-use-case.ts` | Create | FR-06, FR-07, FR-11, FR-12, AC-07, AC-08, AC-09, AC-10, AC-16 | Create or return the request |
| `packages/core/src/billing/use-cases/get-fiscal-early-access-request-use-case.ts` | Create | FR-10, AC-14 | Read the request |
| `packages/core/src/billing/use-cases/index.ts` | Modify | FR-06, FR-10 | Export the use cases |
| `packages/core/src/billing/use-cases/tests/request-fiscal-early-access-use-case.test.ts` | Create | AC-07, AC-08, AC-09, AC-16 | Behavior tests |
| `packages/core/src/billing/use-cases/tests/get-fiscal-early-access-request-use-case.test.ts` | Create | AC-14 | Behavior tests |

#### packages/validation

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/validation/src/billing/fiscal-nfce-issuance-schema.ts` | Create | FR-04, AC-05 | Answer enum |
| `packages/validation/src/billing/fiscal-monthly-sales-range-schema.ts` | Create | FR-04, AC-05 | Answer enum |
| `packages/validation/src/billing/optional-brazilian-phone-schema.ts` | Create | FR-04, AC-04, AC-05 | Optional phone |
| `packages/validation/src/billing/request-fiscal-early-access-schema.ts` | Create | FR-04, FR-06, AC-05 | Server body |
| `packages/validation/src/billing/fiscal-early-access-request-response-schema.ts` | Create | FR-06, FR-10, FR-13, AC-14, AC-18 | Response shape |
| `packages/validation/src/communication/fiscal-early-access-requested-event-schema.ts` | Create | FR-12, AC-17 | Job event payload |
| `packages/validation/src/web/fiscal-early-access-form-schema.ts` | Create | FR-04, AC-04 | Form rules and messages |
| `packages/validation/src/environment/server-env-schema.ts` | Modify | FR-12, AC-17 | `SCOOPS_TEAM_ALERT_EMAIL` |
| `packages/validation/src/index.ts` | Modify | FR-04, FR-12 | Export the schemas |

#### packages/email

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `packages/email/templates/billing/fiscal-early-access-request-alert-email.tsx` | Create | FR-12, AC-17 | Team alert |
| `packages/email/templates/identity/email-layout.tsx` | Modify | FR-12, AC-17 | Optional footer text |
| `packages/email/templates/index.ts` | Modify | FR-12 | Export the template |

#### apps/server

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `apps/server/.env.example` | Modify | FR-12 | Document the team address |
| `apps/server/rest-client/billing/subscriptions.rest` | Modify | FR-06, FR-10 | Route examples |
| `apps/server/src/app.module.ts` | Modify | FR-12, AC-17 | Register the job with Inngest |
| `apps/server/src/billing/billing.module.ts` | Modify | FR-06, FR-10 | Register the controllers |
| `apps/server/src/billing/constants/billing-repositories.ts` | Modify | FR-06, AC-07 | `fiscalEarlyAccessRequests` token used by the seeder |
| `apps/server/src/billing/database/billing-database.module.ts` | Modify | FR-06 | Provide the repository |
| `apps/server/src/billing/database/billing-seeder.ts` | Modify | AC-07 | Clear the table on seed |
| `apps/server/src/billing/database/drizzle/drizzle-billing-database.ts` | Modify | FR-06, FR-12, AC-10, AC-16 | Expose the repository in `run` |
| `apps/server/src/billing/database/drizzle/models/fiscal-early-access-request-model.ts` | Create | FR-06, FR-07 | Table and unique index |
| `apps/server/src/billing/database/drizzle/models/fiscal-nfce-issuance-model.ts` | Create | FR-06 | Enum |
| `apps/server/src/billing/database/drizzle/models/fiscal-monthly-sales-range-model.ts` | Create | FR-06 | Enum |
| `apps/server/src/billing/database/drizzle/models/billing-access-status-model.ts` | Create | FR-06, AC-08 | Enum with `pending` |
| `apps/server/src/billing/database/drizzle/models/index.ts` | Modify | FR-06 | Export the models |
| `apps/server/src/billing/database/drizzle/mappers/drizzle-fiscal-early-access-request-mapper.ts` | Create | FR-06, FR-10 | Row ↔ entity |
| `apps/server/src/billing/database/drizzle/mappers/index.ts` | Modify | FR-06 | Export |
| `apps/server/src/billing/database/drizzle/repositories/drizzle-fiscal-early-access-requests-repository.ts` | Create | FR-06, FR-07, FR-10 | Repository |
| `apps/server/src/billing/database/drizzle/repositories/index.ts` | Modify | FR-06 | Export |
| `apps/server/src/billing/database/drizzle/types/entities/drizzle-fiscal-early-access-request.ts` | Create | FR-06 | Row type |
| `apps/server/src/billing/database/drizzle/types/entities/index.ts` | Modify | FR-06 | Export |
| `apps/server/src/billing/fixtures/billing-module-fixture.ts` | Modify | AC-07, AC-10, AC-15, AC-16 | Data helpers and cleanup |
| `apps/server/src/billing/rest/controllers/request-fiscal-early-access.controller.ts` | Create | FR-06, FR-07, FR-10, AC-05, AC-07, AC-09, AC-15 | `POST` |
| `apps/server/src/billing/rest/controllers/get-fiscal-early-access-request.controller.ts` | Create | FR-10, AC-14, AC-15 | `GET` |
| `apps/server/src/billing/rest/controllers/index.ts` | Modify | FR-06, FR-10 | Export |
| `apps/server/src/billing/rest/controllers/tests/request-fiscal-early-access.controller.test.ts` | Create | AC-05, AC-07, AC-08, AC-09, AC-10, AC-15, AC-16, AC-18 | Controller tests |
| `apps/server/src/billing/rest/controllers/tests/get-fiscal-early-access-request.controller.test.ts` | Create | AC-14, AC-15, AC-18 | Controller tests |
| `apps/server/src/billing/rest/dtos/fiscal-early-access-request-response.dto.ts` | Create | FR-10, FR-13 | Response DTO |
| `apps/server/src/billing/rest/dtos/index.ts` | Modify | FR-10 | Export |
| `apps/server/src/communication/fixtures/communication-module-fixture.ts` | Modify | AC-17 | Team address in tests |
| `apps/server/src/communication/messaging/communication-messaging.module.ts` | Modify | FR-12 | Provide the job |
| `apps/server/src/communication/messaging/inngest/jobs/send-fiscal-early-access-alert-email-job.ts` | Create | FR-12, FR-13, AC-17 | Team email job |
| `apps/server/src/communication/messaging/inngest/jobs/index.ts` | Modify | FR-12 | Export |
| `apps/server/src/communication/messaging/inngest/jobs/tests/send-fiscal-early-access-alert-email-job.test.ts` | Create | AC-17 | Job test with Mailpit |
| `apps/server/src/shared/database/drizzle/migrations/0036_billing_fiscal_early_access.sql` | Generate | FR-06, FR-07, AC-10 | Table, enums and unique index |
| `apps/server/src/shared/database/drizzle/migrations/meta/0036_snapshot.json` | Generate | FR-06 | Drizzle snapshot |
| `apps/server/src/shared/database/drizzle/migrations/meta/_journal.json` | Generate | FR-06 | Journal entry of migration 0036 |

#### apps/web

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `apps/web/src/rest/services/billing-service.ts` | Modify | FR-02, FR-06, FR-08 | Two service methods |
| `apps/web/src/rest/mappers/billing/fiscal-early-access-request-mapper.ts` | Create | FR-02, FR-08 | Response mapper |
| `apps/web/src/rest/mappers/billing/index.ts` | Modify | FR-02 | Export |
| `apps/web/src/ui/billing/constants/billing-copy.ts` | Modify | FR-01, FR-02, FR-03, FR-04, FR-08, FR-09 | Card and dialog copy |
| `apps/web/src/ui/billing/hooks/use-fiscal-early-access-request-query.ts` | Create | FR-02, AC-02 | Request query |
| `apps/web/src/ui/billing/hooks/use-request-fiscal-early-access-action.ts` | Create | FR-05, FR-08, FR-09 | Send action |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/index.tsx` | Create | FR-01, FR-02, AC-01, AC-02 | Card |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/use-fiscal-early-access-card.ts` | Create | FR-02 | Card state |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/tests/fiscal-early-access-card.test.tsx` | Create | AC-02, AC-18 | Card tests |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/tests/use-fiscal-early-access-card.test.ts` | Create | AC-02 | Card hook tests with the real query and mocked transport |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/index.tsx` | Create | FR-03, FR-05, FR-08, FR-09, FR-14 | Dialog |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/use-fiscal-early-access-dialog.ts` | Create | FR-03, FR-04, FR-05, FR-08, FR-09 | Form and send state |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-choice-field/index.tsx` | Create | FR-03, FR-14 | Radio group styled as `Choice Option` |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-contact-fields/index.tsx` | Create | FR-03, FR-04 | WhatsApp and comment |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-request-result/index.tsx` | Create | FR-08 | Sent and Already sent |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/fiscal-offer-summary/index.tsx` | Create | FR-01, AC-01 | Offer copy and price |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-card/fiscal-request-status/index.tsx` | Create | FR-02, AC-02 | Card action area states |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-request-form/index.tsx` | Create | FR-03, AC-03 | Dialog form body |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-request-form/tests/use-fiscal-request-form.test.ts` | Create | FR-09, AC-13 | Its hook test |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-request-form/use-fiscal-request-form.ts` | Create | FR-09, AC-13 | Failure reveal handler |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-dialog-footer/index.tsx` | Create | FR-05, FR-09, AC-06, AC-13 | Dialog actions |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/fiscal-field-error/index.tsx` | Create | FR-04, AC-04 | Field error message |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/tests/fiscal-early-access-dialog.test.tsx` | Create | AC-03, AC-04, AC-06, AC-11, AC-12, AC-13 | Dialog tests |
| `apps/web/src/ui/billing/widgets/components/fiscal-early-access-dialog/tests/use-fiscal-early-access-dialog.test.ts` | Create | AC-04, AC-06, AC-13 | Hook tests |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/trial-view/index.tsx` | Modify | FR-01, AC-01 | Place the card |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/pending-payment-view/index.tsx` | Modify | FR-01, AC-01 | Place the card |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/active-view/index.tsx` | Modify | FR-01, AC-01 | Place the card |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/scheduled-cancellation-view/index.tsx` | Modify | FR-01, AC-01 | Place the card |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/blocked-view/index.tsx` | Modify | FR-01, AC-01 | Place the card |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/scheduled-cancellation-view/tests/scheduled-cancellation-view.test.tsx` | Modify | AC-01 | Mock the card at the view boundary and check its place after the consequences |
| `apps/web/src/ui/billing/widgets/pages/subscription-page/tests/subscription-page.test.tsx` | Modify | AC-01 | Card in the five views |
| `apps/web/tests/fixtures/billing-module-fixture.ts` | Modify | AC-02, AC-12, AC-13 | Default routes for the two endpoints |
| `apps/web/tests/billing/pages/subscription.page.test.ts` | Modify | AC-02, AC-12, AC-13 | Route-mocked browser checks |

#### Repository root

| Path | Change | Serves | Purpose |
| --- | --- | --- | --- |
| `.env.example` | Modify | FR-12 | Document the team address |
| `documentation/features/billing/scoops-fiscal-early-access/spec.md` | Create | FR-01, AC-01 | This Contract |

## 4. Verification Contract

| Acceptance | Checker and permitted boundary | Expected assertion | Evidence target |
| --- | --- | --- | --- |
| AC-01 | Web component test of the subscription page; MV-01, MV-02, MV-03 | Card present with FR-01 copy in each of the five views, placed per frame | evaluation.md |
| AC-02 | Web card test with a mocked service; Playwright route test | Four states; no `role="alert"`; retry repeats the query | evaluation.md |
| AC-03 | Web dialog test | Copy, empty reopen, no request on close, focus return | evaluation.md |
| AC-04 | Web dialog test | FR-04 messages, `aria-invalid`/description, focus on first invalid, no send | evaluation.md |
| AC-05 | Server controller test | `422`, no row | evaluation.md |
| AC-06 | Web dialog test with a pending promise | Disabled controls, "Enviando…", one call, `Esc` ignored | evaluation.md |
| AC-07 | Core use-case test; server controller test; MV-01 | `201` body, row values, subscription unchanged | evaluation.md |
| AC-08 | Core use-case test (blocked, pending, cancellation-scheduled); server controller test (blocked shop) | Stored `accessStatus` equals the effective state | evaluation.md |
| AC-09 | Core use-case test; server controller test | `200` existing; row and outbox counts unchanged | evaluation.md |
| AC-10 | Server controller test with two parallel requests on PostgreSQL | One row, one event, `201` + `200` with the same id | evaluation.md |
| AC-11 | Web dialog test; MV-01 | Sent rows from the submitted form; announced; card updates without reload | evaluation.md |
| AC-12 | Web dialog test; Playwright route test | Already sent copy with stored date and first name | evaluation.md |
| AC-13 | Web dialog test; Playwright route test (503 and aborted request) | Banner, kept answers, identical retry body | evaluation.md |
| AC-14 | Core use-case test; server controller test | `200` with exactly three fields or `404` | evaluation.md |
| AC-15 | Server controller test | `403` Operator, `401` anonymous, other shop untouched | evaluation.md |
| AC-16 | Core use-case test; server controller test with a failing `events` insert trigger | One event with the snapshot; on event failure no row and `500` | evaluation.md |
| AC-17 | Server job test with Mailpit through `CommunicationModuleFixture.waitForEmail`; MV-01 | One email, subject and fields, no "se você não solicitou" line; the same event id sent twice to the Inngest Dev Server gives one run and one email | evaluation.md |
| AC-18 | Server controller tests (response keys); web card test; MV-01 network and telemetry check | No phone, comment or email outside the team email and the Sent dialog | evaluation.md |
| AC-19 | MV-01 | 320 px without horizontal scroll; keyboard path completes | evaluation.md |

**Targeted mutation:** run
`pnpm --filter @scoops/core test:mutation --files src/billing/use-cases/request-fiscal-early-access-use-case.ts src/billing/use-cases/get-fiscal-early-access-request-use-case.ts`.
Billing's CI thresholds are suspended, so this Spec sets its own pass condition: every surviving or
uncovered mutant in those two files is either killed by a new behavior test or recorded in
Evaluation as equivalent with a reason. The decisions that must be killed are: return of the
existing request, `created` true versus false, the event being added only for a new request, the
stored access state and the not-found message. Mapped ACs: AC-07, AC-08, AC-09, AC-14, AC-16.

| Command | Purpose and prerequisites |
| --- | --- |
| `pnpm --filter @scoops/core exec vitest run src/billing/use-cases/tests/request-fiscal-early-access-use-case.test.ts src/billing/use-cases/tests/get-fiscal-early-access-request-use-case.test.ts` | Core use-case tests |
| `pnpm --filter @scoops/core test:mutation --files src/billing/use-cases/request-fiscal-early-access-use-case.ts src/billing/use-cases/get-fiscal-early-access-request-use-case.ts` | Targeted mutation |
| `pnpm --filter server db:migration:generate --name billing_fiscal_early_access` | Generates `0036_billing_fiscal_early_access` after the models |
| `pnpm --filter server db:migration:apply` | Applies 0036 to the local database before the MV-* checks; controller tests migrate their own database |
| `pnpm check:changed --tests <files>` with the two new controller tests and the existing tests under `apps/server/src/billing/rest/controllers/tests/` | Controller tests; the billing fixture and database changed, so the existing billing controller tests run too; Docker PostgreSQL |
| `pnpm check:changed --tests <files>` with the new job test and the existing email job tests under `apps/server/src/communication/messaging/inngest/jobs/tests/` | Job tests; the shared email layout and the Communication fixture changed; Docker PostgreSQL, Mailpit and the Inngest Dev Server |
| `pnpm check:changed --tests <files>` with the card, dialog, dialog hook, scheduled-cancellation view and subscription page tests | Web widget tests |
| `pnpm --filter web exec playwright test tests/billing/pages/subscription.page.test.ts` | Route-mocked browser test of the page; mocked transport, not integration proof |
| `pnpm check:changed` | Lint, types, architecture, complexity and test integrity of the changed workspaces |
| `pnpm --filter @scoops/email check:types`, `pnpm --filter @scoops/email check:lint` | Email package checks |
| `pnpm check:spec-implementation -- documentation/features/billing/scoops-fiscal-early-access/spec.md` | Path map against Git |

### MV-01 — Trial Manager sends a request (real server)

- **Acceptance:** AC-01, AC-03, AC-07, AC-11, AC-17, AC-18, AC-19.
- **Prerequisites:** `docker compose ps` healthy, including the Inngest Dev Server; migration 0036
  applied with `pnpm --filter server db:migration:apply`; server at `http://localhost:4444` and web
  at `http://localhost:4000` running; Mailpit at `http://localhost:54324`; seed account
  `scoops.app.team+manager@gmail.com` (trial shop) exists, password from
  `SCOOPS_SEED_USER_PASSWORD`; the trial shop has no request
  (`delete from billing_fiscal_early_access_requests where establishment_id = '<trial shop id>'`).
- **Viewport and frame:** 1440 × 900 against the Trial / Fiscal coming soon / Desktop and the dialog
  Desktop and Sent frames; then 390 × 844 and 320 × 720 against the Mobile frames.

1. Sign in with the Playwright CLI and open `/subscription`.
2. Check the card, then open `Solicitar acesso antecipado` by keyboard (`Tab`, `Enter`).
3. Press `Esc`; check focus returns to the button; reopen and check it is empty.
4. Choose answers with arrow keys, type a WhatsApp number and a comment, and send.
5. Check the **Sent** result and its announcement; close it; check the card shows the sent state.
6. Open Mailpit and check one email to `scoops.app.team@gmail.com` with the FR-12 subject and fields.
7. Repeat 2–5 at 390 px and 320 px for a fresh request (delete the row first), checking no
   horizontal scroll.

**Expected proof:** `POST` answered `201` with only `id`, `requestedAt`, `requestedByName`; one row
with `access_status = 'trial'`; subscription row unchanged; no phone, comment or email in console,
network bodies other than the `POST` request, or telemetry calls; no console errors or failed
requests.

**Capture and comparison:** fresh screenshots in `apps/web/.playwright-cli/screenshots/` of the
card, the dialog and the Sent result per viewport, compared with the named frames; results in
Evaluation.

**Cleanup:** delete the test request row; stop the server and web processes started for the check.

### MV-02 — Blocked Manager sends a request

- **Acceptance:** AC-01, AC-08.
- **Prerequisites:** as MV-01 with `scoops.app.team+manager.blocked@gmail.com` (blocked shop), no
  request for that shop.
- **Viewport and frame:** 1440 × 900, Blocked / Fiscal coming soon / Desktop; 390 × 844, Mobile.

1. Sign in, open `/subscription`, check the card after "Continuam disponíveis…".
2. Send a request without WhatsApp or comment.

**Expected proof:** `201`; row with `access_status = 'blocked'` and null WhatsApp and comment; email
shows "Não informado" twice; the Sent result has no WhatsApp row.

**Capture and comparison:** desktop and mobile screenshots compared with the Blocked frames.

**Cleanup:** delete the row; stop started processes.

### MV-03 — Paying shop sees the sent state, and a second Manager sees Already sent

- **Acceptance:** AC-01, AC-02, AC-09, AC-12.
- **Prerequisites:** MV-01 left a request for the trial shop (or send one first). Temporarily set the
  trial shop's subscription to active:
  `update billing_subscriptions set status = 'active' where establishment_id = '<trial shop id>'`,
  after recording the previous status. Use the route-mocked Playwright test for Already sent, since
  the seed has one Manager per shop.
- **Viewport and frame:** 1440 × 900, Active / Fiscal request sent / Desktop; 390 × 844, Mobile.

1. Reload `/subscription` and check the card shows the sent state with the date and first name.
2. Send the `POST` example from `subscriptions.rest` with the Manager's session cookie and
   `Origin: http://localhost:4000`, and check `200` with the same id and no new email in Mailpit.

**Expected proof:** active view with the sent card; `200` with the same id; one email in total.

**Capture and comparison:** screenshots compared with the Active / Fiscal request sent frames.

**Cleanup:** restore the recorded status with the reverse `update`; delete the request row; stop
started processes.

## 5. Documentation alignment and revision history

| Authority | Applies to | Alignment |
| --- | --- | --- |
| `documentation/prds/billing.md` PRQ-01, PRQ-05, PRQ-17, PRQ-21, Journey Q | Product behavior | Confirmed; no change |
| `documentation/prds/communication.md` PRQ-01, PRQ-03, PRQ-08 | Team alert and initiation | Confirmed; no change |
| `documentation/architecture.md`, `documentation/modules.md` | Billing owns the request, Communication owns the email, outbox between them | Confirmed |
| `documentation/design.md`, `documentation/rules/doop-rules.md` | Card and dialog visuals, frame names | Confirmed; eight frames and two card states added on 2026-12-12 |
| `documentation/rules.md` and the Rules it selects for Core use cases, server REST/database/messaging, web UI/REST, validation and email | Implementation conventions | Confirmed |
| `documentation/tooling.md` | Commands, migration generation, targeted mutation | Confirmed |

| Revision | Date | Material change and reason |
| --- | --- | --- |
| 1 | 2026-12-12 | Initial Contract from issue 92 and decisions Q1–Q11. Before opening: the scheduled-cancellation card moved after the cancellation consequences and the card's loading and failed states were refined (design review); the migration name, concurrency mapping, creation type, focused commands and Path map were corrected (Spec review). |
| 2 | 2026-12-12 | The mobile dialog row of the Design Contract now matches its Doop frame: two-column options and side-by-side actions. It said one column and stacked actions. Approved by the user. Behavior, paths and code are unchanged. |
