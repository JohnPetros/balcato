import type { MrpDatabase, MrpDatabaseRepositories } from '@balcato/core/mrp/interfaces'
import type { Product } from '@balcato/core/mrp/domain/entities'
import type {
  AccompanimentTypesRepository,
  BrandsRepository,
  GlobalAccompanimentsRepository,
  ProductAccompanimentsRepository,
  ProductsRepository,
  ProductSizesRepository,
  SalePackagingsRepository,
  StockBalancesRepository,
} from '@balcato/core/mrp/interfaces'
import {
  ProductCategory,
  ProductSortDirection,
  ProductSortField,
  ProductStatus,
  ProductStockControl,
  type ProductCatalogPage,
} from '@balcato/core/mrp/domain/structures'
import type {
  SaleItemKind,
  SalesCatalogAccompaniment,
  SalesCatalogBrand,
  SalesCatalogProduct,
  SalesCatalogSalePackaging,
  SalesCatalogSize,
} from '@balcato/core/pdv/domain/structures'
import type { SalesCatalogProvider } from '@balcato/core/pdv/interfaces'
import { ServiceUnavailableError } from '@balcato/core/shared/domain/errors'
import { Injectable } from '@nestjs/common'

const CATALOG_BATCH_SIZE = 50
type MatchingProductsInput = Parameters<SalesCatalogProvider['findAllMatching']>[0]
type ProductCatalogRow = ProductCatalogPage['items'][number]
type StoredSalePackaging = Awaited<
  ReturnType<SalePackagingsRepository['findManyByProductId']>
>[number]
type StockBalance = Awaited<
  ReturnType<StockBalancesRepository['findManyByProductId']>
>[number]
type EnrichedSalesCatalogAccompaniment = SalesCatalogAccompaniment & {
  readonly productId: string
  readonly brandId?: string
  readonly availableQuantity: number
}

class MrpSalesCatalogReader implements SalesCatalogProvider {
  constructor(
    private readonly productsRepository: ProductsRepository,
    private readonly productSizesRepository: ProductSizesRepository,
    private readonly productAccompanimentsRepository: ProductAccompanimentsRepository,
    private readonly globalAccompanimentsRepository: GlobalAccompanimentsRepository,
    private readonly accompanimentTypesRepository: AccompanimentTypesRepository,
    private readonly salePackagingsRepository: SalePackagingsRepository,
    private readonly brandsRepository: BrandsRepository,
    private readonly stockBalancesRepository: StockBalancesRepository,
  ) {}

  async findProductIdsByName(
    establishmentId: string,
    search: string,
  ): Promise<readonly string[]> {
    return this.runSafely(async () => {
      const query = {
        establishmentId,
        search,
        page: 1,
        pageSize: CATALOG_BATCH_SIZE,
        sortBy: ProductSortField.Name,
        sortDirection: ProductSortDirection.Ascending,
      } satisfies Parameters<ProductsRepository['findMany']>[0]
      const firstPage = await this.productsRepository.findMany(query)
      const pages = await this.loadProductPages(query, firstPage)
      return [
        ...new Set(
          pages.flatMap((page) =>
            page.items
              .filter(({ product }) => product.establishmentId === establishmentId)
              .map(({ product }) => product.id),
          ),
        ),
      ]
    })
  }

  async findByProductIds(
    establishmentId: string,
    productIds: readonly string[],
  ): Promise<readonly SalesCatalogProduct[]> {
    if (productIds.length === 0) return []

    return this.runSafely(async () => {
      const uniqueProductIds = [...new Set(productIds)]
      const products = await Promise.all(
        uniqueProductIds.map((productId) =>
          this.productsRepository.findById(establishmentId, productId),
        ),
      )
      const mappedProducts = await Promise.all(
        products.map((product) =>
          product
            ? this.mapProduct(establishmentId, product)
            : Promise.resolve(undefined),
        ),
      )
      return mappedProducts.filter(
        (product): product is SalesCatalogProduct => product !== undefined,
      )
    })
  }

  async findByProductId(
    establishmentId: string,
    productId: string,
  ): Promise<SalesCatalogProduct | undefined> {
    return this.runSafely(async () => {
      const product = await this.productsRepository.findById(establishmentId, productId)
      if (!product) return undefined
      return this.mapProduct(establishmentId, product)
    })
  }

  /**
   * Returns every active Portion or Resale product of the establishment that matches the
   * optional name search and kind, ordered by name and then by product id (the
   * repository breaks name ties by id). The result is unbounded and carries no
   * eligibility filtering: availability and visibility belong to the consuming use case.
   */
  async findAllMatching(
    input: MatchingProductsInput,
  ): Promise<readonly SalesCatalogProduct[]> {
    return this.runSafely(() => this.loadMatchingProducts(input))
  }

