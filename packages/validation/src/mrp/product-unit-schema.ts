import { ProductUnit } from '@balcato/core/mrp/domain/structures'
import { z } from 'zod'

export const productUnitSchema = z.enum(ProductUnit)
