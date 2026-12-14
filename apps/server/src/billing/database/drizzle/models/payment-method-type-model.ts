import {
  PaymentMethodType,
  type PaymentMethodType as PaymentMethodTypeValue,
} from '@balcato/core/billing/domain/structures'
import { pgEnum } from 'drizzle-orm/pg-core'

export const paymentMethodTypeModel = pgEnum(
  'billing_payment_method_type',
  Object.values(PaymentMethodType) as [
    PaymentMethodTypeValue,
    ...PaymentMethodTypeValue[],
  ],
)