  private async loadMatchingProducts(
    input: MatchingProductsInput,
  ): Promise<readonly SalesCatalogProduct[]> {
    const query = this.createMatchingQuery(input)
    const firstPage = await this.productsRepository.findMany(query)
    const pages = await this.loadProductPages(query, firstPage)
    return this.mapPages(input.establishmentId, pages)
  }

  /**
   * Maps every row to its sale facts; products the mapper rejects are dropped.
   */
  private async mapPages(
    establishmentId: string,
    pages: readonly ProductCatalogPage[],
  ): Promise<readonly SalesCatalogProduct[]> {
    const rows = pages.flatMap((page) => page.items)
    const products = await Promise.all(
      rows.map((row) => this.mapProduct(establishmentId, row.product, row)),
    )
    return products.filter((product) => product !== undefined)
  }

  /** Active products only, in both sale categories unless the kind narrows them to one. */
  private createMatchingQuery(
    input: MatchingProductsInput,
  ): Parameters<ProductsRepository['findMany']>[0] {
    return {
      ...this.createOrderedBatchQuery(),
      establishmentId: input.establishmentId,
      search: input.search,
      categories: this.getMatchingCategories(input.kind),
      status: ProductStatus.Active,
    }
  }

  /** Both sale categories, unless the requested kind narrows the query to one. */
  private getMatchingCategories(kind?: SaleItemKind): ProductCategory[] {
    return kind ? [kind] : [ProductCategory.Portion, ProductCategory.Resale]
  }

  /** The first batch of `CATALOG_BATCH_SIZE` products, name ascending. */
  private createOrderedBatchQuery() {
    return {
      page: 1,
      pageSize: CATALOG_BATCH_SIZE,
      sortBy: ProductSortField.Name,
      sortDirection: ProductSortDirection.Ascending,
    }
  }

  private async mapProduct(
    establishmentId: string,
    product: Product,
    catalogRow?: ProductCatalogRow,
  ): Promise<SalesCatalogProduct | undefined> {
    if (product.establishmentId !== establishmentId) return undefined
    const kind = this.getProductKind(product)
    if (!kind) return undefined

    const stockBalances =
      catalogRow &&
      (kind === 'portion' || product.stockControl === ProductStockControl.Single)
        ? []
        : await this.stockBalancesRepository.findManyByProductId(
            establishmentId,
            product.id,
          )
    const stockQuantity =
      catalogRow?.stockQuantity ?? this.getTotalStockQuantity(stockBalances)
    const productIsActive = product.status === ProductStatus.Active

    if (kind === 'portion') {
      const [rawSizes, links] = await Promise.all([
        this.productSizesRepository.findManyByProductId(establishmentId, product.id),
        this.productAccompanimentsRepository.findManyByProductId(
          establishmentId,
          product.id,
        ),
      ])
      const sizes = rawSizes.filter(
        (size) =>
          size.establishmentId === establishmentId && size.productId === product.id,
      )
      const scopedLinks = links.filter(
        (link) =>
          link.establishmentId === establishmentId && link.productId === product.id,
      )
      const accompaniments = await Promise.all(
        scopedLinks.map((link) => this.mapAccompaniment(establishmentId, link)),
      )
      const mappedSizes = sizes.map((size) =>
        this.mapSize(size, accompaniments, stockQuantity, productIsActive),
      )
      const isAvailable = mappedSizes.some((size) => size.isActive && size.isAvailable)
      return {
        productId: product.id,
        name: product.name,
        unit: product.unit,
        kind,
        stockControl: product.stockControl,
        isActive: product.status === ProductStatus.Active,
        isAvailable,
        sizes: mappedSizes,
        salePackagings: [],
        resaleBrands: [],
      }
    }

    return this.mapResaleProduct(establishmentId, product, stockBalances, stockQuantity)
  }

