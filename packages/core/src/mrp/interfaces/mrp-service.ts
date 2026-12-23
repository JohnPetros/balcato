import type { AccompanimentType } from '#mrp/domain/entities/accompaniment-type.ts'
import type { Product } from '#mrp/domain/entities/product.ts'
import type { Production } from '#mrp/domain/entities/production.ts'
import type {
  AdjustProductStockInput,
  ProductCatalogPage,
  ProductBrandStock,
  ProductListParams,
  ProductStockDetails,
  ProductRecipeDetails,
  AddRecipeIngredientInput,
  ProductionPreview,
  ProductionRequest,
  RegisterProductInput,
  RegisterProductBrandInput,
  StockBalance,
  StockTransactionListParams,
  StockTransactionPage,
  SaveRecipeYieldInput,
  UpdateRecipeIngredientInput,
  UpdateProductBrandInput,
  AccompanimentTypePage,
  AccompanimentTypeListParams,
  LinkProductAccompanimentInput,
  ProductAccompanimentsDetails,
  ProductAccompanimentDetails,
  ProductAccompanimentCandidate,
  AccompanimentRemovalScope,
  SaveAccompanimentTypeInput,
  UpdateProductAccompanimentInput,
  ProductPricingDetails,
  ProductSettingsDetails,
  UpdateProductSettingsInput,
  ProductCategory,
  ProductCategoryRemovalImpact,
  ChangeProductCategoriesInput,
  PreviewProductUnitChangeInput,
  ProductUnitChangePreview,
  ChangeProductUnitInput,
  ProductRemovalImpact,
  RegisterProductSizeInput,
  SalePackagingInput,
  SalePackagingRemovalImpact,
  UpdateSalePackagingInput,
  UpdateProductSizeInput,
  AccompanimentPortionCandidate,
  AccompanimentPortionDetails,
  AccompanimentPortionListParams,
  AccompanimentPortionsPage,
  GlobalAccompanimentDetails,
  LinkAccompanimentPortionsInput,
  UpdateGlobalAccompanimentInput,
} from '#mrp/domain/structures/index.ts'
import type { RestResponse } from '#shared/responses/rest-response.ts'

