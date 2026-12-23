import { z } from 'zod'

import { registerSalePackagingSchema } from '../mrp/register-sale-packaging-schema.ts'
import { isValidScaleNumber } from './is-valid-scale-number.ts'

const QUANTITY_PATTERN = /^(?:\d+|\d*\.\d{1,3})$/
const PRICE_PATTERN = /^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/

export const salePackagingFormSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome da embalagem.')
    .max(120, 'O nome da embalagem deve possuir entre 1 e 120 caracteres.'),
  quantity: z
    .string()
    .refine(
      (value) =>
        isValidScaleNumber(
          value,
          QUANTITY_PATTERN,
          (quantity) =>
            registerSalePackagingSchema.shape.quantity.safeParse(quantity).success,
        ),
      'Informe uma quantidade maior que zero, com até três casas decimais.',
    ),
  price: z
    .string()
    .refine(
      (value) =>
        isValidScaleNumber(
          value,
          PRICE_PATTERN,
          (price) => registerSalePackagingSchema.shape.price.safeParse(price).success,
        ),
      'Informe um preço válido, com até duas casas decimais.',
    ),
  isActive: z.boolean(),
})