  private async mapResaleProduct(
    establishmentId: string,
    product: Product,
    stockBalances: readonly StockBalance[],
    stockQuantity: number,
  ): Promise<SalesCatalogProduct> {
    const [rawSalePackagings, rawBrands] = await Promise.all([
      this.salePackagingsRepository.findManyByProductId(establishmentId, product.id),
      product.stockControl === ProductStockControl.ByBrand
        ? this.brandsRepository.findManyByProductId(establishmentId, product.id)
        : Promise.resolve([]),
    ])
    const salePackagings = rawSalePackagings.filter(
      (salePackaging) =>
        salePackaging.establishmentId === establishmentId &&
        salePackaging.productId === product.id,
    )
    const productIsActive = product.status === ProductStatus.Active
    const facts = {
      productId: product.id,
      name: product.name,
      unit: product.unit,
      kind: 'resale' as const,
      stockControl: product.stockControl,
      isActive: productIsActive,
      sizes: [],
    }

    if (product.stockControl === ProductStockControl.Single) {
      const mapped = this.mapSalePackagings(
        salePackagings.filter((salePackaging) => salePackaging.brandId === undefined),
        stockQuantity,
        productIsActive,
      )
      return {
        ...facts,
        isAvailable: mapped.some((salePackaging) => salePackaging.isAvailable),
        availableQuantity: stockQuantity,
        salePackagings: mapped,
        resaleBrands: [],
      }
    }

    const brands = rawBrands.filter((brand) => brand.productId === product.id)
    const mappedBrands = brands.map((brand): SalesCatalogBrand => {
      const availableQuantity = this.getStockQuantity(stockBalances, brand.id)
      const mapped = this.mapSalePackagings(
        salePackagings.filter((salePackaging) => salePackaging.brandId === brand.id),
        availableQuantity,
        productIsActive,
      )
      return {
        brandId: brand.id,
        name: brand.name,
        isActive: mapped.some((salePackaging) => salePackaging.isActive),
        isAvailable: mapped.some((salePackaging) => salePackaging.isAvailable),
        availableQuantity,
        salePackagings: mapped,
      }
    })
    return {
      ...facts,
      isAvailable: mappedBrands.some((brand) => brand.isAvailable),
      salePackagings: [],
      resaleBrands: mappedBrands,
    }
  }

  /** Keeps the repository's sale order. */
  private mapSalePackagings(
    salePackagings: readonly StoredSalePackaging[],
    stockQuantity: number,
    productIsActive: boolean,
  ): readonly SalesCatalogSalePackaging[] {
    return salePackagings.map((salePackaging) => ({
      salePackagingId: salePackaging.id,
      name: salePackaging.name,
      quantity: salePackaging.quantity,
      basePrice: salePackaging.price,
      isActive: salePackaging.isActive,
      isAvailable:
        productIsActive &&
        salePackaging.isActive &&
        stockQuantity >= salePackaging.quantity,
    }))
  }

  private mapSize(
    size: Awaited<ReturnType<ProductSizesRepository['findManyByProductId']>>[number],
    accompaniments: readonly SalesCatalogAccompaniment[],
    stockQuantity: number,
    productIsActive: boolean,
  ): SalesCatalogSize {
    return {
      sizeId: size.id,
      name: size.name,
      quantity: size.quantity,
      basePrice: size.price,
      isActive: size.isActive,
      isAvailable: productIsActive && size.isActive && stockQuantity >= size.quantity,
      accompaniments,
    }
  }

  private async mapAccompaniment(
    establishmentId: string,
    link: Awaited<
      ReturnType<ProductAccompanimentsRepository['findManyByProductId']>
    >[number],
  ): Promise<EnrichedSalesCatalogAccompaniment> {
    const { product, type, brands, balances, accompanimentPrice } =
      await this.loadAccompanimentFacts(establishmentId, link)
    const source = this.resolveAccompanimentSource(product, brands)
    const availableQuantity = this.getStockQuantity(balances, source?.brandId)

    const isActive = Boolean(
      type?.establishmentId === establishmentId &&
        source?.isActive &&
        accompanimentPrice !== undefined,
    )
    return {
      accompanimentId: link.id,
      productId: link.accompanimentProductId,
      ...(source?.brandId ? { brandId: source.brandId } : {}),
      name: product?.name ?? 'Acompanhamento indisponível',
      type: type?.name ?? 'Tipo indisponível',
      quantityPerPortion: link.quantityPerPortion,
      basePrice: accompanimentPrice ?? 0,
      isActive,
      isAvailable: isActive && availableQuantity >= link.quantityPerPortion,
      availableQuantity,
    }
  }

  private async loadAccompanimentFacts(
    establishmentId: string,
    link: Awaited<
      ReturnType<ProductAccompanimentsRepository['findManyByProductId']>
    >[number],
  ) {
    const [product, type, brands, balances, accompanimentPrice] = await Promise.all([
      this.productsRepository.findById(establishmentId, link.accompanimentProductId),
      this.accompanimentTypesRepository.findById(
        establishmentId,
        link.accompanimentTypeId,
      ),
      this.brandsRepository.findManyByProductId(
        establishmentId,
        link.accompanimentProductId,
      ),
      this.stockBalancesRepository.findManyByProductId(
        establishmentId,
        link.accompanimentProductId,
      ),
      this.findAccompanimentPrice(establishmentId, link),
    ])
    return { product, type, brands, balances, accompanimentPrice }
  }

