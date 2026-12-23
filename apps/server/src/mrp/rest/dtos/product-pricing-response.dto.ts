import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

import { ProductBrandResponseDto, ProductResponseDto } from './product-stock-response.dto'

export class ProductSizeResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) establishmentId!: string
  @ApiProperty({ format: 'uuid' }) productId!: string
  @ApiProperty() name!: string
  @ApiProperty() quantity!: number
  @ApiProperty() price!: number
  @ApiProperty() isActive!: boolean
  @ApiProperty({ format: 'date-time' }) createdAt!: Date
  @ApiProperty({ format: 'date-time' }) updatedAt!: Date
}

export class ProductSizePricingResponseDto {
  @ApiProperty({ type: () => ProductSizeResponseDto }) size!: ProductSizeResponseDto
  @ApiPropertyOptional() operatingCost?: number
  @ApiPropertyOptional() profit?: number
  @ApiPropertyOptional() marginPercentage?: number
}

export class SalePackagingResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'uuid' }) establishmentId!: string
  @ApiProperty({ format: 'uuid' }) productId!: string
  @ApiPropertyOptional({ format: 'uuid' }) brandId?: string
  @ApiProperty() name!: string
  @ApiProperty({ description: 'Quantity in the product stock unit.' }) quantity!: number
  @ApiProperty() price!: number
  @ApiProperty() isActive!: boolean
  @ApiProperty({ description: 'Order of the packaging inside its list.' })
  position!: number
  @ApiProperty({ format: 'date-time' }) createdAt!: Date
  @ApiProperty({ format: 'date-time' }) updatedAt!: Date
}

export class SalePackagingPricingResponseDto {
  @ApiPropertyOptional({ type: () => ProductBrandResponseDto })
  brand?: ProductBrandResponseDto

  @ApiProperty() isPrimaryBrand!: boolean

  @ApiProperty({ type: () => SalePackagingResponseDto, isArray: true })
  salePackagings!: SalePackagingResponseDto[]
}

export class ProductPricingResponseDto {
  @ApiProperty({ type: () => ProductResponseDto }) product!: ProductResponseDto
  @ApiProperty({ enum: ['portion', 'resale-single', 'resale-by-brand', 'accompaniment'] })
  mode!: 'portion' | 'resale-single' | 'resale-by-brand' | 'accompaniment'
  @ApiProperty({ type: () => ProductSizePricingResponseDto, isArray: true })
  sizes!: ProductSizePricingResponseDto[]
  @ApiProperty({
    type: () => SalePackagingPricingResponseDto,
    isArray: true,
    description: 'One list for a Single-stock Resale, one per brand for By-brand.',
  })
  salePackagingLists!: SalePackagingPricingResponseDto[]
  @ApiProperty({
    type: Number,
    nullable: true,
    example: null,
    description:
      'Saved product-wide Accompaniment sale price. Null means no price has been saved; zero means free.',
  })
  accompanimentPrice!: number | null
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 12.5,
    description:
      'Price of the first active sale packaging with quantity 1, suggested for first setup. This value is not saved by this read.',
  })
  suggestedAccompanimentPrice!: number | null
}
