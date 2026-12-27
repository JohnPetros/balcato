import { UserProfile } from '@balcato/core/identity/domain/structures'
import {
  EstablishmentStatus,
  EstablishmentTimezone,
} from '@balcato/core/identity/domain/structures'
import {
  ProductCategory,
  ProductStatus,
  ProductStockControl,
  ProductUnit,
} from '@balcato/core/mrp/domain/structures'
import type { AnalyticsSalesFactsProvider } from '@balcato/core/analytics/interfaces'
import { OrderFaker, SalesChannelFaker } from '@balcato/core/pdv/domain/entities/fakers'
import { OrderPaymentMethod } from '@balcato/core/pdv/domain/structures'
import type { SalesChannelsRepository } from '@balcato/core/pdv/interfaces'
import type { EstablishmentsRepository } from '@balcato/core/identity/interfaces'
import type { ProductsRepository } from '@balcato/core/mrp/interfaces'
import type {
  RecipeIngredientsRepository,
  RecipesRepository,
  StockBalancesRepository,
} from '@balcato/core/mrp/interfaces'
import {
  EstablishmentFaker,
  UserFaker,
} from '@balcato/core/identity/domain/entities/fakers'
import {
  BillingPlanCode,
  SubscriptionStatus,
} from '@balcato/core/billing/domain/structures'
import { Logger } from '@nestjs/common'
import request from 'supertest'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { AnalyticsModule } from '@/analytics/analytics.module'
import { ANALYTICS_PROVIDERS } from '@/analytics/constants'
import { AnalyticsProvisionModule } from '@/shared/provision/analytics/analytics-provision.module'
import { AnalyticsModuleFixture } from '@/analytics/fixtures/analytics-module-fixture'
import { IDENTITY_REPOSITORIES } from '@/identity/constants'
import { MRP_REPOSITORIES } from '@/mrp/constants'
import { PDV_REPOSITORIES } from '@/pdv/constants'
import { PdvAnalyticsSalesFactsProvider } from '@/shared/provision/analytics/pdv-analytics-sales-facts-provider'
import { DatetimeProvider as ClockProvider } from '@/shared/provision/datetime/datetime-provider'
import { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import { UserStatus } from '@balcato/core/identity/domain/structures'

describe('GetSalesAnalyticsController', () => {
  it('fails closed when the sales snapshot is unavailable', async () => {
    const provider = new PdvAnalyticsSalesFactsProvider(
      { run: vi.fn() },
      { run: vi.fn() },
    )

    await expect(
      provider.forEachBatch(
        {
          establishmentId: 'establishment-1',
          comparison: { startAt: new Date(), endAt: new Date() },
          selected: { startAt: new Date(), endAt: new Date() },
        },
        vi.fn(),
      ),
    ).rejects.toThrow('A fonte de vendas não está disponível.')
  })

  it('registers the analytics provider bridge with the owning module tokens', () => {
    const dynamicModule = AnalyticsProvisionModule.register({
      imports: [],
      pdvDatabaseToken: 'pdv',
      mrpDatabaseToken: 'mrp',
      identityEstablishmentsToken: 'identity',
      datetimeProviderToken: 'datetime',
    })

    expect(dynamicModule.providers).toHaveLength(4)
    expect(dynamicModule.exports).toEqual(Object.values(ANALYTICS_PROVIDERS))
    const providers = dynamicModule.providers as Array<{
      useFactory?: (...args: never[]) => unknown
    }>
    providers[1].useFactory?.({}, {})
    providers[2].useFactory?.({})
    expect(new AnalyticsModule()).toBeInstanceOf(AnalyticsModule)
  })

  it('normalizes unexpected sales-source failures as unavailable', async () => {
    const provider = new PdvAnalyticsSalesFactsProvider(
      { readSnapshot: vi.fn().mockRejectedValue(new Error('database offline')) },
      { run: vi.fn() },
    )

    await expect(
      provider.forEachBatch(
        {
          establishmentId: 'establishment-1',
          comparison: { startAt: new Date(), endAt: new Date() },
          selected: { startAt: new Date(), endAt: new Date() },
        },
        vi.fn(),
      ),
    ).rejects.toThrow('A fonte de vendas não está disponível.')
  })

  it('exercises persistence adapters through the analytics module boundary', async () => {
    const fixture = await AnalyticsModuleFixture.register({
      auth: new BetterAuthFixture(),
    })
    const establishmentId = '60000000-0000-0000-0000-000000000001'

    try {
      await fixture.resetDatabase()
      const establishments = fixture.app.get<EstablishmentsRepository>(
        IDENTITY_REPOSITORIES.establishments,
      )
      await establishments.add({
        id: establishmentId,
        name: 'Analytics Fixture',
        status: EstablishmentStatus.Active,
        timeZone: EstablishmentTimezone.SaoPaulo,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01'),
      })

      const products = fixture.app.get<ProductsRepository>(MRP_REPOSITORIES.products)
      const product = await products.add({
        establishmentId,
        name: 'Morango',
        unit: ProductUnit.Unit,
        categories: [ProductCategory.Ingredient],
        stockControl: ProductStockControl.Single,
        status: ProductStatus.Active,
        idealStock: 5,
      })
      const ingredient = await products.add({
        establishmentId,
        name: 'Leite',
        unit: ProductUnit.Unit,
        categories: [ProductCategory.Ingredient],
        stockControl: ProductStockControl.Single,
        status: ProductStatus.Active,
      })
      const recipes = fixture.app.get<RecipesRepository>(MRP_REPOSITORIES.recipes)
      const recipe = await recipes.add({
        establishmentId,
        productId: product.id,
        yieldQuantity: 4,
      })
      const recipeIngredients = fixture.app.get<RecipeIngredientsRepository>(
        MRP_REPOSITORIES.recipeIngredients,
      )
      await recipeIngredients.add({
        establishmentId,
        recipeId: recipe.id,
        ingredientProductId: ingredient.id,
        quantity: 2,
      })
      const balances = fixture.app.get<StockBalancesRepository>(
        MRP_REPOSITORIES.stockBalances,
      )
      await balances.initialize(product.id)
      await balances.initialize(ingredient.id)
      await balances.add({ productId: product.id }, 2)
      await balances.add({ productId: ingredient.id }, 8)
      const stockFacts = fixture.app.get(ANALYTICS_PROVIDERS.stockFacts)
      await expect(stockFacts.list(establishmentId)).resolves.toHaveLength(1)
    } finally {
      await fixture.close()
    }
  })

  describe('authenticated routes', () => {
    const establishmentId = '60000000-0000-0000-0000-000000000011'
    const managerId = '60000000-0000-0000-0000-000000000012'
    const operatorId = '60000000-0000-0000-0000-000000000013'
    const managerToken = 'analytics-manager-token'
    const operatorToken = 'analytics-operator-token'
    const auth = new BetterAuthFixture()
    let fixture: AnalyticsModuleFixture

    beforeAll(async () => {
      fixture = await AnalyticsModuleFixture.register({ auth })
    })

    beforeEach(async () => {
      auth.clear()
      await fixture.resetDatabase()
      await fixture.seedAccounts({
        establishments: [EstablishmentFaker.fake({ id: establishmentId })],
        users: [
          UserFaker.fake({
            id: managerId,
            establishmentId,
            email: 'analytics.manager@example.com',
            profile: UserProfile.Manager,
            status: UserStatus.Active,
          }),
          UserFaker.fake({
            id: operatorId,
            establishmentId,
            email: 'analytics.operator@example.com',
            profile: UserProfile.Operator,
            status: UserStatus.Active,
          }),
        ],
        registrationAttempts: [],
      })
    })

    afterAll(async () => fixture?.close())

    async function callDashboardEndpoints() {
      const sales = await request(fixture.app.getHttpServer())
        .get('/analytics/sales?period=last-30-days')
        .set('Cookie', auth.cookieFor())
      const stock = await request(fixture.app.getHttpServer())
        .get('/analytics/stock-attention')
        .set('Cookie', auth.cookieFor())

      return { sales, stock }
    }

    it('serves both dashboard endpoints to a Manager while the trial runs', async () => {
      auth.setUser(managerToken, {
        id: managerId,
        email: 'analytics.manager@example.com',
      })

      const { sales, stock } = await callDashboardEndpoints()

      expect(sales.status).toBe(200)
      expect(sales.body).toHaveProperty('summary')
      expect(sales.body.summary).toHaveProperty('netSalesCents')
      expect(stock.status).toBe(200)
      expect(stock.body.items).toEqual(expect.any(Array))
    })

    it('refuses both dashboard endpoints to a Manager without a subscription', async () => {
      auth.setUser(managerToken, {
        id: managerId,
        email: 'analytics.manager@example.com',
      })
      await fixture.subscriptions.removeAll()

      const { sales, stock } = await callDashboardEndpoints()

      expect(sales.status).toBe(402)
      expect(stock.status).toBe(402)
    })

    it('refuses both dashboard endpoints once the trial has ended', async () => {
      auth.setUser(managerToken, {
        id: managerId,
        email: 'analytics.manager@example.com',
      })
      await fixture.subscriptions.replace(establishmentId, {
        trialEndsAt: new Date(Date.now() - 60_000),
      })

      const { sales, stock } = await callDashboardEndpoints()

      expect(sales.status).toBe(402)
      expect(stock.status).toBe(402)
    })

    it.each([
      ['2026-07-16T02:59:59.999Z', 200],
      ['2026-07-16T03:00:00.000Z', 402],
    ])('answers a cancelled cycle read at %s with %i', async (now, status) => {
      auth.setUser(managerToken, {
        id: managerId,
        email: 'analytics.manager@example.com',
      })
      await fixture.subscriptions.replace(establishmentId, {
        status: SubscriptionStatus.CancellationScheduled,
        cancellationScheduledAt: new Date('2026-07-16T03:00:00.000Z'),
      })
      const clock = vi
        .spyOn(fixture.app.get(ClockProvider), 'now')
        .mockReturnValue(new Date(now))

      try {
        const { sales, stock } = await callDashboardEndpoints()

        expect(sales.status).toBe(status)
        expect(stock.status).toBe(status)
      } finally {
        clock.mockRestore()
      }
    })

    it('refuses the dashboard when the subscription is blocked', async () => {
      auth.setUser(managerToken, {
        id: managerId,
        email: 'analytics.manager@example.com',
      })
      const { subscriptions } = fixture
      await subscriptions.replace(establishmentId, {
        status: SubscriptionStatus.Blocked,
        providerSubscriptionId: 'analytics-blocked-subscription',
      })
      const subscription = await subscriptions.findByEstablishmentId(establishmentId)

      expect(subscription).toMatchObject({ status: SubscriptionStatus.Blocked })
      await expect(
        subscriptions.findById('60000000-0000-0000-0000-000000000099'),
      ).resolves.toBeUndefined()
      await expect(
        subscriptions.findByProviderSubscriptionId('analytics-blocked-subscription'),
      ).resolves.toMatchObject({ id: subscription?.id })
      await expect(subscriptions.findById(subscription?.id ?? '')).resolves.toMatchObject(
        { id: subscription?.id },
      )
      await expect(
        subscriptions.replace(establishmentId, { status: SubscriptionStatus.Blocked }),
      ).resolves.toMatchObject({ status: SubscriptionStatus.Blocked })
      await expect(
        subscriptions.replace('60000000-0000-0000-0000-000000000098', {}),
      ).rejects.toThrow('A assinatura não foi encontrada.')
      await expect(
        subscriptions.add({
          establishmentId,
          planCode: BillingPlanCode.Complete,
          status: SubscriptionStatus.Blocked,
        }),
      ).rejects.toThrow('A operação no banco de dados entrou em conflito.')

      const access = await request(fixture.app.getHttpServer())
        .get('/subscriptions/access')
        .set('Cookie', auth.cookieFor())
      const { sales, stock } = await callDashboardEndpoints()

      expect(access.body).toEqual({ level: 'restricted', status: 'blocked' })
      expect(sales.status).toBe(402)
      expect(stock.status).toBe(402)
    })

    it('returns unavailable when the establishment context is missing', async () => {
      auth.setUser(managerToken, {
        id: managerId,
        email: 'analytics.manager@example.com',
      })
      const establishments = fixture.app.get<EstablishmentsRepository>(
        IDENTITY_REPOSITORIES.establishments,
      )
      vi.spyOn(establishments, 'findById').mockResolvedValueOnce(undefined)

      const response = await request(fixture.app.getHttpServer())
        .get('/analytics/stock-attention')
        .set('Cookie', auth.cookieFor())

      expect(response.status).toBe(503)
      expect(response.body).toMatchObject({ title: 'Serviço Indisponível' })
    })

    it('returns unavailable when establishment context lookup fails', async () => {
      auth.setUser(managerToken, {
        id: managerId,
        email: 'analytics.manager@example.com',
      })
      const establishments = fixture.app.get<EstablishmentsRepository>(
        IDENTITY_REPOSITORIES.establishments,
      )
      vi.spyOn(establishments, 'findById').mockRejectedValueOnce(
        new Error('identity database offline'),
      )

      const response = await request(fixture.app.getHttpServer())
        .get('/analytics/stock-attention')
        .set('Cookie', auth.cookieFor())

      expect(response.status).toBe(503)
      expect(response.body).toMatchObject({ title: 'Serviço Indisponível' })
    })

    it('continues to restrict dashboard analytics to Managers', async () => {
      auth.setUser(operatorToken, {
        id: operatorId,
        email: 'analytics.operator@example.com',
      })

      const sales = await request(fixture.app.getHttpServer())
        .get('/analytics/sales?period=last-30-days')
        .set('Cookie', auth.cookieFor())
      const stock = await request(fixture.app.getHttpServer())
        .get('/analytics/stock-attention')
        .set('Cookie', auth.cookieFor())

      expect(sales.status).toBe(403)
      expect(stock.status).toBe(403)
    })

    it('answers an Operator 403, never 402, when the shop is blocked', async () => {
      auth.setUser(operatorToken, {
        id: operatorId,
        email: 'analytics.operator@example.com',
      })
      await fixture.subscriptions.replace(establishmentId, {
        status: SubscriptionStatus.Blocked,
      })

      const { sales, stock } = await callDashboardEndpoints()

      expect(sales.status).toBe(403)
      expect(stock.status).toBe(403)
    })

    it('answers an Operator 403, never 402, when the shop has no subscription', async () => {
      auth.setUser(operatorToken, {
        id: operatorId,
        email: 'analytics.operator@example.com',
      })
      await fixture.subscriptions.removeAll()

      const { sales, stock } = await callDashboardEndpoints()

      expect(sales.status).toBe(403)
      expect(stock.status).toBe(403)
    })

    describe('reconciliation', () => {
      const otherEstablishmentId = '60000000-0000-0000-0000-000000000021'
      const otherManagerId = '60000000-0000-0000-0000-000000000022'
      const now = new Date('2026-09-13T12:00:00.000Z')
      const lostTotal = 7
      let cleanups: (() => unknown)[]

      beforeEach(async () => {
        cleanups = []
        await fixture.seedAccounts({
          establishments: [EstablishmentFaker.fake({ id: otherEstablishmentId })],
          users: [
            UserFaker.fake({
              id: otherManagerId,
              establishmentId: otherEstablishmentId,
              email: 'analytics.other@example.com',
              profile: UserProfile.Manager,
              status: UserStatus.Active,
            }),
          ],
          registrationAttempts: [],
        })
        setNow(now)
        signInManager()
      })

      afterEach(async () => {
        for (const cleanup of cleanups.reverse()) await cleanup()
      })

      function signInManager() {
        auth.setUser(managerToken, {
          id: managerId,
          email: 'analytics.manager@example.com',
        })
      }

      function signInOtherManager() {
        auth.setUser('analytics-other-token', {
          id: otherManagerId,
          email: 'analytics.other@example.com',
        })
      }

      function setNow(value: Date) {
        const clock = vi
          .spyOn(fixture.app.get(ClockProvider), 'now')
          .mockReturnValue(value)
        cleanups.push(() => clock.mockRestore())
      }

      function fakeOrder(
        total: number,
        createdAt: Date,
        overrides: Partial<ReturnType<typeof OrderFaker.fake>> = {},
      ) {
        const order = OrderFaker.fake({
          establishmentId,
          subtotal: total,
          total,
          createdAt,
          ...overrides,
        })
        return { ...order, paymentMethod: OrderPaymentMethod.Pix }
      }

      async function cancelOrder(
        { idempotencyKey }: ReturnType<typeof fakeOrder>,
        canceledAt: Date,
      ) {
        const stored = await fixture.orders.findByIdempotencyKey(
          establishmentId,
          idempotencyKey,
        )
        await fixture.orders.cancel(establishmentId, stored?.id ?? '', {
          canceledAt,
          canceledBy: managerId,
          canceledByName: 'Manager',
          outcomes: [],
        })
      }

      // Correct code cannot produce a mismatch, so the real provider is wrapped to lose the
      // orders of one known total on their way to the calculation. Everything else stays real.
      function loseOrders() {
        const provider = fixture.app.get<AnalyticsSalesFactsProvider>(
          ANALYTICS_PROVIDERS.salesFacts,
        )
        const forEachBatch = provider.forEachBatch.bind(provider)
        const wrapper = vi
          .spyOn(provider, 'forEachBatch')
          .mockImplementation((input, consume) =>
            forEachBatch(input, (facts) =>
              consume(facts.filter(({ totalCents }) => totalCents !== lostTotal * 100)),
            ),
          )
        cleanups.push(() => wrapper.mockRestore())
      }

      function watchErrorLog() {
        const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {})
        cleanups.push(() => log.mockRestore())
        return log
      }

      function loadSales(period = 'today') {
        return request(fixture.app.getHttpServer())
          .get(`/analytics/sales?period=${period}`)
          .set('Cookie', auth.cookieFor())
      }

      function minutesBefore(minutes: number) {
        return new Date(now.getTime() - minutes * 60_000)
      }

      it('projects the stored orders of each period and records nothing', async () => {
        const channelId = '60000000-0000-0000-0000-000000000031'
        function lineOf(allocatedNetSalesCents: number, cogsCents: number) {
          const [line] = OrderFaker.fake().lines
          return [{ ...line, allocatedNetSalesCents, cogsCents }]
        }
        const canceled = fakeOrder(9, minutesBefore(60))
        await fixture.seedSales({
          orders: [
            canceled,
            fakeOrder(10, new Date('2026-09-12T12:00:00.000Z'), {
              lines: lineOf(1000, 320),
            }),
            fakeOrder(1, new Date('2026-09-13T02:59:59.999Z')),
            fakeOrder(12.5, new Date('2026-09-13T03:00:00.000Z'), {
              lines: lineOf(1250, 400),
              channel: { channelId, name: 'Removed', percentage: 10 },
            }),
            fakeOrder(20.1, new Date('2026-09-14T02:59:59.999Z')),
            fakeOrder(40, new Date('2026-09-14T03:00:00.000Z')),
            fakeOrder(80, minutesBefore(1), { establishmentId: otherEstablishmentId }),
          ],
        })

        await cancelOrder(canceled, minutesBefore(30))

        const today = await loadSales()

        expect(today.status).toBe(200)
        expect(today.body.selected.timeZone).toBe('America/Sao_Paulo')
        expect(today.body.summary).toMatchObject({ netSalesCents: 3260, validOrders: 2 })
        expect(today.body.cancellations).toEqual({ count: 1, valueCents: 900 })
        expect(today.body.channels).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ snapshotId: channelId, currentId: null }),
          ]),
        )
        for (const period of ['last-7-days', 'last-30-days', 'last-90-days']) {
          const { status, body } = await loadSales(period)
          expect(status).toBe(200)
          expect(body.summary).toMatchObject({ netSalesCents: 4360, validOrders: 4 })
        }
        await expect(
          fixture.reconciliationFailures.findMany(establishmentId),
        ).resolves.toEqual([])
      })

      it('projects every line of a stored order with its product, cost and channel', async () => {
        const channelId = '60000000-0000-0000-0000-000000000031'
        const vanillaId = '60000000-0000-0000-0000-000000000041'
        const mangoId = '60000000-0000-0000-0000-000000000042'
        const [line] = OrderFaker.fake().lines
        function lineOf(productId: string, name: string, overrides: object) {
          return { ...line, product: { ...line.product, productId, name }, ...overrides }
        }
        await fixture.seedSales({
          orders: [
            fakeOrder(30, minutesBefore(10), {
              channel: { channelId, name: 'Delivery', percentage: 10 },
              lines: [
                lineOf(vanillaId, 'Vanilla', {
                  quantity: 2,
                  allocatedNetSalesCents: 1800,
                  cogsCents: 450,
                }),
                lineOf(mangoId, 'Mango', {
                  quantity: 3,
                  allocatedNetSalesCents: 1200,
                  cogsCents: null,
                }),
              ],
            }),
            fakeOrder(10, minutesBefore(5), {
              lines: [
                lineOf(vanillaId, 'Vanilla', {
                  quantity: 1,
                  allocatedNetSalesCents: 1000,
                  cogsCents: 250,
                }),
              ],
            }),
          ],
        })

        const { status, body } = await loadSales()

        expect(status).toBe(200)
        expect(body.products.byNetSales).toEqual([
          {
            productSnapshotId: vanillaId,
            name: 'Vanilla',
            currentProductId: null,
            netSalesCents: 2800,
            quantity: 3,
            cogsCents: 700,
            marginPercentage: 75,
            coveragePercentage: 100,
          },
          {
            productSnapshotId: mangoId,
            name: 'Mango',
            currentProductId: null,
            netSalesCents: 1200,
            quantity: 3,
            cogsCents: 0,
            marginPercentage: null,
            coveragePercentage: 0,
          },
        ])
        expect(body.margin.affectedProducts).toEqual([
          { name: 'Mango', currentProductId: null },
        ])
        expect(body.channels).toEqual([
          expect.objectContaining({
            snapshotId: channelId,
            name: 'Delivery',
            netSalesCents: 3000,
            validOrders: 1,
          }),
          expect.objectContaining({
            snapshotId: null,
            name: 'Sem canal',
            netSalesCents: 1000,
            validOrders: 1,
          }),
        ])
      })

      it('records nothing for a shop without orders', async () => {
        const { status, body } = await loadSales()

        expect(status).toBe(200)
        expect(body.summary).toMatchObject({ netSalesCents: 0, validOrders: 0 })
        await expect(
          fixture.reconciliationFailures.findMany(establishmentId),
        ).resolves.toEqual([])
      })

      it('compares margins and resolves the current channel from stored orders', async () => {
        const channels = fixture.app.get<SalesChannelsRepository>(
          PDV_REPOSITORIES.salesChannels,
        )
        await fixture.seedSales({
          salesChannels: [
            SalesChannelFaker.fake({ establishmentId, name: 'Delivery' }),
            SalesChannelFaker.fake({
              establishmentId: otherEstablishmentId,
              name: 'Foreign',
            }),
          ],
        })
        const [own] = await channels.findMany(establishmentId)
        const [foreign] = await channels.findMany(otherEstablishmentId)
        const [line] = OrderFaker.fake().lines
        function orderFrom(channel: typeof own, total: number) {
          return fakeOrder(total, minutesBefore(5), {
            lines: [{ ...line, allocatedNetSalesCents: total * 100, cogsCents: 400 }],
            channel: { channelId: channel.id, name: channel.name, percentage: 10 },
          })
        }

        await fixture.seedSales({
          orders: [
            fakeOrder(10, new Date('2026-09-12T12:00:00.000Z'), {
              lines: [{ ...line, allocatedNetSalesCents: 1000, cogsCents: 320 }],
            }),
            orderFrom(own, 12),
            orderFrom(foreign, 5),
          ],
        })

        const { body } = await loadSales()

        expect(body.margin.comparison).toEqual({
          absolute: 220,
          percentage: expect.closeTo((220 / 680) * 100),
        })
        expect(body.channels).toEqual([
          expect.objectContaining({ snapshotId: own.id, currentId: own.id }),
          expect.objectContaining({ snapshotId: foreign.id, currentId: null }),
        ])
      })

      it('records a lost order once per period and local day, for its shop only', async () => {
        await fixture.seedSales({
          orders: [
            fakeOrder(10, minutesBefore(30)),
            fakeOrder(lostTotal, minutesBefore(20)),
            fakeOrder(50, minutesBefore(20), { establishmentId: otherEstablishmentId }),
          ],
        })
        loseOrders()
        const later = new Date(now.getTime() + 60_000)
        const nextDay = new Date(now.getTime() + 24 * 60 * 60_000)

        const { status, body } = await loadSales()
        const [first] = await fixture.reconciliationFailures.findMany(establishmentId)

        expect(status).toBe(200)
        expect(body.summary).toMatchObject({ netSalesCents: 1000, validOrders: 1 })
        expect(first).toEqual({
          id: expect.any(String),
          establishmentId,
          period: 'today',
          localDate: '2026-09-13',
          periodStartAt: new Date('2026-09-13T03:00:00.000Z'),
          periodEndAt: new Date('2026-09-14T03:00:00.000Z'),
          kind: 'summary',
          expectedNetSalesCents: 1700,
          actualNetSalesCents: 1000,
          expectedValidOrders: 2,
          actualValidOrders: 1,
          occurrences: 1,
          firstDetectedAt: now,
          lastDetectedAt: now,
        })

        await fixture.seedSales({ orders: [fakeOrder(3, minutesBefore(1))] })
        setNow(later)
        await loadSales()
        const repeated = await fixture.reconciliationFailures.findMany(establishmentId)

        expect(repeated).toEqual([
          {
            ...first,
            expectedNetSalesCents: 2000,
            actualNetSalesCents: 1300,
            expectedValidOrders: 3,
            actualValidOrders: 2,
            occurrences: 2,
            lastDetectedAt: later,
          },
        ])

        await loadSales('last-7-days')
        setNow(nextDay)
        await loadSales('last-7-days')
        const failures = await fixture.reconciliationFailures.findMany(establishmentId)

        expect(
          failures.map(({ period, localDate, occurrences }) => [
            period,
            localDate,
            occurrences,
          ]),
        ).toEqual([
          ['today', '2026-09-13', 2],
          ['last-7-days', '2026-09-13', 1],
          ['last-7-days', '2026-09-14', 1],
        ])

        signInOtherManager()
        const other = await loadSales('last-7-days')

        expect(other.body.summary).toMatchObject({ netSalesCents: 5000, validOrders: 1 })
        await expect(
          fixture.reconciliationFailures.findMany(otherEstablishmentId),
        ).resolves.toEqual([])
      })

      it('counts every occurrence of simultaneous loads', async () => {
        await fixture.seedSales({ orders: [fakeOrder(lostTotal, minutesBefore(20))] })
        loseOrders()

        const responses = await Promise.all(Array.from({ length: 5 }, () => loadSales()))

        expect(responses.map(({ status }) => status)).toEqual([200, 200, 200, 200, 200])
        await expect(
          fixture.reconciliationFailures.findMany(establishmentId),
        ).resolves.toEqual([expect.objectContaining({ occurrences: 5 })])
      })

      it('answers the same body when PostgreSQL rejects the recording', async () => {
        await fixture.seedSales({
          orders: [
            fakeOrder(10, minutesBefore(30)),
            fakeOrder(lostTotal, minutesBefore(20)),
          ],
        })
        loseOrders()
        const restoreRecording = await fixture.rejectReconciliationFailures()
        cleanups.push(restoreRecording)
        const log = watchErrorLog()

        const rejected = await loadSales()

        expect(rejected.status).toBe(200)
        await expect(
          fixture.reconciliationFailures.findMany(establishmentId),
        ).resolves.toEqual([])
        expect(log.mock.calls).toEqual([
          ['Analytics reconciliation recording failed: DrizzleQueryError'],
        ])

        await restoreRecording()
        const recorded = await loadSales()

        expect(rejected.body).toEqual(recorded.body)
        await expect(
          fixture.reconciliationFailures.findMany(establishmentId),
        ).resolves.toHaveLength(1)
      })

      it('answers every section when PostgreSQL rejects the comparison', async () => {
        // Each total fits numeric(18,2), but their sum in cents overflows bigint.
        const total = 9_000_000_000_000_000
        await fixture.seedSales({
          orders: Array.from({ length: 11 }, () => fakeOrder(total, minutesBefore(5))),
        })
        const log = watchErrorLog()

        const { status, body } = await loadSales()

        expect(status).toBe(200)
        expect(body.summary.validOrders).toBe(11)
        expect(body.evolution).toHaveLength(24)
        expect(body.channels).toHaveLength(1)
        expect(body.products.byNetSales).not.toHaveLength(0)
        expect(log.mock.calls).toEqual([
          ['Analytics reconciliation comparison failed: DrizzleQueryError'],
        ])
        await expect(
          fixture.reconciliationFailures.findMany(establishmentId),
        ).resolves.toEqual([])
      })

      it('keeps the public contract and records nothing for an Operator', async () => {
        await fixture.seedSales({ orders: [fakeOrder(lostTotal, minutesBefore(20))] })
        loseOrders()
        auth.setUser(operatorToken, {
          id: operatorId,
          email: 'analytics.operator@example.com',
        })

        const refused = await loadSales()

        expect(refused.status).toBe(403)
        await expect(
          fixture.reconciliationFailures.findMany(establishmentId),
        ).resolves.toEqual([])

        signInManager()
        const { body } = await loadSales()

        expect(Object.keys(body).sort()).toEqual([
          'cancellations',
          'channels',
          'comparison',
          'evolution',
          'margin',
          'period',
          'products',
          'selected',
          'summary',
          'updatedAt',
        ])
      })

      it('reads every order once when a period needs more than one batch', async () => {
        const [line] = OrderFaker.fake().lines
        const oldestLine = {
          ...line,
          quantity: 2,
          allocatedNetSalesCents: 100,
          cogsCents: 40,
        }
        // Groups of 30 orders share an instant, so the 500th and 501st orders tie.
        const orders = Array.from({ length: 505 }, (_, index) =>
          fakeOrder(1, minutesBefore(1 + Math.floor(index / 30)), { lines: [] }),
        )
        orders.push(fakeOrder(1, minutesBefore(30), { lines: [oldestLine] }))
        const canceled = fakeOrder(9, new Date('2026-08-01T12:00:00.000Z'))
        await fixture.seedSales({ orders: [...orders, canceled] })
        await cancelOrder(canceled, new Date('2026-09-13T03:30:00.000Z'))

        const { status, body } = await loadSales()

        expect(status).toBe(200)
        expect(body.summary).toMatchObject({ netSalesCents: 50600, validOrders: 506 })
        expect(body.cancellations).toEqual({ count: 1, valueCents: 900 })
        expect(body.products.byNetSales).toEqual([
          expect.objectContaining({
            productSnapshotId: line.product.productId,
            name: line.product.name,
            netSalesCents: 100,
            quantity: 2,
            cogsCents: 40,
          }),
        ])
        await expect(
          fixture.reconciliationFailures.findMany(establishmentId),
        ).resolves.toEqual([])
      })
    })
  })
})
