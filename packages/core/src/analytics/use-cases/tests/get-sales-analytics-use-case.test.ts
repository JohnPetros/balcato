import { beforeEach, describe, expect, it } from 'vitest'
import { mock, type MockProxy } from 'vitest-mock-extended'

import { AnalyticsReconciliationFailureFaker } from '#analytics/domain/entities/fakers/index.ts'
import type { AnalyticsActor } from '#analytics/domain/structures/analytics-actor.ts'
import type { AnalyticsPeriod } from '#analytics/domain/structures/analytics-period.ts'
import type { AnalyticsSalesFact } from '#analytics/domain/structures/analytics-sales-fact.ts'
import type { AnalyticsSalesSourceTotals } from '#analytics/domain/structures/analytics-sales-source-totals.ts'
import { AnalyticsSalesFactFaker } from '#analytics/domain/structures/fakers/index.ts'
import type { AnalyticsContextProvider } from '#analytics/interfaces/analytics-context-provider.ts'
import type { AnalyticsReconciliationFailuresRepository } from '#analytics/interfaces/analytics-reconciliation-failures-repository.ts'
import type { AnalyticsSalesFactsProvider } from '#analytics/interfaces/analytics-sales-facts-provider.ts'
import { GetSalesAnalyticsUseCase } from '#analytics/use-cases/get-sales-analytics-use-case.ts'
import type { DatetimeProvider } from '#shared/interfaces/datetime-provider.ts'

