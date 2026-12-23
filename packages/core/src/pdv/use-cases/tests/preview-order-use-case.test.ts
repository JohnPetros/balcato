import { beforeEach, describe, expect, it } from 'vitest'
import { mock, type MockProxy } from 'vitest-mock-extended'

import { ComboFaker } from '#pdv/domain/entities/fakers/combo-faker.ts'

import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import { ProductStockControl } from '#mrp/domain/structures/product-stock-control.ts'
import type { OrderPreviewInput } from '#pdv/domain/structures/order-preview.ts'
import type { DiscountsRepository } from '#pdv/interfaces/discounts-repository.ts'
import type { OrderPreviewTokenService } from '#pdv/interfaces/order-preview-token-service.ts'
import type { SalesCatalogProvider } from '#pdv/interfaces/sales-catalog-provider.ts'
import type { SalesChannelsRepository } from '#pdv/interfaces/sales-channels-repository.ts'
import { SalesChannelStatus } from '#pdv/domain/structures/sales-channel-status.ts'
import { BadRequestError } from '#shared/domain/errors/index.ts'
import { PreviewOrderUseCase } from '#pdv/use-cases/preview-order-use-case.ts'

const unit = {
  salePackagingId: 'unit',
  name: 'Unidade',
  quantity: 1,
  basePrice: 10,
  isActive: true,
  isAvailable: true,
}

const request: OrderPreviewInput = {
  channelId: 'channel-1',
  lines: [
    { productId: 'product-1', kind: 'resale', quantity: 2, salePackagingId: 'unit' },
  ],
}

const product = {
  productId: 'product-1',
  name: 'Produto',
  kind: 'resale' as const,
  stockControl: ProductStockControl.Single,
  isActive: true,
  isAvailable: true,
  availableQuantity: 10,
  sizes: [],
  salePackagings: [unit],
  resaleBrands: [],
}

const channel = {
  id: 'channel-1',
  establishmentId: 'establishment-1',
  name: 'Delivery',
  percentage: 10,
  status: SalesChannelStatus.Active,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
}

