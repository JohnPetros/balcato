import { beforeEach, describe, expect, it } from 'vitest'
import { mock, type MockProxy } from 'vitest-mock-extended'
import { UserProfile } from '#identity/domain/structures/user-profile.ts'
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
import { ReviseComboUseCase } from '#pdv/use-cases/revise-combo-use-case.ts'

const actor = { establishmentId: 'e1', profile: UserProfile.Operator }
const manager = { establishmentId: 'e1', profile: UserProfile.Manager }
const expectedUpdatedAt = new Date('2026-01-01T00:00:00.000Z')
const MISSING_PACKAGING =
  'Escolha uma embalagem de venda ativa para cada produto de revenda do combo.'

const products = ['p1', 'p2'].map((productId) =>
  SalesCatalogProductFaker.fake({
    productId,
    salePackagings: [
      {
        salePackagingId: `${productId}-pack`,
        name: 'Pack com 6',
        quantity: 6,
        basePrice: 21,
        isActive: true,
        isAvailable: true,
      },
    ],
  }),
)

const components: readonly DiscountComponent[] = [
  { kind: 'resale', productId: 'p1', quantity: 1, salePackagingId: 'p1-pack' },
  { kind: 'resale', productId: 'p2', quantity: 1, salePackagingId: 'p2-pack' },
]

describe('ReviseComboUseCase', () => {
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
    catalog.findByProductIds.mockResolvedValue(products)
  })
  it('rejects non-manager actors before infrastructure access', async () => {
    const useCase = new ReviseComboUseCase(database, catalog)
    await expect(
      useCase.execute({
        actor,
        comboId: 'combo-1',
        input: {
          name: 'Combo',
          fixedPrice: 1,
          components: [
            { kind: 'resale', productId: 'p1', quantity: 1 },
            { kind: 'resale', productId: 'p2', quantity: 1 },
          ],
          expectedUpdatedAt,
        },
      }),
    ).rejects.toBeInstanceOf(Error)
    expect(database.run).not.toHaveBeenCalled()
  })

  it.each(Object.values(DiscountStatus))(
    'saves the chosen packagings of an %s Combo',
    async (status) => {
      const current = ComboFaker.fake({
        id: 'combo-1',
        establishmentId: 'e1',
        status,
        updatedAt: expectedUpdatedAt,
      })
      discounts.findById.mockResolvedValue(current)
      discounts.replace.mockResolvedValue({ ...current, components })
      const useCase = new ReviseComboUseCase(database, catalog)
      const input = { name: 'Combo', fixedPrice: 30, components, expectedUpdatedAt }

      const result = await useCase.execute({
        actor: manager,
        comboId: 'combo-1',
        input,
      })

      expect(discounts.replace).toHaveBeenCalledWith('e1', 'combo-1', input)
      expect(events.add).toHaveBeenCalledWith(expect.any(DiscountUpdatedEvent))
      expect(result.components.map((item) => item.configurationName)).toEqual([
        'Pack com 6',
        'Pack com 6',
      ])
    },
  )

  it.each(Object.values(DiscountStatus))(
    'rejects a Resale component without a valid packaging on an %s Combo',
    async (status) => {
      discounts.findById.mockResolvedValue(
        ComboFaker.fake({
          id: 'combo-1',
          establishmentId: 'e1',
          status,
          updatedAt: expectedUpdatedAt,
        }),
      )
      const useCase = new ReviseComboUseCase(database, catalog)

      await expect(
        useCase.execute({
          actor: manager,
          comboId: 'combo-1',
          input: {
            name: 'Combo',
            fixedPrice: 30,
            components: [components[0], { kind: 'resale', productId: 'p2', quantity: 1 }],
            expectedUpdatedAt,
          },
        }),
      ).rejects.toThrow(new BadRequestError(MISSING_PACKAGING))

      expect(discounts.replace).not.toHaveBeenCalled()
    },
  )
})
