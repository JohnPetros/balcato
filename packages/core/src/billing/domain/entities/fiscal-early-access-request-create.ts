import type { FiscalEarlyAccessRequest } from '#billing/domain/entities/fiscal-early-access-request.ts'

export type FiscalEarlyAccessRequestCreate = Omit<
  FiscalEarlyAccessRequest,
  'id' | 'createdAt' | 'updatedAt'
>
