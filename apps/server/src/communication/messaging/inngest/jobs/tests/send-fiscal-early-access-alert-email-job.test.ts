import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { FiscalEarlyAccessRequestedEvent } from '@scoops/core/billing/domain/events'
import type { TelemetryProvider } from '@scoops/core/shared/interfaces'

import { CommunicationModuleFixture } from '@/communication/fixtures/communication-module-fixture'
import { SendFiscalEarlyAccessAlertEmailJob } from '@/communication/messaging/inngest/jobs/send-fiscal-early-access-alert-email-job'
import { EnvProvider } from '@/shared/provision/env/env-provider'
import { TELEMETRY } from '@/shared/provision/telemetry/sentry-telemetry-provider'

describe('Send Fiscal Early Access Alert Email Job', () => {
  let fixture: CommunicationModuleFixture

  beforeAll(async () => {
    fixture = await CommunicationModuleFixture.register({
      inngestJob: SendFiscalEarlyAccessAlertEmailJob,
    })
  })

  beforeEach(async () => {
    await fixture.resetDatabase()
  })

  afterAll(async () => {
    await fixture?.close()
  })

  function payload() {
    return {
      requestId: fixture.idProvider.generate(),
      establishmentId: fixture.idProvider.generate(),
      establishmentName: 'Gelato do Bairro',
      requestedByUserId: fixture.idProvider.generate(),
      requestedByName: 'Carlo Mendes',
      requestedByEmail: 'carlo@gelatodobairro.com.br',
      nfceIssuance: 'other-system' as const,
      monthlySalesRange: '501-to-1000' as const,
      whatsapp: '11987654321',
      comment: 'Quero emitir as notas do balcão.',
      accessStatus: 'trial' as const,
      requestedAt: '2026-06-20T17:32:00.000Z',
    }
  }

  it('registers the team alert function with retries', () => {
    expect(fixture.inngestFunctionOptions).toMatchObject({
      id: SendFiscalEarlyAccessAlertEmailJob.ID,
      retries: 5,
      triggers: [
        expect.objectContaining({ name: FiscalEarlyAccessRequestedEvent._NAME }),
      ],
    })
  })

  it('sends one team email with every field, also when the event is redelivered', async () => {
    const telemetry = fixture.get<TelemetryProvider>(TELEMETRY)
    const recordJobRun = vi.spyOn(telemetry, 'recordJobRun')
    const teamEmail = fixture.get<EnvProvider>(EnvProvider).get('SCOOPS_TEAM_ALERT_EMAIL')
    const event = {
      id: fixture.idProvider.generate(),
      name: FiscalEarlyAccessRequestedEvent._NAME,
      data: payload(),
    }

    const run = await fixture.runInngest(event)
    const message = await fixture.waitForEmail(teamEmail)
    await fixture.sendInngest(event)
    await new Promise((resolve) => setTimeout(resolve, 5_000))

    expect(run.status.toLowerCase()).toBe('completed')
    expect(message.Subject).toBe(
      'Novo pedido de acesso antecipado ao Scoops Fiscal — Gelato do Bairro',
    )
    for (const text of [
      'Gelato do Bairro',
      'Carlo Mendes',
      'carlo@gelatodobairro.com.br',
      'Sim, com outro sistema',
      '501 a 1.000',
      '(11) 98765-4321',
      'Quero emitir as notas do balcão.',
      'Em teste',
      '20 de junho de 2026, 14:32 (horário de Brasília)',
    ]) {
      expect(message.Text).toContain(text)
    }
    expect(message.Text).not.toContain('não solicitou')
    expect(await fixture.countEmails(teamEmail)).toBe(1)
    expect(recordJobRun).toHaveBeenCalledTimes(1)
    const telemetryCalls = JSON.stringify(recordJobRun.mock.calls)
    expect(telemetryCalls).not.toContain('11987654321')
    expect(telemetryCalls).not.toContain('carlo@gelatodobairro.com.br')
  })

  it('shows the optional answers as not provided', async () => {
    const teamEmail = fixture.get<EnvProvider>(EnvProvider).get('SCOOPS_TEAM_ALERT_EMAIL')
    const { whatsapp: _whatsapp, comment: _comment, ...data } = payload()
    const before = await fixture.countEmails(teamEmail)

    const run = await fixture.runInngest({
      id: fixture.idProvider.generate(),
      name: FiscalEarlyAccessRequestedEvent._NAME,
      data: { ...data, establishmentName: 'Sorveteria Sem Contato' },
    })

    expect(run.status.toLowerCase()).toBe('completed')
    await vi.waitFor(async () =>
      expect(await fixture.countEmails(teamEmail)).toBe(before + 1),
    )
    const message = await fixture.waitForEmail(teamEmail)
    expect(message.Text.match(/Não informado/g)).toHaveLength(2)
  })

  it('rejects malformed event data without delivering an email', async () => {
    const teamEmail = fixture.get<EnvProvider>(EnvProvider).get('SCOOPS_TEAM_ALERT_EMAIL')
    const before = await fixture.countEmails(teamEmail)

    const run = await fixture.runInngest({
      id: fixture.idProvider.generate(),
      name: FiscalEarlyAccessRequestedEvent._NAME,
      data: { requestId: 'not-a-uuid' },
    })

    expect(run.status.toLowerCase()).toBe('failed')
    expect(await fixture.countEmails(teamEmail)).toBe(before)
  })
})
