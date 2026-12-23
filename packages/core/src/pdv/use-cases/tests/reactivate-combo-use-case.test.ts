import { beforeEach, describe, expect, it } from 'vitest'
import { mock, type MockProxy } from 'vitest-mock-extended'
import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import type { Combo } from '#pdv/domain/entities/combo.ts'
import { ComboFaker } from '#pdv/domain/entities/fakers/combo-faker.ts'
import { DiscountUpdatedEvent } from '#pdv/domain/events/discount-updated-event.ts'
import type { DiscountComponent } from '#pdv/domain/structures/discount-component.ts'
import { DiscountStatus } from '#pdv/domain/structures/discount-status.ts'
import { SalesCatalogProductFaker } from '#pdv/domain/structures/fakers/index.ts'
import type { DiscountsRepository } from '#pdv/interfaces/discounts-repository.ts'
import type { PdvDatabase } from '#pdv/interfaces/pdv-database.ts'
import type { SalesCatalogProvider } from '#pdv/interfaces/sales-catalog-provider.ts'
import { BadRequestError } from '#shared/domain/errors/index.ts'
import type { EventsRepository } from '#shared/interfaces/events-repository.ts'
import { ReactivateComboUseCase } from '#pdv/use-cases/reactivate-combo-use-case.ts'

const actor = { establishmentId: 'e1', profile: UserProfile.Operator }
const manager = { establishmentId: 'e1', profile: UserProfile.Manager }
const expectedUpdatedAt = new Date('2026-01-01T00:00:00.000Z')

const water = SalesCatalogProductFaker.fake({
  productId: 'p1',
  salePackagings: [
    {
      salePackagingId: 'pack',
      name: 'Pack com 6',
      quantity: 6,
      basePrice: 21,
      isActive: true,
      isAvailable: true,
    },
  ],
})

const iceCream = SalesCatalogProductFaker.fake({
  productId: 'p2',
  kind: 'portion',
  salePackagings: [],
  sizes: [
    {
      sizeId: 'size-1',
      name: '300 g',
      quantity: 300,
      basePrice: 20,
      isActive: true,
      isAvailable: true,
      accompaniments: [],
    },
  ],
})

const resaleComponent: DiscountComponent = {
  kind: 'resale',
  productId: 'p1',
  quantity: 1,
  salePackagingId: 'pack',
}

const portionComponent: DiscountComponent = {
  kind: 'portion',
  productId: 'p2',
  quantity: 1,
  sizeId: 'size-1',
  accompanimentIds: [],
}

function comboWith(
  component: DiscountComponent,
  status: Combo['status'] = DiscountStatus.Inactive,
): Combo {
  return ComboFaker.fake({
    id: 'combo-1',
    establishmentId: 'e1',
    status,
    fixedPrice: 30,
    updatedAt: expectedUpdatedAt,
    components: [component, portionComponent],
  })
}

describe('ReactivateComboUseCase', () => {
  let database: MockProxy<PdvDatabase>
  let catalog: MockProxy<SalesCatalogProvider>
  let discounts: MockProxy<DiscountsRepository>
  let events: MockProxy<EventsRepository>
  beforeEach(() => {
    database = mock<PdvDatabase>()
    catalog = mock<SalesCatalogProvider>()
    discounts = mock<DiscountsRepository>()
    events = mock<EventsRepository>()
    database.run.mockImplementation(async (operation) =>
      operation({
        discountsRepository: discounts,
        eventsRepository: events,
      } as never),
    )
    catalog.findByProductIds.mockResolvedValue([water, iceCream])
    discounts.setStatus.mockResolvedValue(
      comboWith(resaleComponent, DiscountStatus.Active),
    )
  })
  it('rejects non-manager actors before infrastructure access', async () => {
    const useCase = new ReactivateComboUseCase(database, catalog)
    await expect(
      useCase.execute({ actor, comboId: 'combo-1', expectedUpdatedAt }),
    ).rejects.toBeInstanceOf(Error)
    expect(database.run).not.toHaveBeenCalled()
  })

  it('asks to edit a Combo whose Resale component has no packaging', async () => {
    discounts.findById.mockResolvedValue(
      comboWith({ ...resaleComponent, salePackagingId: undefined }),
    )
    const useCase = new ReactivateComboUseCase(database, catalog)

    await expect(
      useCase.execute({ actor: manager, comboId: 'combo-1', expectedUpdatedAt }),
    ).rejects.toThrow(
      new BadRequestError(
        'Edite o combo e escolha a embalagem de venda de cada produto de revenda antes de reativá-lo.',
      ),
    )

    expect(discounts.setStatus).not.toHaveBeenCalled()
  })

  it('reactivates a Combo once its components have packagings', async () => {
    discounts.findById.mockResolvedValue(comboWith(resaleComponent))
    const useCase = new ReactivateComboUseCase(database, catalog)

    const result = await useCase.execute({
      actor: manager,
      comboId: 'combo-1',
      expectedUpdatedAt,
    })

    expect(discounts.setStatus).toHaveBeenCalledWith(
      'e1',
      'combo-1',
      DiscountStatus.Active,
      expectedUpdatedAt,
    )
    expect(events.add).toHaveBeenCalledWith(expect.any(DiscountUpdatedEvent))
    expect(result.combo.status).toBe(DiscountStatus.Active)
    expect(result.components[0]).toMatchObject({
      configurationName: 'Pack com 6',
      validity: 'valid',
    })
  })

  it('rejects a Combo whose packaging is no longer offered', async () => {
    discounts.findById.mockResolvedValue(
      comboWith({ ...resaleComponent, salePackagingId: 'removed' }),
    )
    const useCase = new ReactivateComboUseCase(database, catalog)

    await expect(
      useCase.execute({ actor: manager, comboId: 'combo-1', expectedUpdatedAt }),
    ).rejects.toThrow(
      new BadRequestError(
        'Todos os componentes devem estar disponíveis para reativar o combo.',
      ),
    )

    expect(discounts.setStatus).not.toHaveBeenCalled()
  })

  it('returns an already active Combo without checking it again', async () => {
    discounts.findById.mockResolvedValue(
      comboWith(
        { ...resaleComponent, salePackagingId: undefined },
        DiscountStatus.Active,
      ),
    )
    const useCase = new ReactivateComboUseCase(database, catalog)

    await expect(
      useCase.execute({ actor: manager, comboId: 'combo-1', expectedUpdatedAt }),
    ).resolves.toMatchObject({ combo: { id: 'combo-1' } })

    expect(discounts.setStatus).not.toHaveBeenCalled()
  })
})
