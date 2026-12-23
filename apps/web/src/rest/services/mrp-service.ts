import type {
  AccompanimentType,
  Brand,
  Product,
  Production,
  StockTransaction,
} from '@balcato/core/mrp/domain/entities'
import type { MrpService as MrpRestService } from '@balcato/core/mrp/interfaces'
import type {
  ProductCatalogPage,
  ProductCatalogRow,
  ProductBrandStock,
  ProductStockDetails,
  ProductRecipeDetails,
  ProductionPreview,
  RegisterProductInput,
  StockBalance,
  StockTransactionPage,
  ProductAccompanimentsDetails,
  ProductAccompanimentDetails,
  ProductAccompanimentCandidate,
  LinkProductAccompanimentInput,
  UpdateProductAccompanimentInput,
  SaveAccompanimentTypeInput,
  AccompanimentTypePage,
  ProductCategoryRemovalImpact,
  ChangeProductCategoriesInput,
  PreviewProductUnitChangeInput,
  ProductUnitChangePreview,
  ChangeProductUnitInput,
  ProductRemovalImpact,
  ProductSettingsDetails,
  UpdateProductSettingsInput,
  ProductPricingDetails,
  ProductSizePricing,
  RegisterProductSizeInput,
  SalePackagingInput,
  SalePackagingPricing,
  SalePackagingRemovalImpact,
  UpdateSalePackagingInput,
  UpdateProductSizeInput,
  AccompanimentPortionCandidate,
  AccompanimentPortionDetails,
  AccompanimentPortionsPage,
  GlobalAccompanimentDetails,
  LinkAccompanimentPortionsInput,
  UpdateGlobalAccompanimentInput,
} from '@balcato/core/mrp/domain/structures'
import { RestResponse } from '@balcato/core/shared/responses/rest-response'
import type { RestClient } from '@balcato/core/shared/interfaces'
import { PaginationResponse } from '@balcato/core/shared/responses/pagination-response'

type ProductJson = Omit<Product, 'createdAt' | 'updatedAt'> & {
  createdAt: string
  updatedAt: string
}

type ProductCatalogRowJson = Omit<ProductCatalogRow, 'product'> & {
  product: ProductJson
}

type BrandJson = Omit<Brand, 'createdAt' | 'updatedAt'> & {
  createdAt: string
  updatedAt: string
}

type ProductBrandStockJson = Omit<ProductBrandStock, 'brand'> & { brand: BrandJson }

type ProductStockDetailsJson = Omit<ProductStockDetails, 'product' | 'brands'> & {
  product: ProductJson
  brands: readonly ProductBrandStockJson[]
}

type ProductRecipeDetailsJson = Omit<ProductRecipeDetails, 'product'> & {
  product: ProductJson
}

type ProductSizePricingJson = Omit<ProductSizePricing, 'size'> & {
  size: Omit<ProductSizePricing['size'], 'createdAt' | 'updatedAt'> & {
    createdAt: string
    updatedAt: string
  }
}

type SalePackagingPricingJson = Omit<SalePackagingPricing, 'brand' | 'salePackagings'> & {
  brand?: BrandJson
  salePackagings: readonly SalePackagingJson[]
}

type SalePackagingJson = Omit<
  SalePackagingPricing['salePackagings'][number],
  'createdAt' | 'updatedAt'
> & {
  createdAt: string
  updatedAt: string
}

type ProductPricingDetailsJson = Omit<
  ProductPricingDetails,
  'product' | 'sizes' | 'salePackagingLists'
> & {
  product: ProductJson
  sizes: readonly ProductSizePricingJson[]
  salePackagingLists: readonly SalePackagingPricingJson[]
}

type ProductSettingsDetailsJson = Omit<ProductSettingsDetails, 'product'> & {
  product: ProductJson
}
type ProductionJson = Omit<Production, 'occurredAt'> & {
  occurredAt: string
}

type StockTransactionJson = Omit<StockTransaction, 'occurredAt'> & {
  occurredAt: string
}

type StockTransactionPageJson = Omit<StockTransactionPage, 'items'> & {
  items: readonly StockTransactionJson[]
}

type AccompanimentTypeJson = Omit<AccompanimentType, 'createdAt' | 'updatedAt'> & {
  createdAt: string
  updatedAt: string
}

type ProductAccompanimentsDetailsJson = Omit<ProductAccompanimentsDetails, 'product'> & {
  product: ProductJson
}

