import { ApiProperty } from '@nestjs/swagger'

export class SalePackagingRequiringComboResponseDto {
  @ApiProperty({ format: 'uuid' }) discountId!: string
  @ApiProperty() name!: string
  @ApiProperty({ enum: ['active', 'inactive'] }) status!: 'active' | 'inactive'
}
