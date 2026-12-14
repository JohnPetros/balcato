import {
  FiscalMonthlySalesRange,
  type FiscalMonthlySalesRange as FiscalMonthlySalesRangeValue,
} from '@balcato/core/billing/domain/structures'
import { pgEnum } from 'drizzle-orm/pg-core'

export const fiscalMonthlySalesRangeModel = pgEnum(
  'billing_fiscal_monthly_sales_range',
  Object.values(FiscalMonthlySalesRange) as [
    FiscalMonthlySalesRangeValue,
    ...FiscalMonthlySalesRangeValue[],
  ],
)
