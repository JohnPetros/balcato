import type { FiscalEarlyAccessRequest } from '#billing/domain/entities/fiscal-early-access-request.ts'
import { Event } from '#shared/domain/events/event.ts'

export class FiscalEarlyAccessRequestedEvent extends Event<{
  requestId: FiscalEarlyAccessRequest['id']
  establishmentId: FiscalEarlyAccessRequest['establishmentId']
  establishmentName: string
  requestedByUserId: FiscalEarlyAccessRequest['requestedByUserId']
  requestedByName: FiscalEarlyAccessRequest['requestedByName']
  requestedByEmail: string
  nfceIssuance: FiscalEarlyAccessRequest['nfceIssuance']
  monthlySalesRange: FiscalEarlyAccessRequest['monthlySalesRange']
  whatsapp?: FiscalEarlyAccessRequest['whatsapp']
  comment?: FiscalEarlyAccessRequest['comment']
  accessStatus: FiscalEarlyAccessRequest['accessStatus']
  requestedAt: FiscalEarlyAccessRequest['requestedAt']
}> {
  static readonly _NAME = 'billing/fiscal-early-access.requested'

  constructor(payload: FiscalEarlyAccessRequestedEvent['payload']) {
    super(FiscalEarlyAccessRequestedEvent._NAME, payload)
  }
}
