import {
  FiscalNfceIssuance,
  type FiscalNfceIssuance as FiscalNfceIssuanceValue,
} from '@balcato/core/billing/domain/structures'
import { pgEnum } from 'drizzle-orm/pg-core'

export const fiscalNfceIssuanceModel = pgEnum(
  'billing_fiscal_nfce_issuance',
  Object.values(FiscalNfceIssuance) as [
    FiscalNfceIssuanceValue,
    ...FiscalNfceIssuanceValue[],
  ],
)
