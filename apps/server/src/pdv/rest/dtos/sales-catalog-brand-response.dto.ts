import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import type { SalesCatalogBrand } from '@balcato/core/pdv/domain/structures'

import { SalesCatalogSalePackagingResponseDto } from '@/pdv/rest/dtos/sales-catalog-sale-packaging-response.dto'

export class SalesCatalogBrandResponseDto {
  @ApiProperty({ format: 'uuid' })
  brandId!: string

  @ApiProperty()
  name!: string

  @ApiProperty()
  isActive!: boolean

  @ApiProperty()
  isAvailable!: boolean

  @ApiPropertyOptional({ description: 'Brand balance in the product stock unit.' })
  availableQuantity?: number

  @ApiProperty({ type: () => SalesCatalogSalePackagingResponseDto, isArray: true })
  salePackagings!: SalesCatalogSalePackagingResponseDto[]

  static from(brand: SalesCatalogBrand): SalesCatalogBrandResponseDto {
    return Object.assign(new SalesCatalogBrandResponseDto(), {
      brandId: brand.brandId,
      name: brand.name,
      isActive: brand.isActive,
      isAvailable: brand.isAvailable,
      ...(brand.availableQuantity !== undefined
        ? { availableQuantity: brand.availableQuantity }
        : {}),
      salePackagings: brand.salePackagings.map(SalesCatalogSalePackagingResponseDto.from),
    })
  }
}