type AccompanimentTypePageJson = Omit<AccompanimentTypePage, 'items'> & {
  items: readonly { type: AccompanimentTypeJson; usageCount: number }[]
}

type ProductCatalogPageJson = {
  items: readonly ProductCatalogRowJson[]
  page: number
  pageSize: number
  total?: number
  totalItems?: number
  totalPages: number
  kpis: ProductCatalogPage['kpis']
}

function mapProduct(product: ProductJson): Product {
  return {
    ...product,
    createdAt: new Date(product.createdAt),
    updatedAt: new Date(product.updatedAt),
  }
}

function mapCatalogPage(response: ProductCatalogPageJson): ProductCatalogPage {
  return Object.assign(
    new PaginationResponse(
      response.items.map((row) => ({ ...row, product: mapProduct(row.product) })),
      response.page,
      response.pageSize,
      response.totalItems ?? response.total ?? 0,
      response.totalPages,
    ),
    { kpis: response.kpis },
  )
}

function mapBrand(brand: BrandJson): Brand {
  return {
    ...brand,
    createdAt: new Date(brand.createdAt),
    updatedAt: new Date(brand.updatedAt),
  }
}

function mapProductStock(response: ProductStockDetailsJson): ProductStockDetails {
  return {
    ...response,
    product: mapProduct(response.product),
    brands: response.brands.map((item) => ({ ...item, brand: mapBrand(item.brand) })),
  }
}

function mapProductRecipe(response: ProductRecipeDetailsJson): ProductRecipeDetails {
  return { ...response, product: mapProduct(response.product) }
}

function mapProductPricing(response: ProductPricingDetailsJson): ProductPricingDetails {
  return {
    ...response,
    product: mapProduct(response.product),
    sizes: response.sizes.map(({ size, ...pricing }) => ({
      ...pricing,
      size: {
        ...size,
        createdAt: new Date(size.createdAt),
        updatedAt: new Date(size.updatedAt),
      },
    })),
    salePackagingLists: response.salePackagingLists.map(mapSalePackagingPricing),
  }
}

function mapSalePackagingPricing({
  brand,
  salePackagings,
  ...pricing
}: SalePackagingPricingJson): SalePackagingPricing {
  return {
    ...pricing,
    brand: brand ? mapBrand(brand) : undefined,
    salePackagings: salePackagings.map((salePackaging) => ({
      ...salePackaging,
      createdAt: new Date(salePackaging.createdAt),
      updatedAt: new Date(salePackaging.updatedAt),
    })),
  }
}

function mapProductPricingResponse(
  response: RestResponse<ProductPricingDetailsJson>,
): RestResponse<ProductPricingDetails> {
  if (!response.isSuccessful)
    return response as unknown as RestResponse<ProductPricingDetails>

  return new RestResponse({
    body: mapProductPricing(response.body),
    statusCode: response.statusCode,
    headers: response.headers,
  })
}

// A By-brand product keeps its sale packagings under each brand.
function getSalePackagingsPath(productId: string, brandId?: string) {
  const brandPath = brandId ? `/brands/${brandId}` : ''

  return `/products/${productId}${brandPath}/sale-packagings`
}

function mapProductSettings(
  response: ProductSettingsDetailsJson,
): ProductSettingsDetails {
  return { ...response, product: mapProduct(response.product) }
}

function mapProduction(production: ProductionJson): Production {
  return {
    ...production,
    occurredAt: new Date(production.occurredAt),
  }
}

function mapStockTransactionPage(
  response: StockTransactionPageJson,
): StockTransactionPage {
  return {
    ...response,
    items: response.items.map((item) => ({
      ...item,
      occurredAt: new Date(item.occurredAt),
    })),
  }
}

function mapAccompanimentType(type: AccompanimentTypeJson): AccompanimentType {
  return {
    ...type,
    createdAt: new Date(type.createdAt),
    updatedAt: new Date(type.updatedAt),
  }
}

function mapProductAccompaniments(
  response: ProductAccompanimentsDetailsJson,
): ProductAccompanimentsDetails {
  return { ...response, product: mapProduct(response.product) }
}

function mapAccompanimentTypePage(
  response: AccompanimentTypePageJson,
): AccompanimentTypePage {
  return Object.assign(
    new PaginationResponse(
      response.items.map((item) => ({ ...item, type: mapAccompanimentType(item.type) })),
      response.page,
      response.pageSize,
      response.total,
      response.totalPages,
    ),
  )
}

function buildRemovalQuery(
  scope: Parameters<MrpRestService['removeProductAccompaniment']>[2],
): string {
  return scope ? `?${new URLSearchParams({ scope }).toString()}` : ''
}

