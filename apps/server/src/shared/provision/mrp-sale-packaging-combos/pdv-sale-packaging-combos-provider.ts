import type { SalePackagingRemovalImpact } from '@balcato/core/mrp/domain/structures'
import type { SalePackagingCombosProvider } from '@balcato/core/mrp/interfaces'
import type { Combo } from '@balcato/core/pdv/domain/entities'
import type { DiscountsRepository } from '@balcato/core/pdv/interfaces'
import { Inject, Injectable } from '@nestjs/common'

import { PDV_REPOSITORIES } from '@/pdv/constants'

@Injectable()
export class PdvSalePackagingCombosProvider implements SalePackagingCombosProvider {
  constructor(
    @Inject(PDV_REPOSITORIES.discounts)
    private readonly discountsRepository: DiscountsRepository,
  ) {}

  async findCombosRequiring(input: {
    establishmentId: string
    productId: string
    salePackagingId: string
  }): Promise<SalePackagingRemovalImpact['combos']> {
    const combos = await this.discountsRepository.findManyByProductId(
      input.establishmentId,
      input.productId,
    )

    return combos
      .filter((combo) => this.requires(combo, input.salePackagingId))
      .map((combo) => ({ discountId: combo.id, name: combo.name, status: combo.status }))
  }

  private requires(combo: Combo, salePackagingId: string): boolean {
    return combo.components.some(
      (component) =>
        component.kind === 'resale' && component.salePackagingId === salePackagingId,
    )
  }
}