export interface MrpService {
  listProducts(
    input: Omit<ProductListParams, 'establishmentId'>,
  ): Promise<RestResponse<ProductCatalogPage>>
  registerProduct(input: RegisterProductInput): Promise<RestResponse<Product>>
  getProductSettings(productId: string): Promise<RestResponse<ProductSettingsDetails>>
  updateProductSettings(
    productId: string,
    input: UpdateProductSettingsInput,
  ): Promise<RestResponse<ProductSettingsDetails>>
  getProductCategoryRemovalImpact(
    productId: string,
    category: ProductCategory,
  ): Promise<RestResponse<ProductCategoryRemovalImpact>>
  changeProductCategories(
    productId: string,
    input: ChangeProductCategoriesInput,
  ): Promise<RestResponse<ProductSettingsDetails>>
  previewProductUnitChange(
    productId: string,
    input: PreviewProductUnitChangeInput,
  ): Promise<RestResponse<ProductUnitChangePreview>>
  changeProductUnit(
    productId: string,
    input: ChangeProductUnitInput,
  ): Promise<RestResponse<ProductSettingsDetails>>
  getProductRemovalImpact(productId: string): Promise<RestResponse<ProductRemovalImpact>>
  removeProduct(productId: string): Promise<RestResponse<void>>
  getProductPricing(productId: string): Promise<RestResponse<ProductPricingDetails>>
  registerProductSize(
    productId: string,
    input: RegisterProductSizeInput,
  ): Promise<RestResponse<ProductPricingDetails>>
  updateProductSize(
    productId: string,
    sizeId: string,
    input: UpdateProductSizeInput,
  ): Promise<RestResponse<ProductPricingDetails>>
  removeProductSize(productId: string, sizeId: string): Promise<RestResponse<void>>
  registerSalePackaging(
    productId: string,
    input: SalePackagingInput,
    brandId?: string,
  ): Promise<RestResponse<ProductPricingDetails>>
  updateSalePackaging(
    productId: string,
    salePackagingId: string,
    input: UpdateSalePackagingInput,
  ): Promise<RestResponse<ProductPricingDetails>>
  removeSalePackaging(
    productId: string,
    salePackagingId: string,
  ): Promise<RestResponse<ProductPricingDetails>>
  getSalePackagingRemovalImpact(
    productId: string,
    salePackagingId: string,
  ): Promise<RestResponse<SalePackagingRemovalImpact>>
  getProductStock(productId: string): Promise<RestResponse<ProductStockDetails>>
  getProductRecipe(productId: string): Promise<RestResponse<ProductRecipeDetails>>
  saveRecipeYield(
    productId: string,
    input: SaveRecipeYieldInput,
  ): Promise<RestResponse<ProductRecipeDetails>>
  addRecipeIngredient(
    productId: string,
    input: AddRecipeIngredientInput,
  ): Promise<RestResponse<ProductRecipeDetails>>
  updateRecipeIngredient(
    productId: string,
    lineId: string,
    input: UpdateRecipeIngredientInput,
  ): Promise<RestResponse<ProductRecipeDetails>>
  removeRecipeIngredient(productId: string, lineId: string): Promise<RestResponse<void>>
  previewProduction(
    productId: string,
    input: ProductionRequest,
  ): Promise<RestResponse<ProductionPreview>>
  registerProduction(
    productId: string,
    input: ProductionRequest,
  ): Promise<RestResponse<Production>>
  registerProductBrand(
    productId: string,
    input: RegisterProductBrandInput,
  ): Promise<RestResponse<ProductBrandStock>>
  updateProductBrand(
    productId: string,
    brandId: string,
    input: UpdateProductBrandInput,
  ): Promise<RestResponse<ProductBrandStock>>
  setPrimaryProductBrand(
    productId: string,
    brandId: string,
  ): Promise<RestResponse<ProductBrandStock>>
  removeProductBrand(productId: string, brandId: string): Promise<RestResponse<void>>
  adjustProductStock(
    productId: string,
    input: AdjustProductStockInput,
  ): Promise<RestResponse<StockBalance>>
  listStockTransactions(
    productId: string,
    input: StockTransactionListParams,
  ): Promise<RestResponse<StockTransactionPage>>
  getProductAccompaniments(
    productId: string,
  ): Promise<RestResponse<ProductAccompanimentsDetails>>
  linkProductAccompaniment(
    productId: string,
    input: LinkProductAccompanimentInput,
  ): Promise<RestResponse<ProductAccompanimentDetails>>
  updateProductAccompaniment(
    productId: string,
    linkId: string,
    input: UpdateProductAccompanimentInput,
  ): Promise<RestResponse<ProductAccompanimentDetails>>
  listProductAccompanimentCandidates(
    productId: string,
  ): Promise<RestResponse<ProductAccompanimentCandidate[]>>
  removeProductAccompaniment(
    productId: string,
    linkId: string,
    scope?: AccompanimentRemovalScope,
  ): Promise<RestResponse<void>>
  listAccompanimentPortions(
    productId: string,
    input: Omit<
      AccompanimentPortionListParams,
      'establishmentId' | 'accompanimentProductId'
    >,
  ): Promise<RestResponse<AccompanimentPortionsPage>>
  listAccompanimentPortionCandidates(
    productId: string,
  ): Promise<RestResponse<AccompanimentPortionCandidate[]>>
  linkAccompanimentPortions(
    productId: string,
    input: LinkAccompanimentPortionsInput,
  ): Promise<RestResponse<AccompanimentPortionDetails[]>>
  getGlobalAccompaniment(
    productId: string,
  ): Promise<RestResponse<GlobalAccompanimentDetails>>
  updateGlobalAccompaniment(
    productId: string,
    input: UpdateGlobalAccompanimentInput,
  ): Promise<RestResponse<GlobalAccompanimentDetails>>
  removeGlobalAccompaniment(
    productId: string,
    options?: { keepPortionLinks?: boolean },
  ): Promise<RestResponse<void>>
  listAccompanimentTypes(
    input: Omit<AccompanimentTypeListParams, 'establishmentId'>,
  ): Promise<RestResponse<AccompanimentTypePage>>
  createAccompanimentType(
    input: SaveAccompanimentTypeInput,
  ): Promise<RestResponse<AccompanimentType>>
  renameAccompanimentType(
    typeId: string,
    input: SaveAccompanimentTypeInput,
  ): Promise<RestResponse<AccompanimentType>>
  removeAccompanimentType(typeId: string): Promise<RestResponse<void>>
}
