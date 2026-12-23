import type { InferSelectModel } from 'drizzle-orm'

import type { salePackagingModel } from '@/mrp/database/drizzle/models/sale-packaging-model'

export type DrizzleSalePackaging = InferSelectModel<typeof salePackagingModel>
