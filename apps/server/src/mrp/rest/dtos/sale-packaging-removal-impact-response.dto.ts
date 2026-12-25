import { ApiProperty } from '@nestjs/swagger'
import type { SalePackagingRemovalImpact } from '@balcato/core/mrp/domain/structures'
import { SalePackagingRequiringComboResponseDto } from './sale-packaging-requiring-combo-response.dto'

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
