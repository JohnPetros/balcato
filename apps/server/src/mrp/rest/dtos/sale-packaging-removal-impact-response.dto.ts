import { ApiProperty } from '@nestjs/swagger'
import type { SalePackagingRemovalImpact } from '@balcato/core/mrp/domain/structures'

class SalePackagingRequiringComboResponseDto {
  @ApiProperty({ format: 'uuid' }) discountId!: string
  @ApiProperty() name!: string
  @ApiProperty({ enum: ['active', 'inactive'] }) status!: 'active' | 'inactive'
}

export class SalePackagingRemovalImpactResponseDto {
  @ApiProperty() salePackagingName!: string
  @ApiProperty({
    type: () => SalePackagingRequiringComboResponseDto,
    isArray: true,
    description: 'Combos with a Resale component that requires this packaging.',
  })
  combos!: SalePackagingRemovalImpact['combos']

  static from(impact: SalePackagingRemovalImpact): SalePackagingRemovalImpactResponseDto {
    return Object.assign(new SalePackagingRemovalImpactResponseDto(), {
      salePackagingName: impact.salePackagingName,
      combos: impact.combos.map((combo) => ({ ...combo })),
    })
  }
}