describe('Get Sales Analytics Use Case', () => {
  let contextProvider: MockProxy<AnalyticsContextProvider>
  let salesFactsProvider: MockProxy<AnalyticsSalesFactsProvider>
  let datetimeProvider: MockProxy<DatetimeProvider>
  let failuresRepository: MockProxy<AnalyticsReconciliationFailuresRepository>
  let useCase: GetSalesAnalyticsUseCase

  beforeEach(() => {
    contextProvider = mock<AnalyticsContextProvider>()
    salesFactsProvider = mock<AnalyticsSalesFactsProvider>()
    datetimeProvider = mock<DatetimeProvider>()
    failuresRepository = mock<AnalyticsReconciliationFailuresRepository>()
    failuresRepository.addOccurrences.mockResolvedValue([
      AnalyticsReconciliationFailureFaker.fake(),
    ])
    datetimeProvider.now.mockReturnValue(new Date('2026-09-13T12:00:00.000Z'))
    contextProvider.resolve.mockResolvedValue({
      establishmentId: 'shop-1',
      establishmentIsActive: true,
      timeZone: 'America/Sao_Paulo',
    })
    salesFactsProvider.forEachBatch.mockImplementation(async (_input, consume) => {
      await consume([
        {
          orderId: 'order-1',
          registeredAt: new Date('2026-09-13T14:00:00.000Z'),
          status: 'registered',
          canceledAt: null,
          totalCents: 1000,
          channel: { snapshotId: null, name: 'No channel', currentId: null },
          lines: [
            {
              productSnapshotId: 'product-1',
              productName: 'Chocolate',
              currentProductId: 'product-current-1',
              quantity: 2,
              allocatedNetSalesCents: 1000,
              cogsCents: 400,
            },
          ],
        },
      ])
      return { netSalesCents: 1000, validOrders: 1 }
    })
    useCase = new GetSalesAnalyticsUseCase(
      contextProvider,
      salesFactsProvider,
      datetimeProvider,
      failuresRepository,
    )
  })

  it('returns exact summary, interval and reconciled projections', async () => {
    const actor: AnalyticsActor = {
      userId: 'user-1',
      establishmentId: 'shop-1',
      profile: 'manager',
    }

    await expect(useCase.execute({ actor, period: 'today' })).resolves.toMatchObject({
      period: 'today',
      selected: {
        timeZone: 'America/Sao_Paulo',
        localStartDate: '2026-09-13',
        localEndDate: '2026-09-13',
      },
      summary: { netSalesCents: 1000, validOrders: 1, averageTicketCents: 1000 },
      margin: {
        coveredNetSalesCents: 1000,
        cogsCents: 400,
        grossMarginCents: 600,
        uncoveredNetSalesCents: 0,
      },
      products: { byNetSales: [expect.objectContaining({ netSalesCents: 1000 })] },
      channels: [expect.objectContaining({ netSalesCents: 1000, validOrders: 1 })],
    })
  })

  it('reconciles selected and comparison periods across products, channels and cancellations', async () => {
    const actor: AnalyticsActor = {
      userId: 'user-1',
      establishmentId: 'shop-1',
      profile: 'manager',
    }
    salesFactsProvider.forEachBatch.mockImplementation(async (input, consume) => {
      expect(input.establishmentId).toBe(actor.establishmentId)
      expect(input.selected.startAt).toEqual(new Date('2026-09-13T03:00:00.000Z'))
      expect(input.selected.endAt).toEqual(new Date('2026-09-14T03:00:00.000Z'))
      expect(input.comparison.startAt).toEqual(new Date('2026-09-12T03:00:00.000Z'))
      expect(input.comparison.endAt).toEqual(new Date('2026-09-13T03:00:00.000Z'))
      await consume([
        {
          orderId: 'selected-direct',
          registeredAt: new Date('2026-09-13T04:00:00.000Z'),
          status: 'registered',
          canceledAt: null,
          totalCents: 1000,
          channel: { snapshotId: null, name: 'Direct', currentId: null },
          lines: [
            {
              productSnapshotId: 'snapshot-covered',
              productName: 'Vanilla',
              currentProductId: 'product-vanilla',
              quantity: 2,
              allocatedNetSalesCents: 1000,
              cogsCents: 400,
            },
          ],
        },
        {
          orderId: 'selected-web',
          registeredAt: new Date('2026-09-13T14:00:00.000Z'),
          status: 'registered',
          canceledAt: null,
          totalCents: 2000,
          channel: { snapshotId: 'web', name: 'Website', currentId: 'web-current' },
          lines: [
            {
              productSnapshotId: 'snapshot-covered',
              productName: 'Vanilla',
              currentProductId: 'product-vanilla',
              quantity: 3,
              allocatedNetSalesCents: 1200,
              cogsCents: 500,
            },
            {
              productSnapshotId: 'snapshot-uncovered',
              productName: 'Mango',
              currentProductId: null,
              quantity: 7,
              allocatedNetSalesCents: 800,
              cogsCents: null,
            },
          ],
        },
        {
          orderId: 'selected-canceled',
          registeredAt: new Date('2026-09-13T15:00:00.000Z'),
          status: 'canceled',
          canceledAt: new Date('2026-09-13T16:00:00.000Z'),
          totalCents: 500,
          channel: { snapshotId: 'web', name: 'Website', currentId: 'web-current' },
          lines: [],
        },
        {
          orderId: 'selected-end-boundary',
          registeredAt: new Date('2026-09-14T03:00:00.000Z'),
          status: 'registered',
          canceledAt: null,
          totalCents: 9000,
          channel: { snapshotId: 'web', name: 'Website', currentId: 'web-current' },
          lines: [],
        },
        {
          orderId: 'comparison-start-boundary',
          registeredAt: new Date('2026-09-12T03:00:00.000Z'),
          status: 'registered',
          canceledAt: null,
          totalCents: 1000,
          channel: { snapshotId: null, name: 'Direct', currentId: null },
          lines: [],
        },
        {
          orderId: 'before-comparison',
          registeredAt: new Date('2026-09-12T02:59:59.999Z'),
          status: 'registered',
          canceledAt: null,
          totalCents: 20000,
          channel: { snapshotId: null, name: 'Direct', currentId: null },
          lines: [],
        },
      ])
      return { netSalesCents: 3000, validOrders: 2 }
    })

    const result = await useCase.execute({ actor, period: 'today' })

    expect(result.summary).toEqual({
      netSalesCents: 3000,
      validOrders: 2,
      averageTicketCents: 1500,
      comparison: {
        netSales: { absolute: 2000, percentage: 200 },
        validOrders: { absolute: 1, percentage: 100 },
        averageTicket: { absolute: 500, percentage: 50 },
      },
    })
    expect(result.margin).toMatchObject({
      coveredNetSalesCents: 2200,
      cogsCents: 900,
      grossMarginCents: 1300,
      grossMarginPercentage: expect.closeTo((1300 / 2200) * 100),
      coveragePercentage: expect.closeTo((2200 / 3000) * 100),
      uncoveredNetSalesCents: 800,
      affectedProducts: [
        {
          name: 'Mango',
          currentProductId: null,
        },
      ],
    })
    expect(result.cancellations).toEqual({ count: 1, valueCents: 500 })
    expect(
      result.products.byNetSales.map(({ productSnapshotId }) => productSnapshotId),
    ).toEqual(['snapshot-covered', 'snapshot-uncovered'])
    expect(result.products.byNetSales).toEqual([
      expect.objectContaining({
        productSnapshotId: 'snapshot-covered',
        currentProductId: 'product-vanilla',
        quantity: 5,
        netSalesCents: 2200,
        cogsCents: 900,
        marginPercentage: expect.closeTo((1300 / 2200) * 100),
        coveragePercentage: 100,
      }),
      expect.objectContaining({
        productSnapshotId: 'snapshot-uncovered',
        currentProductId: null,
        netSalesCents: 800,
        cogsCents: 0,
        marginPercentage: null,
        coveragePercentage: 0,
      }),
    ])
    expect(
      result.products.byQuantity.map(({ productSnapshotId }) => productSnapshotId),
    ).toEqual(['snapshot-uncovered', 'snapshot-covered'])
    expect(result.channels).toEqual([
      expect.objectContaining({
        snapshotId: 'web',
        currentId: 'web-current',
        netSalesCents: 2000,
        validOrders: 1,
        sharePercentage: expect.closeTo((2000 / 3000) * 100),
        averageTicketCents: 2000,
      }),
      expect.objectContaining({
        snapshotId: null,
        currentId: null,
        netSalesCents: 1000,
        validOrders: 1,
        sharePercentage: expect.closeTo((1000 / 3000) * 100),
        averageTicketCents: 1000,
      }),
    ])
    expect(result.evolution).toHaveLength(24)
    expect(result.evolution[1]).toMatchObject({
      key: '2026-09-13T01',
      netSalesCents: 1000,
    })
    expect(result.evolution[11]).toMatchObject({
      key: '2026-09-13T11',
      netSalesCents: 2000,
    })
    expect(result.evolution.reduce((sum, bucket) => sum + bucket.netSalesCents, 0)).toBe(
      3000,
    )
    expect(failuresRepository.addOccurrences).not.toHaveBeenCalled()
  })

  describe('estimated margin', () => {
    const actor: AnalyticsActor = {
      userId: 'user-1',
      establishmentId: 'shop-1',
      profile: 'manager',
    }
    const comparisonDate = new Date('2026-09-12T14:00:00.000Z')

    function fakeSale(
      allocatedNetSalesCents: number,
      cogsCents: number | null,
      overrides: Partial<AnalyticsSalesFact> = {},
    ) {
      return AnalyticsSalesFactFaker.fake({
        lines: [
          AnalyticsSalesFactFaker.fakeLine({
            productSnapshotId: 'product-1',
            allocatedNetSalesCents,
            cogsCents,
          }),
        ],
        ...overrides,
      })
    }

    async function analyze(facts: AnalyticsSalesFact[]) {
      salesFactsProvider.forEachBatch.mockImplementation(async (_input, consume) => {
        await consume(facts)
        return null
      })

      return useCase.execute({ actor, period: 'today' })
    }

    it('estimates a partially covered product only from its cost-covered sales', async () => {
      const { products } = await analyze([
        fakeSale(6000, 2400),
        fakeSale(2000, null),
        fakeSale(2000, 800),
      ])

      for (const [product] of [products.byNetSales, products.byQuantity]) {
        expect(product).toMatchObject({
          netSalesCents: 10000,
          cogsCents: 3200,
          coveragePercentage: 80,
          marginPercentage: 60,
        })
      }
    })

    it('keeps an explicit zero cost as covered', async () => {
      const { products } = await analyze([fakeSale(1000, 0), fakeSale(1000, null)])

      expect(products.byNetSales[0]).toMatchObject({
        coveragePercentage: 50,
        marginPercentage: 100,
      })
    })

    it('compares the margin of cost-covered sales with the preceding period', async () => {
      const { margin } = await analyze([
        fakeSale(6000, 2400),
        fakeSale(9000, null),
        fakeSale(5000, 2000, { registeredAt: comparisonDate }),
        fakeSale(7000, null, { registeredAt: comparisonDate }),
      ])

      expect(margin.grossMarginCents).toBe(3600)
      expect(margin.comparison).toEqual({ absolute: 600, percentage: 20 })
    })

    it('reports an improvement over a preceding loss as a positive variation', async () => {
      const { margin } = await analyze([
        fakeSale(1000, 900),
        fakeSale(1000, 1200, { registeredAt: comparisonDate }),
      ])

      expect(margin.comparison).toEqual({ absolute: 300, percentage: 150 })
    })

    it('has no percentage variation over a preceding margin of zero', async () => {
      const { margin } = await analyze([
        fakeSale(1000, 400),
        fakeSale(1000, 1000, { registeredAt: comparisonDate }),
      ])

      expect(margin.comparison).toEqual({ absolute: 600, percentage: null })
    })

    it.each([
      { period: 'preceding', selectedCogsCents: 400, comparisonCogsCents: null },
      { period: 'selected', selectedCogsCents: null, comparisonCogsCents: 400 },
    ])(
      'has no variation when the $period period has no cost-covered sales',
      async ({ selectedCogsCents, comparisonCogsCents }) => {
        const { margin } = await analyze([
          fakeSale(1000, selectedCogsCents),
          fakeSale(1000, comparisonCogsCents, { registeredAt: comparisonDate }),
        ])

        expect(margin.comparison).toBeNull()
      },
    )
  })

  describe('reconciliation', () => {
    const actor: AnalyticsActor = {
      userId: 'user-1',
      establishmentId: 'shop-1',
      profile: 'manager',
    }
    const detection = {
      establishmentId: 'shop-1',
      period: 'today',
      localDate: '2026-09-13',
      periodStartAt: new Date('2026-09-13T03:00:00.000Z'),
      periodEndAt: new Date('2026-09-14T03:00:00.000Z'),
      detectedAt: new Date('2026-09-13T12:00:00.000Z'),
    }
    // Grouping changes a floating-point sum, which integer cents never allow. It is the only
    // way to make the groups disagree with the summary they are derived from.
    const orderedSum = 0.1 + 0.2 + 0.3
    const groupedSum = 0.1 + (0.2 + 0.3)

    function fakeOrder(totalCents: number, overrides: Partial<AnalyticsSalesFact> = {}) {
      return AnalyticsSalesFactFaker.fake({ totalCents, ...overrides })
    }

    function load(
      facts: AnalyticsSalesFact[],
      sourceTotals: AnalyticsSalesSourceTotals | null,
      period: AnalyticsPeriod = 'today',
    ) {
      salesFactsProvider.forEachBatch.mockImplementation(async (_input, consume) => {
        await consume(facts)
        return sourceTotals
      })

      return useCase.execute({ actor, period })
    }

    it.each([
      { difference: 'value and count', netSalesCents: 3500, validOrders: 3 },
      { difference: 'value only', netSalesCents: 3500, validOrders: 2 },
      { difference: 'count only', netSalesCents: 3000, validOrders: 3 },
    ])(
      'records a summary mismatch in $difference',
      async ({ netSalesCents, validOrders }) => {
        const { summary } = await load([fakeOrder(1000), fakeOrder(2000)], {
          netSalesCents,
          validOrders,
        })

        expect(summary).toMatchObject({ netSalesCents: 3000, validOrders: 2 })
        expect(failuresRepository.addOccurrences).toHaveBeenCalledExactlyOnceWith([
          {
            ...detection,
            kind: 'summary',
            expectedNetSalesCents: netSalesCents,
            actualNetSalesCents: 3000,
            expectedValidOrders: validOrders,
            actualValidOrders: 2,
          },
        ])
      },
    )

    it('records an evolution mismatch by itself', async () => {
      const laterHour = { registeredAt: new Date('2026-09-13T16:00:00.000Z') }

      await load([fakeOrder(0.1), fakeOrder(0.2, laterHour), fakeOrder(0.3, laterHour)], {
        netSalesCents: orderedSum,
        validOrders: 3,
      })

      expect(failuresRepository.addOccurrences).toHaveBeenCalledExactlyOnceWith([
        {
          ...detection,
          kind: 'evolution',
          expectedNetSalesCents: orderedSum,
          actualNetSalesCents: groupedSum,
          expectedValidOrders: 3,
          actualValidOrders: 3,
        },
      ])
    })

    it('records a channel mismatch by itself', async () => {
      const website = {
        channel: { snapshotId: 'web', name: 'Website', currentId: 'web' },
      }

      await load([fakeOrder(0.1), fakeOrder(0.2, website), fakeOrder(0.3, website)], {
        netSalesCents: orderedSum,
        validOrders: 3,
      })

      expect(failuresRepository.addOccurrences).toHaveBeenCalledExactlyOnceWith([
        {
          ...detection,
          kind: 'channels',
          expectedNetSalesCents: orderedSum,
          actualNetSalesCents: groupedSum,
          expectedValidOrders: 3,
          actualValidOrders: 3,
        },
      ])
    })

    it('records every kind of mismatch once, in a fixed order', async () => {
      const other = {
        registeredAt: new Date('2026-09-13T16:00:00.000Z'),
        channel: { snapshotId: 'web', name: 'Website', currentId: 'web' },
      }

      await load([fakeOrder(0.1), fakeOrder(0.2, other), fakeOrder(0.3, other)], {
        netSalesCents: 1,
        validOrders: 3,
      })

      const [inputs] = failuresRepository.addOccurrences.mock.calls[0] ?? []
      expect(inputs?.map(({ kind }) => kind)).toEqual([
        'summary',
        'evolution',
        'channels',
      ])
    })

    it.each<AnalyticsPeriod>(['today', 'last-7-days', 'last-30-days', 'last-90-days'])(
      'records nothing for matching totals of %s',
      async (period) => {
        const website = {
          channel: { snapshotId: 'web', name: 'Website', currentId: 'web' },
        }

        const { summary } = await load(
          [
            fakeOrder(1000, { registeredAt: new Date('2026-09-13T03:00:00.000Z') }),
            fakeOrder(2000, {
              ...website,
              registeredAt: new Date('2026-09-14T02:59:59.999Z'),
            }),
            fakeOrder(4000, { status: 'canceled', canceledAt: detection.detectedAt }),
          ],
          { netSalesCents: 3000, validOrders: 2 },
          period,
        )

        expect(summary).toMatchObject({ netSalesCents: 3000, validOrders: 2 })
        expect(failuresRepository.addOccurrences).not.toHaveBeenCalled()
      },
    )

    it('records nothing for a period without orders', async () => {
      const { summary } = await load([], { netSalesCents: 0, validOrders: 0 })

      expect(summary).toMatchObject({ validOrders: 0, averageTicketCents: null })
      expect(failuresRepository.addOccurrences).not.toHaveBeenCalled()
    })

    it('still compares the groups when the source totals are missing', async () => {
      const laterHour = { registeredAt: new Date('2026-09-13T16:00:00.000Z') }

      const { summary } = await load(
        [fakeOrder(0.1), fakeOrder(0.2, laterHour), fakeOrder(0.3, laterHour)],
        null,
      )

      expect(summary.validOrders).toBe(3)
      expect(failuresRepository.addOccurrences).toHaveBeenCalledExactlyOnceWith([
        expect.objectContaining({ kind: 'evolution' }),
      ])
    })

    it('returns the same analytics when the recording fails', async () => {
      const facts = [fakeOrder(1000)]
      const sourceTotals = { netSalesCents: 2000, validOrders: 2 }
      const recorded = await load(facts, sourceTotals)
      failuresRepository.addOccurrences.mockRejectedValueOnce(new Error('offline'))

      await expect(load(facts, sourceTotals)).resolves.toEqual(recorded)
      expect(failuresRepository.addOccurrences).toHaveBeenCalledTimes(2)
    })
  })

  it.each<AnalyticsPeriod>(['today', 'last-7-days', 'last-30-days', 'last-90-days'])(
    'returns the same analytics however the source splits its batches in %s',
    async (period) => {
      const actor: AnalyticsActor = {
        userId: 'user-1',
        establishmentId: 'shop-1',
        profile: 'manager',
      }
      const startOfComparison = {
        today: new Date('2026-09-12T12:00:00.000Z'),
        'last-7-days': new Date('2026-09-05T12:00:00.000Z'),
        'last-30-days': new Date('2026-08-10T12:00:00.000Z'),
        'last-90-days': new Date('2026-06-10T12:00:00.000Z'),
      }[period]
      const [line] = AnalyticsSalesFactFaker.fake().lines
      const website = { snapshotId: 'web', name: 'Website', currentId: 'web' }
      const canceled = {
        status: 'canceled',
        canceledAt: new Date('2026-09-13T11:00:00.000Z'),
      } as const
      const facts = [
        { totalCents: 1000, lines: [{ ...line, cogsCents: 400 }] },
        { totalCents: 2000, channel: website, lines: [{ ...line, cogsCents: null }] },
        { totalCents: 500, ...canceled },
        { totalCents: 700, ...canceled },
        { totalCents: 900, ...canceled, canceledAt: startOfComparison },
        { totalCents: 3000, channel: website },
        { totalCents: 1500, registeredAt: startOfComparison },
        { totalCents: 2500, registeredAt: startOfComparison },
      ].map((overrides) => AnalyticsSalesFactFaker.fake(overrides))
      function load(batches: AnalyticsSalesFact[][]) {
        salesFactsProvider.forEachBatch.mockImplementation(async (_input, consume) => {
          for (const batch of batches) await consume(batch)
          return { netSalesCents: 6000, validOrders: 3 }
        })
        return useCase.execute({ actor, period })
      }

      const whole = await load([facts])
      const split = await load([facts.slice(0, 1), facts.slice(1, 4), [], facts.slice(4)])

      expect(split).toEqual(whole)
      expect(split.summary).toMatchObject({
        netSalesCents: 6000,
        validOrders: 3,
        averageTicketCents: 2000,
        comparison: { netSales: { absolute: 2000, percentage: 50 } },
      })
      expect(split.cancellations).toEqual({ count: 2, valueCents: 1200 })
      expect(failuresRepository.addOccurrences).not.toHaveBeenCalled()
    },
  )

  it('fails closed before reading facts for an operator', async () => {
    const actor: AnalyticsActor = {
      userId: 'user-1',
      establishmentId: 'shop-1',
      profile: 'operator',
    }

    await expect(useCase.execute({ actor, period: 'last-30-days' })).rejects.toThrow(
      'Acesso não autorizado.',
    )
    expect(contextProvider.resolve).not.toHaveBeenCalled()
    expect(salesFactsProvider.forEachBatch).not.toHaveBeenCalled()

    contextProvider.resolve.mockResolvedValue({
      establishmentId: 'another-shop',
      establishmentIsActive: true,
      timeZone: 'America/Sao_Paulo',
    })
    await expect(
      useCase.execute({
        actor: { ...actor, profile: 'manager' },
        period: 'last-30-days',
      }),
    ).rejects.toThrow('Acesso não autorizado.')
    expect(salesFactsProvider.forEachBatch).not.toHaveBeenCalled()
  })
})
