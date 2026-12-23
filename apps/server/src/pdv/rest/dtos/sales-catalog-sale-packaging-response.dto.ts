import { ApiProperty } from '@nestjs/swagger'
import type { SalesCatalogSalePackaging } from '@balcato/core/pdv/domain/structures'

export class SalesCatalogSalePackagingResponseDto {
  @ApiProperty({ format: 'uuid' })
  salePackagingId!: string

  @ApiProperty()
  name!: string

  @ApiProperty({
    minimum: 0,
    exclusiveMinimum: true,
    description: 'Stock units consumed per unit sold.',
  })
  quantity!: number

  @ApiProperty({ minimum: 0 })
  basePrice!: number

  @ApiProperty()
  isActive!: boolean

  @ApiProperty({ description: 'Active and covered by the balance.' })
  isAvailable!: boolean

  static from(
    salePackaging: SalesCatalogSalePackaging,
  ): SalesCatalogSalePackagingResponseDto {
    return Object.assign(new SalesCatalogSalePackagingResponseDto(), {
      salePackagingId: salePackaging.salePackagingId,
      name: salePackaging.name,
      quantity: salePackaging.quantity,
      basePrice: salePackaging.basePrice,
      isActive: salePackaging.isActive,
      isAvailable: salePackaging.isAvailable,
    })
  }
}