  /** The link's own price, or the price of the global a row references (tenant-checked). */
  private async findAccompanimentPrice(
    establishmentId: string,
    link: {
      readonly accompanimentPrice?: number
      readonly globalAccompanimentId?: string
    },
  ): Promise<number | undefined> {
    if (!link.globalAccompanimentId) return link.accompanimentPrice
    const global = await this.globalAccompanimentsRepository.findById(
      establishmentId,
      link.globalAccompanimentId,
    )
    return global?.establishmentId === establishmentId
      ? global.accompanimentPrice
      : undefined
  }

  private resolveAccompanimentSource(
    product: Product | undefined,
    brands: Awaited<ReturnType<BrandsRepository['findManyByProductId']>>,
  ): { readonly brandId?: string; readonly isActive: boolean } | undefined {
    if (
      product?.status !== ProductStatus.Active ||
      !product.categories.includes(ProductCategory.Accompaniment)
    )
      return undefined
    if (product.stockControl === ProductStockControl.Single) return { isActive: true }
    const primaryBrand = brands.find((brand) => brand.isPrimary)
    return primaryBrand && { brandId: primaryBrand.id, isActive: true }
  }

  private getProductKind(product: Product): SaleItemKind | undefined {
    if (product.categories.includes(ProductCategory.Portion)) return 'portion'
    if (product.categories.includes(ProductCategory.Resale)) return 'resale'
    return undefined
  }

  private getTotalStockQuantity(stockBalances: readonly StockBalance[]): number {
    return stockBalances.reduce((total, balance) => total + balance.quantity, 0)
  }

  private getStockQuantity(
    stockBalances: readonly StockBalance[],
    brandId?: string,
  ): number {
    if (brandId) {
      return stockBalances
        .filter((balance) => balance.brandId === brandId)
        .reduce((total, balance) => total + balance.quantity, 0)
    }
    return this.getTotalStockQuantity(stockBalances)
  }

  private loadProductPages(
    query: Parameters<ProductsRepository['findMany']>[0],
    firstPage: ProductCatalogPage,
  ): Promise<readonly ProductCatalogPage[]> {
    return Promise.all([
      firstPage,
      ...Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
        this.productsRepository.findMany({ ...query, page: index + 2 }),
      ),
    ])
  }

  private async runSafely<Result>(operation: () => Promise<Result>): Promise<Result> {
    try {
      return await operation()
    } catch (error) {
      if (error instanceof ServiceUnavailableError) throw error
      throw new ServiceUnavailableError('O catálogo de produtos está indisponível.')
    }
  }
}

@Injectable()
export class MrpSalesCatalogProvider implements SalesCatalogProvider {
  constructor(private readonly database: MrpDatabase) {}

  findProductIdsByName(
    establishmentId: string,
    search: string,
  ): Promise<readonly string[]> {
    return this.withReader((reader) =>
      reader.findProductIdsByName(establishmentId, search),
    )
  }

  findByProductIds(
    establishmentId: string,
    productIds: readonly string[],
  ): Promise<readonly SalesCatalogProduct[]> {
    return this.withReader((reader) =>
      reader.findByProductIds(establishmentId, productIds),
    )
  }

  findByProductId(
    establishmentId: string,
    productId: string,
  ): Promise<SalesCatalogProduct | undefined> {
    return this.withReader((reader) => reader.findByProductId(establishmentId, productId))
  }

  // Unbounded and not filtered by eligibility;
  // see `MrpSalesCatalogReader.findAllMatching`.
  findAllMatching(input: {
    readonly establishmentId: string
    readonly search?: string
    readonly kind?: SaleItemKind
  }): Promise<readonly SalesCatalogProduct[]> {
    return this.withReader((reader) => reader.findAllMatching(input))
  }

  private withReader<Result>(
    operation: (reader: MrpSalesCatalogReader) => Promise<Result>,
  ): Promise<Result> {
    return this.database.run((repositories) => operation(this.createReader(repositories)))
  }

  private createReader(repositories: MrpDatabaseRepositories): MrpSalesCatalogReader {
    return new MrpSalesCatalogReader(
      repositories.productsRepository,
      repositories.productSizesRepository,
      repositories.productAccompanimentsRepository,
      repositories.globalAccompanimentsRepository,
      repositories.accompanimentTypesRepository,
      repositories.salePackagingsRepository,
      repositories.brandsRepository,
      repositories.stockBalancesRepository,
    )
  }
}
