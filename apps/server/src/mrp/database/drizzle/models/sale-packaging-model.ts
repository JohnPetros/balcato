import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

import { productBrandModel } from '@/mrp/database/drizzle/models/product-brand-model'
import { productModel } from '@/mrp/database/drizzle/models/product-model'

export const salePackagingModel = pgTable(
  'sale_packagings',
  {
    id: uuid('id').primaryKey(),
    establishmentId: uuid('establishment_id').notNull(),
    productId: uuid('product_id')
      .notNull()
      .references(() => productModel.id, { onDelete: 'cascade' }),
    brandId: uuid('brand_id').references(() => productBrandModel.id, {
      onDelete: 'cascade',
    }),
    name: text('name').notNull(),
    quantity: numeric('quantity', { precision: 18, scale: 3 }).notNull(),
    price: numeric('price', { precision: 18, scale: 2 }).notNull(),
    isActive: boolean('is_active').notNull().default(true),
    position: integer('position').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull(),
  },
  (table) => [
    index('mrp_sale_packagings_establishment_product_brand_position_idx').on(
      table.establishmentId,
      table.productId,
      table.brandId,
      table.position,
    ),
    uniqueIndex('mrp_sale_packagings_single_name_unique')
      .on(table.establishmentId, table.productId, sql`lower(btrim(${table.name}))`)
      .where(sql`${table.brandId} is null`),
    uniqueIndex('mrp_sale_packagings_brand_name_unique')
      .on(
        table.establishmentId,
        table.productId,
        table.brandId,
        sql`lower(btrim(${table.name}))`,
      )
      .where(sql`${table.brandId} is not null`),
    check('mrp_sale_packagings_quantity_positive', sql`${table.quantity} > 0`),
    check('mrp_sale_packagings_price_non_negative', sql`${table.price} >= 0`),
    check('mrp_sale_packagings_position_non_negative', sql`${table.position} >= 0`),
  ],
)
