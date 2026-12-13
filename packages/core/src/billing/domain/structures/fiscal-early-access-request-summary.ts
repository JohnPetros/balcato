import type { FiscalEarlyAccessRequest } from '#billing/domain/entities/fiscal-early-access-request.ts'

export type FiscalEarlyAccessRequestSummary = Pick<
  FiscalEarlyAccessRequest,
  'id' | 'requestedAt' | 'requestedByName'
>
