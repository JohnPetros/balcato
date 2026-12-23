import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class ProductUnitChangeSalePackagingResponseDto {
  @ApiProperty({ format: 'uuid' }) salePackagingId!: string
  @ApiProperty() name!: string
  @ApiPropertyOptional() brandName?: string
  @ApiProperty() quantity!: number
}
