import type { ProductCreate } from '@balcato/core/mrp/domain/structures'
import {
  ProductCategory,
  ProductStatus,
  ProductStockControl,
  ProductUnit,
} from '@balcato/core/mrp/domain/structures'
import type { ComboCreate } from '@balcato/core/pdv/domain/structures'

import { PdvModuleFixture } from '@/pdv/fixtures/pdv-module-fixture'

const firstProductId = '51000000-0000-4000-8000-000000000001'
const secondProductId = '51000000-0000-4000-8000-000000000002'
const firstSalePackagingId = '52000000-0000-4000-8000-000000000001'
const secondSalePackagingId = '52000000-0000-4000-8000-000000000002'
export const BALCATO_SESSION_COOKIE_NAME = 'balcato.session_token'

export function comboCreate(overrides: Partial<ComboCreate> = {}): ComboCreate {
  return {
    establishmentId: PdvModuleFixture.accounts.establishmentId,
    name: 'Chocolate Combo',
    status: 'inactive',
    fixedPrice: 15,
    components: [
      {
        kind: 'resale',
        productId: firstProductId,
        quantity: 1,
        salePackagingId: firstSalePackagingId,
      },
      {
        kind: 'resale',
        productId: secondProductId,
        quantity: 1,
        salePackagingId: secondSalePackagingId,
      },
    ],
    ...overrides,
  }
}

export function productCreate(overrides: Partial<ProductCreate> = {}): ProductCreate {
  return {
    establishmentId: PdvModuleFixture.accounts.establishmentId,
    name: 'Chocolate',
    unit: ProductUnit.Unit,
    categories: [ProductCategory.Resale],
    stockControl: ProductStockControl.Single,
    status: ProductStatus.Active,
    allowNegativeStock: false,
    ...overrides,
  }
}

/** Persists two Single stock Resale products and returns Combo components for them. */
export async function addResaleComponents(fixture: PdvModuleFixture) {
  return Promise.all(
    ['Combo Resale One', 'Combo Resale Two'].map(async (name) => {
      const product = await fixture.addProduct(productCreate({ name }))
      const salePackaging = await fixture.addUnitSalePackaging(product)
      return {
        kind: 'resale' as const,
        productId: product.id,
        quantity: 1,
        salePackagingId: salePackaging.id,
      }
    }),
  )
}

export function expectedUpdatedAt(value: { updatedAt: Date }) {
  return value.updatedAt.toISOString()
}

export async function addPortionWithGlobalAccompaniment(fixture: PdvModuleFixture) {
  const establishmentId = PdvModuleFixture.accounts.establishmentId
  const portion = await fixture.addProduct(
    productCreate({
      name: 'Combo Portion',
      categories: [ProductCategory.Portion],
      currentUnitCost: 2,
    }),
  )
  const size = await fixture.addProductSize({
    establishmentId,
    productId: portion.id,
    name: 'Regular',
    quantity: 1,
    price: 10,
    isActive: true,
  })
  const target = await fixture.addProduct(
    productCreate({
      name: 'Combo Global Topping',
      categories: [ProductCategory.Accompaniment],
      currentUnitCost: 0.5,
      accompanimentPrice: 3.5,
    }),
  )
  const type = await fixture.addAccompanimentType({
    establishmentId,
    name: 'Combo Toppings',
  })
  const global = await fixture.addGlobalAccompaniment({
    establishmentId,
    accompanimentProductId: target.id,
    accompanimentTypeId: type.id,
    quantityPerPortion: 0.5,
    accompanimentPrice: 3.5,
  })
  const row = await fixture.addProductAccompaniment({
    establishmentId,
    productId: portion.id,
    accompanimentProductId: target.id,
    accompanimentTypeId: type.id,
    quantityPerPortion: 0.5,
    globalAccompanimentId: global.id,
  })
  const resale = await fixture.addProduct(
    productCreate({ name: 'Combo Resale', categories: [ProductCategory.Resale] }),
  )
  const salePackaging = await fixture.addUnitSalePackaging(resale, { price: 5 })
  const components = [
    {
      kind: 'portion' as const,
      productId: portion.id,
      quantity: 1,
      sizeId: size.id,
      accompanimentIds: [row.id],
    },
    {
      kind: 'resale' as const,
      productId: resale.id,
      quantity: 1,
      salePackagingId: salePackaging.id,
    },
  ]
  return { portion, size, target, type, global, row, resale, salePackaging, components }
}