describe('Preview Order Use Case', () => {
  let catalog: MockProxy<SalesCatalogProvider>
  let salesChannels: MockProxy<SalesChannelsRepository>
  let discounts: MockProxy<DiscountsRepository>
  let tokenService: MockProxy<OrderPreviewTokenService>
  let useCase: PreviewOrderUseCase

  beforeEach(() => {
    catalog = mock<SalesCatalogProvider>()
    salesChannels = mock<SalesChannelsRepository>()
    discounts = mock<DiscountsRepository>()
    tokenService = mock<OrderPreviewTokenService>()
    catalog.findByProductIds.mockResolvedValue([product])
    salesChannels.findById.mockResolvedValue(channel)
    discounts.findActive.mockResolvedValue([])
    tokenService.issue.mockReturnValue('opaque-preview-token')
    useCase = new PreviewOrderUseCase(catalog, salesChannels, discounts, tokenService)
  })

  it('rebuilds current facts and issues an opaque token without an idempotency key', async () => {
    const result = await useCase.execute({
      ...request,
      actor: { establishmentId: 'establishment-1', profile: UserProfile.Operator },
    })

    expect(result).toMatchObject({
      previewToken: 'opaque-preview-token',
      cart: { total: 22 },
      channel: { channelId: 'channel-1', percentage: 10 },
    })
    expect(tokenService.issue).toHaveBeenCalledWith(
      request,
      'establishment-1',
      expect.objectContaining({ cart: expect.any(Object) }),
    )
    expect(tokenService.issue.mock.calls[0][0]).not.toHaveProperty('idempotencyKey')
  })

  it('rejects invalid cart input before loading facts or issuing a token', async () => {
    const portionWithoutSize = {
      lines: [{ productId: 'portion-1', kind: 'portion', quantity: 1 }],
    } as unknown as OrderPreviewInput
    const invalidInputs: OrderPreviewInput[] = [
      { lines: [] },
      {
        lines: Array.from({ length: 51 }, (_, index) => ({
          productId: `product-${index}`,
          kind: 'resale' as const,
          quantity: 1,
          salePackagingId: 'unit',
        })),
      },
      {
        lines: [
          { productId: 'resale-1', kind: 'resale', quantity: 0, salePackagingId: 'unit' },
        ],
      },
      {
        lines: [
          {
            productId: 'resale-1',
            kind: 'resale',
            quantity: 1000,
            salePackagingId: 'unit',
          },
        ],
      },
      {
        lines: [
          {
            productId: 'resale-1',
            kind: 'resale',
            quantity: 1.5,
            salePackagingId: 'unit',
          },
        ],
      },
      portionWithoutSize,
      {
        lines: [
          {
            productId: 'portion-1',
            kind: 'portion',
            quantity: 1,
            sizeId: 'size-1',
            accompanimentIds: ['syrup-1', 'syrup-1'],
          },
        ],
      },
      {
        lines: [
          {
            productId: 'resale-1',
            kind: 'resale',
            quantity: 1,
            salePackagingId: 'unit',
            accompanimentIds: ['syrup-1'],
          },
        ],
      },
    ]

    for (const input of invalidInputs) {
      await expect(
        useCase.execute({
          ...input,
          actor: { establishmentId: 'establishment-1', profile: UserProfile.Operator },
        }),
      ).rejects.toBeInstanceOf(BadRequestError)
    }

    expect(catalog.findByProductIds).not.toHaveBeenCalled()
    expect(salesChannels.findById).not.toHaveBeenCalled()
    expect(discounts.findActive).not.toHaveBeenCalled()
    expect(tokenService.issue).not.toHaveBeenCalled()
  })

  it('prices separate portions of the same product with different accompaniments', async () => {
    catalog.findByProductIds.mockResolvedValue([
      {
        ...product,
        kind: 'portion',
        sizes: [
          {
            sizeId: 'size-1',
            name: '300 g',
            quantity: 300,
            basePrice: 21,
            isActive: true,
            isAvailable: true,
            accompaniments: [
              {
                accompanimentId: 'granola',
                productId: 'granola-product',
                name: 'Granola',
                type: 'Extra',
                quantityPerPortion: 0.03,
                basePrice: 2,
                isActive: true,
                isAvailable: true,
                availableQuantity: 100,
              },
            ],
          },
        ],
      },
    ])
    const result = await useCase.execute({
      lines: [
        {
          productId: product.productId,
          kind: 'portion',
          sizeId: 'size-1',
          quantity: 1,
          accompanimentIds: [],
        },
        {
          productId: product.productId,
          kind: 'portion',
          sizeId: 'size-1',
          quantity: 1,
          accompanimentIds: ['granola'],
        },
      ],
      actor: { establishmentId: 'establishment-1', profile: UserProfile.Operator },
    })
    expect(result.cart.lines.map((line) => line.finalUnitPrice)).toEqual([21, 23])
    expect(result.cart.total).toBe(44)
    expect(result.previewToken).toBe('opaque-preview-token')
    expect(tokenService.issue.mock.calls[0][2]).toMatchObject({
      selectedAccompanimentPrices: [
        {
          productId: product.productId,
          sizeId: 'size-1',
          accompanimentId: 'granola',
          name: 'Granola',
          basePrice: 2,
        },
      ],
    })
    expect(result).not.toHaveProperty('selectedAccompanimentPrices')
  })

  it('signs each selected accompaniment price once in stable order', async () => {
    const portionA = {
      ...product,
      productId: 'portion-a',
      kind: 'portion' as const,
      sizes: [
        {
          sizeId: 'size-a',
          name: 'Pequeno',
          quantity: 300,
          basePrice: 10,
          isActive: true,
          isAvailable: true,
          accompaniments: [
            {
              accompanimentId: 'syrup-b',
              productId: 'syrup-b-product',
              name: 'Calda B',
              type: 'Extra',
              quantityPerPortion: 1,
              basePrice: 2,
              isActive: true,
              isAvailable: true,
              availableQuantity: 10,
            },
            {
              accompanimentId: 'syrup-a',
              productId: 'syrup-a-product',
              name: 'Calda A',
              type: 'Extra',
              quantityPerPortion: 1,
              basePrice: 1,
              isActive: true,
              isAvailable: true,
              availableQuantity: 10,
            },
          ],
        },
      ],
    }
    const portionB = {
      ...product,
      productId: 'portion-b',
      kind: 'portion' as const,
      sizes: [
        {
          sizeId: 'size-b',
          name: 'Grande',
          quantity: 500,
          basePrice: 20,
          isActive: true,
          isAvailable: true,
          accompaniments: [
            {
              accompanimentId: 'syrup-b',
              productId: 'syrup-b-product',
              name: 'Calda B',
              type: 'Extra',
              quantityPerPortion: 1,
              basePrice: 3,
              isActive: true,
              isAvailable: true,
              availableQuantity: 10,
            },
          ],
        },
      ],
    }
    catalog.findByProductIds.mockResolvedValue([portionB, portionA])

    await useCase.execute({
      lines: [
        {
          productId: 'portion-b',
          kind: 'portion',
          quantity: 1,
          sizeId: 'size-b',
          accompanimentIds: ['syrup-b'],
        },
        {
          productId: 'portion-a',
          kind: 'portion',
          quantity: 1,
          sizeId: 'size-a',
          accompanimentIds: ['syrup-b', 'syrup-a'],
        },
        {
          productId: 'portion-a',
          kind: 'portion',
          quantity: 1,
          sizeId: 'size-a',
          accompanimentIds: ['syrup-b', 'syrup-a'],
        },
      ],
      actor: { establishmentId: 'establishment-1', profile: UserProfile.Operator },
    })

    expect(tokenService.issue.mock.calls[0][2]).toMatchObject({
      selectedAccompanimentPrices: [
        {
          productId: 'portion-a',
          sizeId: 'size-a',
          accompanimentId: 'syrup-a',
          name: 'Calda A',
          basePrice: 1,
        },
        {
          productId: 'portion-a',
          sizeId: 'size-a',
          accompanimentId: 'syrup-b',
          name: 'Calda B',
          basePrice: 2,
        },
        {
          productId: 'portion-b',
          sizeId: 'size-b',
          accompanimentId: 'syrup-b',
          name: 'Calda B',
          basePrice: 3,
        },
      ],
    })
  })

  it('rejects unavailable product configuration through the preview use case', async () => {
    catalog.findByProductIds.mockResolvedValue([])

    await expect(
      useCase.execute({
        lines: [
          {
            productId: 'removed-product',
            kind: 'resale',
            quantity: 1,
            salePackagingId: 'unit',
          },
        ],
        actor: { establishmentId: 'establishment-1', profile: UserProfile.Operator },
      }),
    ).rejects.toBeInstanceOf(BadRequestError)

    expect(tokenService.issue).not.toHaveBeenCalled()
  })

  it('rounds channel-adjusted line prices and accompaniment consumption through the preview use case', async () => {
    catalog.findByProductIds.mockResolvedValue([
      {
        ...product,
        kind: 'portion',
        sizes: [
          {
            sizeId: 'size-1',
            name: 'Grande',
            quantity: 1,
            basePrice: 10.005,
            isActive: true,
            isAvailable: true,
            accompaniments: [
              {
                accompanimentId: 'accompaniment-1',
                productId: 'accompaniment-product-1',
                name: 'Calda',
                type: 'Extra',
                quantityPerPortion: 1,
                basePrice: 0.005,
                isActive: true,
                isAvailable: true,
                availableQuantity: 10,
              },
            ],
          },
        ],
      },
      {
        ...product,
        productId: 'resale-1',
        stockControl: ProductStockControl.ByBrand,
        resaleBrands: [
          {
            brandId: 'brand-1',
            name: 'Marca',
            isActive: true,
            isAvailable: true,
            availableQuantity: 10,
            salePackagings: [unit],
          },
        ],
      },
    ])

    const result = await useCase.execute({
      lines: [
        {
          productId: 'product-1',
          kind: 'portion',
          quantity: 2,
          sizeId: 'size-1',
          accompanimentIds: ['accompaniment-1'],
        },
        {
          productId: 'resale-1',
          kind: 'resale',
          quantity: 1,
          brandId: 'brand-1',
          salePackagingId: 'unit',
        },
      ],
      channelId: 'channel-1',
      actor: { establishmentId: 'establishment-1', profile: UserProfile.Operator },
    })

    expect(result.cart.lines.map((line) => line.subtotal)).toEqual([22.02, 11])
    expect(result.cart.lines[0].baseUnitPrice).toBe(10.01)
    expect(result.cart.lines[0].consumptions[1]).toMatchObject({
      productId: 'accompaniment-product-1',
      accompanimentId: 'accompaniment-1',
      quantity: 2,
    })
    expect(result.cart.total).toBe(33.02)
  })

  it('selects the greatest non-overlapping Combo saving once through the preview use case', async () => {
    catalog.findByProductIds.mockResolvedValue(
      ['a', 'b', 'c'].map((productId) => ({ ...product, productId })),
    )
    const first = ComboFaker.fake({
      id: 'combo-a-b',
      fixedPrice: 12,
      createdAt: new Date('2026-01-01'),
      components: [
        { kind: 'resale', productId: 'a', quantity: 1, salePackagingId: 'unit' },
        { kind: 'resale', productId: 'b', quantity: 1, salePackagingId: 'unit' },
      ],
    })
    const alternative = ComboFaker.fake({
      id: 'combo-a-c',
      fixedPrice: 11,
      createdAt: new Date('2026-01-02'),
      components: [
        { kind: 'resale', productId: 'a', quantity: 1, salePackagingId: 'unit' },
        { kind: 'resale', productId: 'c', quantity: 1, salePackagingId: 'unit' },
      ],
    })
    const duplicate = ComboFaker.fake({
      id: 'combo-a-b-again',
      fixedPrice: 12.5,
      createdAt: new Date('2026-01-03'),
      components: first.components,
    })
    discounts.findActive.mockResolvedValue([alternative, duplicate, first])

    const result = await useCase.execute({
      lines: ['a', 'b', 'c'].map((productId) => ({
        productId,
        kind: 'resale' as const,
        quantity: 1,
        salePackagingId: 'unit',
      })),
      actor: { establishmentId: 'establishment-1', profile: UserProfile.Operator },
    })

    expect(result.cart.discounts).toMatchObject([{ discountId: 'combo-a-c', savings: 9 }])
    expect(result.cart.total).toBe(21)
  })

  it('matches combos to the correct repeated-product configuration and combines identical-line capacity', async () => {
    catalog.findByProductIds.mockResolvedValue([
      product,
      {
        ...product,
        productId: 'portion-product',
        kind: 'portion',
        sizes: [
          {
            sizeId: 'size-1',
            name: '300 g',
            quantity: 300,
            basePrice: 21,
            isActive: true,
            isAvailable: true,
            accompaniments: [
              {
                accompanimentId: 'granola',
                productId: 'granola-product',
                name: 'Granola',
                type: 'Extra',
                quantityPerPortion: 1,
                basePrice: 2,
                isActive: true,
                isAvailable: true,
                availableQuantity: 100,
              },
            ],
          },
        ],
      },
    ])
    const combo = ComboFaker.fake({
      id: 'first-combo',
      fixedPrice: 40,
      components: [
        {
          productId: 'portion-product',
          kind: 'portion',
          sizeId: 'size-1',
          accompanimentIds: [],
          quantity: 2,
        },
        {
          productId: product.productId,
          kind: 'resale',
          quantity: 1,
          salePackagingId: 'unit',
        },
      ],
    })
    discounts.findActive.mockResolvedValue([
      combo,
      ComboFaker.fake({
        ...combo,
        id: 'second-combo',
        createdAt: new Date('2026-01-02'),
      }),
    ])
    const result = await useCase.execute({
      lines: [
        {
          productId: 'portion-product',
          kind: 'portion',
          sizeId: 'size-1',
          accompanimentIds: [],
          quantity: 1,
        },
        {
          productId: 'portion-product',
          kind: 'portion',
          sizeId: 'size-1',
          accompanimentIds: [],
          quantity: 1,
        },
        {
          productId: 'portion-product',
          kind: 'portion',
          sizeId: 'size-1',
          accompanimentIds: ['granola'],
          quantity: 1,
        },
        {
          productId: product.productId,
          kind: 'resale',
          quantity: 2,
          salePackagingId: 'unit',
        },
      ],
      actor: { establishmentId: 'establishment-1', profile: UserProfile.Operator },
    })
    expect(result.cart.discounts.map((discount) => discount.discountId)).toEqual([
      'first-combo',
    ])
    expect(result.cart.subtotal).toBe(85)
    expect(result.cart.totalDiscount).toBe(12)
    expect(result.cart.total).toBe(73)
  })

  const pack = {
    ...unit,
    salePackagingId: 'pack',
    name: 'Pack com 6',
    quantity: 6,
    basePrice: 21,
  }
  const actor = { establishmentId: 'establishment-1', profile: UserProfile.Operator }

  it('prices a packaging and consumes its quantity times the quantity sold', async () => {
    catalog.findByProductIds.mockResolvedValue([
      { ...product, salePackagings: [unit, pack] },
    ])
    const lines = [
      {
        productId: 'product-1',
        kind: 'resale' as const,
        quantity: 2,
        salePackagingId: 'pack',
      },
    ]

    const result = await useCase.execute({ lines, actor })

    expect(result.cart.lines[0]).toMatchObject({
      salePackagingId: 'pack',
      baseUnitPrice: 21,
      finalUnitPrice: 21,
      subtotal: 42,
      consumptions: [{ productId: 'product-1', quantity: 12 }],
    })
    expect(result.cart.total).toBe(42)
    expect(tokenService.issue.mock.calls[0][0]).toEqual({ lines })
  })

  it('consumes from the brand of the packaging, rounded to three decimals', async () => {
    catalog.findByProductIds.mockResolvedValue([
      {
        ...product,
        stockControl: ProductStockControl.ByBrand,
        salePackagings: [],
        resaleBrands: [
          {
            brandId: 'brand-1',
            name: 'Marca',
            isActive: true,
            isAvailable: true,
            availableQuantity: 10,
            salePackagings: [{ ...unit, quantity: 0.1 }],
          },
        ],
      },
    ])

    const result = await useCase.execute({
      lines: [
        {
          productId: 'product-1',
          kind: 'resale',
          quantity: 3,
          brandId: 'brand-1',
          salePackagingId: 'unit',
        },
      ],
      actor,
    })

    expect(result.cart.lines[0].consumptions).toEqual([
      { productId: 'product-1', brandId: 'brand-1', quantity: 0.3 },
    ])
  })

  it.each([
    ['a missing packaging', {}, 'removed'],
    ['an inactive packaging', { salePackagings: [{ ...pack, isActive: false }] }, 'pack'],
    [
      'a packaging of another brand',
      {
        stockControl: ProductStockControl.ByBrand,
        salePackagings: [pack],
        resaleBrands: [
          {
            brandId: 'brand-1',
            name: 'Marca',
            isActive: true,
            isAvailable: true,
            salePackagings: [unit],
          },
        ],
      },
      'pack',
    ],
  ])('rejects %s', async (_label, overrides, salePackagingId) => {
    catalog.findByProductIds.mockResolvedValue([{ ...product, ...overrides }])

    await expect(
      useCase.execute({
        lines: [
          {
            productId: 'product-1',
            kind: 'resale',
            quantity: 1,
            salePackagingId,
            ...('resaleBrands' in overrides ? { brandId: 'brand-1' } : {}),
          },
        ],
        actor,
      }),
    ).rejects.toThrow(
      new BadRequestError('A configuração selecionada não está disponível.'),
    )

    expect(tokenService.issue).not.toHaveBeenCalled()
  })

  it.each([
    [
      'a Resale line without a packaging',
      { productId: 'product-1', kind: 'resale', quantity: 1 },
      'Escolha a embalagem de venda do produto de revenda.',
    ],
    [
      'a Portion line with a packaging',
      {
        productId: 'product-1',
        kind: 'portion',
        quantity: 1,
        sizeId: 'size-1',
        accompanimentIds: [],
        salePackagingId: 'unit',
      },
      'A configuração da porção é inválida.',
    ],
    [
      'a Resale line with a size',
      { productId: 'product-1', kind: 'resale', quantity: 1, sizeId: 'size-1' },
      'Revendas não aceitam tamanho ou acompanhamento.',
    ],
    [
      'an unknown item kind',
      { productId: 'product-1', kind: 'other', quantity: 1 },
      'O tipo do item é inválido.',
    ],
    [
      'a quantity above 999',
      { productId: 'product-1', kind: 'resale', quantity: 1000 },
      'A quantidade deve estar entre 1 e 999.',
    ],
  ])('rejects %s before loading facts', async (_label, line, message) => {
    await expect(
      useCase.execute({
        lines: [line] as unknown as OrderPreviewInput['lines'],
        actor,
      }),
    ).rejects.toThrow(new BadRequestError(message))

    expect(catalog.findByProductIds).not.toHaveBeenCalled()
  })

  it('applies a Combo only to the exact packaging it requires', async () => {
    catalog.findByProductIds.mockResolvedValue(
      ['product-1', 'product-2'].map((productId) => ({
        ...product,
        productId,
        salePackagings: [unit, pack],
      })),
    )
    discounts.findActive.mockResolvedValue([
      ComboFaker.fake({
        id: 'pack-combo',
        fixedPrice: 25,
        components: [
          {
            kind: 'resale',
            productId: 'product-1',
            quantity: 1,
            salePackagingId: 'pack',
          },
          {
            kind: 'resale',
            productId: 'product-2',
            quantity: 1,
            salePackagingId: 'unit',
          },
        ],
      }),
      ComboFaker.fake({
        id: 'orphan-combo',
        fixedPrice: 1,
        components: [
          { kind: 'resale', productId: 'product-1', quantity: 1 },
          { kind: 'resale', productId: 'product-2', quantity: 1 },
        ],
      }),
    ])
    const line = (productId: string, salePackagingId: string) => ({
      productId,
      kind: 'resale' as const,
      quantity: 1,
      salePackagingId,
    })

    const unmatched = await useCase.execute({
      lines: [line('product-1', 'unit'), line('product-2', 'unit')],
      actor,
    })
    const matched = await useCase.execute({
      lines: [
        line('product-1', 'unit'),
        line('product-1', 'pack'),
        line('product-2', 'unit'),
      ],
      actor,
    })

    expect(unmatched.cart.discounts).toEqual([])
    expect(matched.cart.discounts).toMatchObject([
      { discountId: 'pack-combo', savings: 6 },
    ])
    expect(matched.cart.total).toBe(35)
  })

  it.each([
    ['the packaging it requires is listed first', ['pack', 'unit'], 1, ['pack-combo']],
    ['another packaging would have to complete the quantity', ['unit', 'pack'], 2, []],
  ])(
    'keeps the capacity of each packaging apart when %s',
    async (_label, packagingIds, requiredPacks, expectedDiscounts) => {
      catalog.findByProductIds.mockResolvedValue(
        ['product-1', 'product-2'].map((productId) => ({
          ...product,
          productId,
          salePackagings: [unit, pack],
        })),
      )
      discounts.findActive.mockResolvedValue([
        ComboFaker.fake({
          id: 'pack-combo',
          fixedPrice: 25,
          components: [
            {
              kind: 'resale',
              productId: 'product-1',
              quantity: requiredPacks,
              salePackagingId: 'pack',
            },
            {
              kind: 'resale',
              productId: 'product-2',
              quantity: 1,
              salePackagingId: 'unit',
            },
          ],
        }),
      ])

      const result = await useCase.execute({
        lines: [
          ...packagingIds.map((salePackagingId) => ({
            productId: 'product-1',
            kind: 'resale' as const,
            quantity: 1,
            salePackagingId,
          })),
          {
            productId: 'product-2',
            kind: 'resale',
            quantity: 1,
            salePackagingId: 'unit',
          },
        ],
        actor,
      })

      expect(result.cart.discounts.map((discount) => discount.discountId)).toEqual(
        expectedDiscounts,
      )
    },
  )

  it('matches a Portion Combo whatever the order of its accompaniments', async () => {
    const accompaniment = (accompanimentId: string) => ({
      accompanimentId,
      name: accompanimentId,
      type: 'Extra',
      quantityPerPortion: 1,
      basePrice: 2,
      isActive: true,
      isAvailable: true,
    })
    catalog.findByProductIds.mockResolvedValue([
      { ...product, salePackagings: [unit] },
      {
        ...product,
        productId: 'portion-1',
        kind: 'portion',
        salePackagings: [],
        sizes: [
          {
            sizeId: 'size-1',
            name: '300 g',
            quantity: 300,
            basePrice: 21,
            isActive: true,
            isAvailable: true,
            accompaniments: [accompaniment('banana'), accompaniment('granola')],
          },
        ],
      },
    ])
    discounts.findActive.mockResolvedValue([
      ComboFaker.fake({
        id: 'portion-combo',
        fixedPrice: 30,
        components: [
          {
            kind: 'portion',
            productId: 'portion-1',
            quantity: 1,
            sizeId: 'size-1',
            accompanimentIds: ['granola', 'banana'],
          },
          {
            kind: 'resale',
            productId: 'product-1',
            quantity: 1,
            salePackagingId: 'unit',
          },
        ],
      }),
    ])

    const result = await useCase.execute({
      lines: [
        {
          productId: 'portion-1',
          kind: 'portion',
          quantity: 1,
          sizeId: 'size-1',
          accompanimentIds: ['banana', 'granola'],
        },
        {
          productId: 'product-1',
          kind: 'resale',
          quantity: 1,
          salePackagingId: 'unit',
        },
      ],
      actor,
    })

    expect(result.cart.discounts).toMatchObject([
      { discountId: 'portion-combo', savings: 5 },
    ])
  })

  it('prices the largest quantity a line accepts', async () => {
    catalog.findByProductIds.mockResolvedValue([product])

    const result = await useCase.execute({
      lines: [
        {
          productId: 'product-1',
          kind: 'resale',
          quantity: 999,
          salePackagingId: 'unit',
        },
      ],
      actor,
    })

    expect(result.cart.lines[0]?.quantity).toBe(999)
  })
})