export const MrpService = (restClient: RestClient): MrpRestService => ({
  async listProducts(input) {
    const params = new URLSearchParams()
    if (input.search) params.set('search', input.search)
    input.categories?.forEach((category) => params.append('category', category))
    if (input.usedAsAccompanimentId) {
      params.set('usedAsAccompanimentId', input.usedAsAccompanimentId)
    }
    if (input.status) params.set('status', input.status)
    if (input.stockSituation) params.set('stockSituation', input.stockSituation)
    if (input.sortBy) params.set('sortBy', input.sortBy)
    if (input.sortDirection) params.set('sortDirection', input.sortDirection)
    params.set('page', String(input.page))
    params.set('pageSize', String(input.pageSize))

    const response = await restClient.get<ProductCatalogPageJson>(
      `/products?${params.toString()}`,
    )

    if (!response.isSuccessful) {
      return response as unknown as RestResponse<ProductCatalogPage>
    }

    return new RestResponse({
      body: mapCatalogPage(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async registerProduct(input: RegisterProductInput) {
    const response = await restClient.post<ProductJson>('/products', input)

    if (!response.isSuccessful) return response as unknown as RestResponse<Product>

    return new RestResponse({
      body: mapProduct(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async getProductSettings(productId) {
    const response = await restClient.get<ProductSettingsDetailsJson>(
      `/products/${productId}/settings`,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductSettingsDetails>

    return new RestResponse({
      body: mapProductSettings(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async updateProductSettings(productId, input: UpdateProductSettingsInput) {
    const response = await restClient.patch<ProductSettingsDetailsJson>(
      `/products/${productId}/settings`,
      { ...input, expectedUpdatedAt: input.expectedUpdatedAt.toISOString() },
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductSettingsDetails>

    return new RestResponse({
      body: mapProductSettings(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async getProductCategoryRemovalImpact(productId, category) {
    const params = new URLSearchParams({ category })
    const response = await restClient.get<ProductCategoryRemovalImpact>(
      `/products/${productId}/category-removal-impact?${params.toString()}`,
    )
    return response as unknown as RestResponse<ProductCategoryRemovalImpact>
  },

  async changeProductCategories(productId, input: ChangeProductCategoriesInput) {
    const response = await restClient.patch<ProductSettingsDetailsJson>(
      `/products/${productId}/categories`,
      { ...input, expectedUpdatedAt: input.expectedUpdatedAt.toISOString() },
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductSettingsDetails>

    return new RestResponse({
      body: mapProductSettings(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async previewProductUnitChange(productId, input: PreviewProductUnitChangeInput) {
    const response = await restClient.post<ProductUnitChangePreview>(
      `/products/${productId}/unit-change-preview`,
      input,
    )
    return response as unknown as RestResponse<ProductUnitChangePreview>
  },

  async changeProductUnit(productId, input: ChangeProductUnitInput) {
    const response = await restClient.patch<ProductSettingsDetailsJson>(
      `/products/${productId}/unit`,
      { ...input, expectedUpdatedAt: input.expectedUpdatedAt.toISOString() },
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductSettingsDetails>

    return new RestResponse({
      body: mapProductSettings(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async getProductRemovalImpact(productId) {
    const response = await restClient.get<ProductRemovalImpact>(
      `/products/${productId}/removal-impact`,
    )
    return response as unknown as RestResponse<ProductRemovalImpact>
  },

  removeProduct(productId) {
    return restClient.delete<void>(`/products/${productId}`)
  },

  async getProductPricing(productId) {
    const response = await restClient.get<ProductPricingDetailsJson>(
      `/products/${productId}/pricing`,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductPricingDetails>

    return new RestResponse({
      body: mapProductPricing(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async registerProductSize(productId, input: RegisterProductSizeInput) {
    const response = await restClient.post<ProductPricingDetailsJson>(
      `/products/${productId}/sizes`,
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductPricingDetails>

    return new RestResponse({
      body: mapProductPricing(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async updateProductSize(productId, sizeId, input: UpdateProductSizeInput) {
    const response = await restClient.patch<ProductPricingDetailsJson>(
      `/products/${productId}/sizes/${sizeId}`,
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductPricingDetails>

    return new RestResponse({
      body: mapProductPricing(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  removeProductSize(productId, sizeId) {
    return restClient.delete<void>(`/products/${productId}/sizes/${sizeId}`)
  },

  async registerSalePackaging(productId, input: SalePackagingInput, brandId?: string) {
    const response = await restClient.post<ProductPricingDetailsJson>(
      getSalePackagingsPath(productId, brandId),
      input,
    )

    return mapProductPricingResponse(response)
  },

  async updateSalePackaging(productId, salePackagingId, input: UpdateSalePackagingInput) {
    const response = await restClient.patch<ProductPricingDetailsJson>(
      `${getSalePackagingsPath(productId)}/${salePackagingId}`,
      input,
    )

    return mapProductPricingResponse(response)
  },

  async removeSalePackaging(productId, salePackagingId) {
    const response = await restClient.delete<ProductPricingDetailsJson>(
      `${getSalePackagingsPath(productId)}/${salePackagingId}`,
    )

    return mapProductPricingResponse(response)
  },

  getSalePackagingRemovalImpact(productId, salePackagingId) {
    return restClient.get<SalePackagingRemovalImpact>(
      `/products/${productId}/sale-packagings/${salePackagingId}/removal-impact`,
    )
  },

  async getProductStock(productId) {
    const response = await restClient.get<ProductStockDetailsJson>(
      `/products/${productId}/stock`,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductStockDetails>

    return new RestResponse({
      body: mapProductStock(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async getProductRecipe(productId) {
    const response = await restClient.get<ProductRecipeDetailsJson>(
      `/products/${productId}/recipe`,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductRecipeDetails>
    return new RestResponse({
      body: mapProductRecipe(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async saveRecipeYield(productId, input) {
    const response = await restClient.put<ProductRecipeDetailsJson>(
      `/products/${productId}/recipe`,
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductRecipeDetails>
    return new RestResponse({
      body: mapProductRecipe(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async addRecipeIngredient(productId, input) {
    const response = await restClient.post<ProductRecipeDetailsJson>(
      `/products/${productId}/recipe/ingredients`,
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductRecipeDetails>
    return new RestResponse({
      body: mapProductRecipe(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async updateRecipeIngredient(productId, lineId, input) {
    const response = await restClient.patch<ProductRecipeDetailsJson>(
      `/products/${productId}/recipe/ingredients/${lineId}`,
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductRecipeDetails>
    return new RestResponse({
      body: mapProductRecipe(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  removeRecipeIngredient(productId, lineId) {
    return restClient.delete<void>(`/products/${productId}/recipe/ingredients/${lineId}`)
  },

  async previewProduction(productId, input) {
    const response = await restClient.post<ProductionPreview>(
      `/products/${productId}/production-preview`,
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductionPreview>
    return new RestResponse({
      body: response.body,
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async registerProduction(productId, input) {
    const response = await restClient.post<ProductionJson>(
      `/products/${productId}/productions`,
      input,
    )
    if (!response.isSuccessful) return response as unknown as RestResponse<Production>
    return new RestResponse({
      body: mapProduction(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async registerProductBrand(productId, input) {
    const response = await restClient.post<ProductBrandStockJson>(
      `/products/${productId}/brands`,
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductBrandStock>

    return new RestResponse({
      body: { ...response.body, brand: mapBrand(response.body.brand) },
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async updateProductBrand(productId, brandId, input) {
    const response = await restClient.patch<ProductBrandStockJson>(
      `/products/${productId}/brands/${brandId}`,
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductBrandStock>

    return new RestResponse({
      body: { ...response.body, brand: mapBrand(response.body.brand) },
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async setPrimaryProductBrand(productId, brandId) {
    const response = await restClient.patch<ProductBrandStockJson>(
      `/products/${productId}/brands/${brandId}/primary`,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductBrandStock>

    return new RestResponse({
      body: { ...response.body, brand: mapBrand(response.body.brand) },
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  removeProductBrand(productId, brandId) {
    return restClient.delete<void>(`/products/${productId}/brands/${brandId}`)
  },

  adjustProductStock(productId, input) {
    return restClient.post<StockBalance>(
      `/products/${productId}/stock-adjustments`,
      input,
    )
  },

  async listStockTransactions(productId, input) {
    const params = new URLSearchParams({
      page: String(input.page),
      limit: String(input.limit),
    })
    if (input.type) params.set('type', input.type)
    if (input.brandId) params.set('brandId', input.brandId)
    if (input.from) params.set('from', input.from.toISOString())
    if (input.to) params.set('to', input.to.toISOString())

    const response = await restClient.get<StockTransactionPageJson>(
      `/products/${productId}/stock-transactions?${params.toString()}`,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<StockTransactionPage>

    return new RestResponse({
      body: mapStockTransactionPage(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async getProductAccompaniments(productId) {
    const response = await restClient.get<ProductAccompanimentsDetailsJson>(
      `/products/${productId}/accompaniments`,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<ProductAccompanimentsDetails>
    return new RestResponse({
      body: mapProductAccompaniments(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async linkProductAccompaniment(productId, input: LinkProductAccompanimentInput) {
    const response = await restClient.post<ProductAccompanimentDetails>(
      `/products/${productId}/accompaniments`,
      input,
    )
    return response as unknown as RestResponse<ProductAccompanimentDetails>
  },

  async updateProductAccompaniment(
    productId,
    linkId,
    input: UpdateProductAccompanimentInput,
  ) {
    const response = await restClient.patch<ProductAccompanimentDetails>(
      `/products/${productId}/accompaniments/${linkId}`,
      input,
    )
    return response as unknown as RestResponse<ProductAccompanimentDetails>
  },

  async listProductAccompanimentCandidates(productId) {
    const response = await restClient.get<ProductAccompanimentCandidate[]>(
      `/products/${productId}/accompaniments/candidates`,
    )
    return response as unknown as RestResponse<ProductAccompanimentCandidate[]>
  },

  removeProductAccompaniment(productId, linkId, scope) {
    return restClient.delete<void>(
      `/products/${productId}/accompaniments/${linkId}${buildRemovalQuery(scope)}`,
    )
  },

  async listAccompanimentPortions(productId, input) {
    const params = new URLSearchParams()
    if (input.search) params.set('search', input.search)
    params.set('page', String(input.page))
    params.set('pageSize', String(input.pageSize))
    const response = await restClient.get<AccompanimentPortionsPage>(
      `/products/${productId}/portions?${params.toString()}`,
    )
    return response as unknown as RestResponse<AccompanimentPortionsPage>
  },

  async listAccompanimentPortionCandidates(productId) {
    const response = await restClient.get<AccompanimentPortionCandidate[]>(
      `/products/${productId}/portions/candidates`,
    )
    return response as unknown as RestResponse<AccompanimentPortionCandidate[]>
  },

  async linkAccompanimentPortions(productId, input: LinkAccompanimentPortionsInput) {
    const response = await restClient.post<AccompanimentPortionDetails[]>(
      `/products/${productId}/portions`,
      input,
    )
    return response as unknown as RestResponse<AccompanimentPortionDetails[]>
  },

  async getGlobalAccompaniment(productId) {
    const response = await restClient.get<GlobalAccompanimentDetails>(
      `/products/${productId}/global-accompaniment`,
    )
    return response as unknown as RestResponse<GlobalAccompanimentDetails>
  },

  async updateGlobalAccompaniment(productId, input: UpdateGlobalAccompanimentInput) {
    const response = await restClient.patch<GlobalAccompanimentDetails>(
      `/products/${productId}/global-accompaniment`,
      input,
    )
    return response as unknown as RestResponse<GlobalAccompanimentDetails>
  },

  removeGlobalAccompaniment(productId, options) {
    const query = options?.keepPortionLinks ? '?keepPortionLinks=true' : ''
    return restClient.delete<void>(`/products/${productId}/global-accompaniment${query}`)
  },

  async listAccompanimentTypes(input) {
    const params = new URLSearchParams({
      page: String(input.page),
      pageSize: String(input.pageSize),
    })
    if (input.search) params.set('search', input.search)
    const response = await restClient.get<AccompanimentTypePageJson>(
      `/accompaniment-types?${params.toString()}`,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<AccompanimentTypePage>
    return new RestResponse({
      body: mapAccompanimentTypePage(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async createAccompanimentType(input: SaveAccompanimentTypeInput) {
    const response = await restClient.post<AccompanimentTypeJson>(
      '/accompaniment-types',
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<AccompanimentType>
    return new RestResponse({
      body: mapAccompanimentType(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  async renameAccompanimentType(typeId, input: SaveAccompanimentTypeInput) {
    const response = await restClient.patch<AccompanimentTypeJson>(
      `/accompaniment-types/${typeId}`,
      input,
    )
    if (!response.isSuccessful)
      return response as unknown as RestResponse<AccompanimentType>
    return new RestResponse({
      body: mapAccompanimentType(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },

  removeAccompanimentType(typeId) {
    return restClient.delete<void>(`/accompaniment-types/${typeId}`)
  },
})
