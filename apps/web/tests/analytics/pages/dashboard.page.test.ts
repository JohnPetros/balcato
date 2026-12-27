import type { Page } from '@playwright/test'

import { ROUTES } from '../../../src/constants/routes'
import { expect, test } from '../../playwright'
import {
  coveredSalesAnalyticsJson,
  emptySalesAnalyticsJson,
  linkedSalesAnalyticsJson,
  linkedStockAttentionJson,
  mockAnalytics,
  type AnalyticsScenario,
} from '../../fixtures/analytics-module-fixture'
import {
  type AnalyticsTransportFixture,
  hideBrowserAutomationSignals,
} from '../../fixtures/analytics-transport-fixture'
import { establishmentSettingsJson } from '../../fixtures/identity-data-fixtures'

const EVENT_PROPERTIES = ['period', 'section', 'destination', 'source'] as const

function readDashboardEvents(fixture: AnalyticsTransportFixture) {
  return fixture
    .events()
    .filter(({ event }) => String(event).startsWith('dashboard_'))
    .map(({ event, properties }) => {
      const values = properties as Record<string, unknown>
      return Object.fromEntries([
        ['event', event],
        ...EVENT_PROPERTIES.filter((key) => key in values).map((key) => [
          key,
          values[key],
        ]),
      ])
    })
}

const CONTEXT_KEYS = [
  'event',
  'schema_version',
  'environment',
  'establishment_id',
  'role',
  'token',
  'distinct_id',
  '$is_identified',
  '$process_person_profile',
]
const COMMERCIAL_OR_ERROR_VALUES =
  /secret|secreta|product-|snapshot-|Chocolate|Brigadeiro|987654|123456|125000|manager@example\.com/i

function expectBoundedPayloads(fixture: AnalyticsTransportFixture) {
  const payloads = fixture
    .events()
    .filter(({ event }) => String(event).startsWith('dashboard_'))
    .map(({ properties }) => properties as Record<string, unknown>)
  expect(payloads.length).toBeGreaterThan(0)
  for (const payload of payloads) {
    const ownKeys = EVENT_PROPERTIES.filter((key) => key in payload)
    expect(Object.keys(payload).sort()).toEqual([...CONTEXT_KEYS, ...ownKeys].sort())
    expect(payload).toMatchObject({
      schema_version: 1,
      environment: 'stg',
      establishment_id: 'browser-establishment-id',
      role: 'manager',
      distinct_id: 'browser-manager-id',
    })
  }
  // Destination names such as `product_details` are contracted values, not identifiers.
  expect(JSON.stringify(payloads)).not.toMatch(COMMERCIAL_OR_ERROR_VALUES)
}

function countDashboardEvents(fixture: AnalyticsTransportFixture, eventName: string) {
  return readDashboardEvents(fixture).filter(({ event }) => event === eventName).length
}

async function openDashboard(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(ROUTES.app)
  await expect(
    page.getByRole('heading', { name: 'Dashboard', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Estoque agora' })).toBeVisible()
}

async function openAndCloseCoverageDetails(page: Page) {
  await page.getByRole('button', { name: 'Detalhes da cobertura' }).click()
  const dialog = page.getByRole('dialog', { name: 'Detalhes da cobertura de custos' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Fechar detalhes da cobertura' }).click()
  await expect(dialog).toBeHidden()
}

test.describe('DashboardPage', () => {
  test('renders the Manager dashboard and changes the period', async ({
    page,
    identityFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mockAnalytics(page)
    await page.setViewportSize({ width: 1481, height: 1232 })
    await page.goto(ROUTES.app)

    await expect(page).toHaveURL(ROUTES.app)
    await expect(
      page.getByRole('heading', { name: 'Dashboard', exact: true }),
    ).toBeVisible()
    await expect(page.getByText('15 de ago.–13 de set.', { exact: true })).toBeVisible()
    const updatedAt = await page.evaluate(() =>
      new Intl.DateTimeFormat('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date('2026-09-13T13:00:00.000Z')),
    )
    await expect(
      page.getByText(`Atualizado em ${updatedAt}`, { exact: true }),
    ).toBeVisible()
    await expect(page.getByText('R$ 1.250,00', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Estoque agora' })).toBeVisible()
    await expect(page.getByRole('listitem').locator('svg')).toHaveCount(1)
    await page.getByRole('button', { name: 'Detalhes da cobertura' }).click()
    const coverageDialog = page.getByRole('dialog', {
      name: 'Detalhes da cobertura de custos',
    })
    await expect(
      coverageDialog.getByText('Custo dos produtos vendidos (CMV)'),
    ).toBeVisible()
    await expect(coverageDialog.getByText('R$ 480,00')).toBeVisible()
    await coverageDialog
      .getByRole('button', { name: 'Fechar detalhes da cobertura' })
      .click()
    await page.getByRole('button', { name: 'Ver dados em tabela' }).click()
    const salesTableDialog = page.getByRole('dialog', {
      name: 'Dados da evolução das vendas',
    })
    await expect(salesTableDialog).toBeVisible()
    await expect(salesTableDialog.getByRole('table')).toBeVisible()
    await expect(salesTableDialog.getByText('13/09')).toBeVisible()
    await salesTableDialog.getByRole('button', { name: 'Fechar tabela' }).click()
    await expect(salesTableDialog).toBeHidden()
    await page.getByRole('button', { name: '7 dias' }).click()
    await expect(page.getByRole('button', { name: '7 dias' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('changes period, refreshes and opens details without a server function', async ({
    page,
    identityFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mockAnalytics(page)
    await openDashboard(page)
    await expect(page.getByText('R$ 1.250,00', { exact: true })).toBeVisible()

    const serverFunctionRequests: string[] = []
    const posthogRequests: string[] = []
    page.on('request', (request) => {
      if (new URL(request.url()).hostname === 'posthog.invalid') {
        posthogRequests.push(request.url())
      }
      if (request.url().includes('/_serverFn/')) {
        serverFunctionRequests.push(request.url())
      }
    })
    await page.getByRole('button', { name: '7 dias' }).click()
    await expect(page.getByRole('button', { name: '7 dias' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.getByRole('button', { name: 'Atualizar' }).click()
    await expect(page.getByRole('button', { name: 'Atualizar' })).toBeEnabled()
    await openAndCloseCoverageDetails(page)
    await page.waitForLoadState('networkidle')

    expect(serverFunctionRequests).toEqual([])
    if (process.env.BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE !== '1') {
      expect(posthogRequests).toEqual([])
    }
  })

  if (process.env.BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE === '1') {
    test.describe('product telemetry', () => {
      test.use({
        userAgent:
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36',
      })

      test.beforeEach(async ({ page, identityFixture }) => {
        await identityFixture.mockManagerSession()
        await identityFixture.mockManagerAccount()
        await page.addInitScript(hideBrowserAutomationSignals)
      })

      test('records period, refresh and coverage details with bounded values', async ({
        page,
        analyticsTransportFixture,
      }) => {
        await mockAnalytics(page, {
          sales: linkedSalesAnalyticsJson(),
          stock: linkedStockAttentionJson(),
        })
        await openDashboard(page)
        await expect
          .poll(() => readDashboardEvents(analyticsTransportFixture))
          .toEqual([{ event: 'dashboard_cost_coverage_missing', period: 'last-30-days' }])

        await page.getByRole('button', { name: '7 dias' }).click()
        await page.getByRole('button', { name: '7 dias' }).click()
        await expect
          .poll(() =>
            countDashboardEvents(
              analyticsTransportFixture,
              'dashboard_cost_coverage_missing',
            ),
          )
          .toBe(2)
        await page.getByRole('button', { name: 'Atualizar' }).click()
        await expect(page.getByRole('button', { name: 'Atualizar' })).toBeEnabled()
        await openAndCloseCoverageDetails(page)
        await openAndCloseCoverageDetails(page)

        await expect
          .poll(() => readDashboardEvents(analyticsTransportFixture))
          .toEqual([
            { event: 'dashboard_cost_coverage_missing', period: 'last-30-days' },
            { event: 'dashboard_period_changed', period: 'last-7-days' },
            { event: 'dashboard_cost_coverage_missing', period: 'last-7-days' },
            { event: 'dashboard_refreshed', period: 'last-7-days' },
            { event: 'dashboard_cost_coverage_opened', period: 'last-7-days' },
            { event: 'dashboard_cost_coverage_opened', period: 'last-7-days' },
          ])
        expectBoundedPayloads(analyticsTransportFixture)
      })

      test('records each analysis link and keeps its navigation', async ({
        page,
        analyticsTransportFixture,
      }) => {
        await mockAnalytics(page, {
          sales: linkedSalesAnalyticsJson(),
          stock: linkedStockAttentionJson(),
        })
        const links = [
          { name: 'Café secreto', url: /\/products\/product-secret/ },
          { name: 'Chocolate', url: /\/products\/product-1\/stock/ },
          { name: 'Brigadeiro', url: /\/products\/product-2\/recipe/ },
          { name: 'Ver canais de venda', url: /\/sales-channels/ },
        ]
        await openDashboard(page)
        await expect(page.getByRole('link', { name: 'Item removido' })).toHaveCount(0)

        for (const [index, link] of links.entries()) {
          await page.getByRole('link', { name: link.name }).press('Enter')
          await expect(page).toHaveURL(link.url)
          await expect
            .poll(() =>
              countDashboardEvents(
                analyticsTransportFixture,
                'dashboard_drill_down_selected',
              ),
            )
            .toBe(index + 1)
          await openDashboard(page)
        }
        await page.getByRole('button', { name: 'Detalhes da cobertura' }).click()
        await expect(page.getByRole('link', { name: 'Torta removida' })).toHaveCount(0)
        await page.getByRole('link', { name: 'Bolo secreto' }).click()
        await expect(page).toHaveURL(/\/products\/product-uncovered/)

        await expect
          .poll(() =>
            readDashboardEvents(analyticsTransportFixture).filter(
              ({ event }) => event === 'dashboard_drill_down_selected',
            ),
          )
          .toEqual(
            [
              ['product_ranking', 'product_details'],
              ['stock_attention', 'product_stock'],
              ['stock_attention', 'product_recipe'],
              ['sales_channels', 'sales_channels'],
              ['cost_coverage', 'product_details'],
            ].map(([section, destination]) => ({
              event: 'dashboard_drill_down_selected',
              section,
              destination,
            })),
          )
        expectBoundedPayloads(analyticsTransportFixture)
      })

      test('records a failed source once until it recovers', async ({
        page,
        analyticsTransportFixture,
      }) => {
        const scenario: AnalyticsScenario = {
          isSalesFailing: true,
          sales: coveredSalesAnalyticsJson(),
        }
        await mockAnalytics(page, scenario)
        await openDashboard(page)
        await expect(page.getByText('Não foi possível carregar vendas.')).toBeVisible()
        await page.getByRole('button', { name: 'Tentar novamente' }).click()

        scenario.isStockFailing = true
        await page.getByRole('button', { name: 'Atualizar' }).click()
        await expect(page.getByText('Dados de estoque desatualizados.')).toBeVisible()
        await expect(page.getByRole('button', { name: 'Atualizar' })).toBeEnabled()
        await page.getByRole('button', { name: 'Atualizar' }).click()
        await expect(page.getByRole('button', { name: 'Atualizar' })).toBeEnabled()
        const failures = () =>
          readDashboardEvents(analyticsTransportFixture).filter(
            ({ event }) => event !== 'dashboard_refreshed',
          )
        await expect.poll(failures).toEqual([
          { event: 'dashboard_source_unavailable', source: 'sales' },
          { event: 'dashboard_stale_data_presented', source: 'stock' },
        ])

        scenario.isStockFailing = false
        await page.getByRole('button', { name: 'Atualizar' }).click()
        await expect(page.getByText('Dados de estoque desatualizados.')).toBeHidden()
        scenario.isStockFailing = true
        await page.getByRole('button', { name: 'Atualizar' }).click()
        await expect(page.getByText('Dados de estoque desatualizados.')).toBeVisible()

        await expect.poll(failures).toEqual([
          { event: 'dashboard_source_unavailable', source: 'sales' },
          { event: 'dashboard_stale_data_presented', source: 'stock' },
          { event: 'dashboard_stale_data_presented', source: 'stock' },
        ])
        // Four refreshes; the section retry added none.
        expect(
          countDashboardEvents(analyticsTransportFixture, 'dashboard_refreshed'),
        ).toBe(4)
        expectBoundedPayloads(analyticsTransportFixture)
      })

      test('counts a sales recovery seen only on another period', async ({
        page,
        analyticsTransportFixture,
      }) => {
        const scenario: AnalyticsScenario = { isSalesFailing: true }
        await mockAnalytics(page, scenario)
        await page.route('**/analytics/sales?period=last-7-days', async (route) => {
          await new Promise((resolve) => setTimeout(resolve, 1000))
          await route.fulfill({
            contentType: 'application/json',
            status: 200,
            body: JSON.stringify(coveredSalesAnalyticsJson()),
          })
        })
        await openDashboard(page)
        const failure = page.getByText('Não foi possível carregar vendas.')
        await expect(failure).toBeVisible()

        const recovery = page.waitForResponse('**/analytics/sales?period=last-7-days')
        await page.getByRole('button', { name: '7 dias' }).click()
        await page.getByRole('button', { name: '30 dias' }).click()
        await recovery

        await expect(failure).toBeVisible()
        await expect
          .poll(() =>
            countDashboardEvents(
              analyticsTransportFixture,
              'dashboard_source_unavailable',
            ),
          )
          .toBe(2)
      })

      test('records missing cost coverage once per period', async ({
        page,
        analyticsTransportFixture,
      }) => {
        const covered = coveredSalesAnalyticsJson()
        await mockAnalytics(page, {
          salesByPeriod: {
            'last-7-days': {
              ...covered,
              summary: { ...covered.summary, netSalesCents: 70000 },
            },
            'last-90-days': emptySalesAnalyticsJson(),
          },
        })
        await openDashboard(page)
        for (const [name, netSales] of [
          ['7 dias', 'R$ 700,00'],
          ['90 dias', 'R$ 0,00'],
          ['30 dias', 'R$ 1.250,00'],
          ['Hoje', 'R$ 1.250,00'],
        ]) {
          await page.getByRole('button', { name, exact: true }).click()
          await expect(page.getByText(netSales, { exact: true }).first()).toBeVisible()
        }

        await expect
          .poll(() =>
            readDashboardEvents(analyticsTransportFixture).filter(
              ({ event }) => event === 'dashboard_cost_coverage_missing',
            ),
          )
          .toEqual([
            { event: 'dashboard_cost_coverage_missing', period: 'last-30-days' },
            { event: 'dashboard_cost_coverage_missing', period: 'today' },
          ])
      })

      test('keeps the Dashboard working when PostHog requests fail', async ({
        page,
        analyticsTransportFixture: _analyticsTransportFixture,
      }) => {
        const pageErrors: string[] = []
        page.on('pageerror', (error) => pageErrors.push(error.message))
        let abortedRequests = 0
        await page.route(
          (url) => url.hostname === 'posthog.invalid',
          (route) => {
            abortedRequests += 1
            return route.abort()
          },
        )
        await mockAnalytics(page, { stock: linkedStockAttentionJson() })
        await openDashboard(page)
        await page.waitForLoadState('networkidle')
        const attemptsBeforeInteractions = abortedRequests

        await page.getByRole('button', { name: '7 dias' }).click()
        await page.getByRole('button', { name: 'Atualizar' }).click()
        await expect(page.getByRole('button', { name: 'Atualizar' })).toBeEnabled()
        await openAndCloseCoverageDetails(page)
        await expect(page.getByRole('alert')).toHaveCount(0)
        await page.getByRole('link', { name: 'Brigadeiro' }).click()

        await expect(page).toHaveURL(/\/products\/product-2\/recipe/)
        expect(abortedRequests).toBeGreaterThan(attemptsBeforeInteractions)
        expect(pageErrors).toEqual([])
      })
    })
  }

  test('sends a blocked Manager to the blocked Dashboard page', async ({
    page,
    identityFixture,
    billingFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mockAnalytics(page)
    await page.route(/\/establishments\/current(\?.*)?$/, async (route) => {
      if (!['fetch', 'xhr'].includes(route.request().resourceType())) {
        await route.fallback()
        return
      }

      await route.fulfill({
        contentType: 'application/json',
        status: 200,
        body: JSON.stringify(establishmentSettingsJson()),
      })
    })
    await billingFixture.mockBlockedAfterTrial()

    await page.goto(ROUTES.app)

    await expect(page).toHaveURL(/\/blocked-module\?.*module=analytics/)
    await expect(page).toHaveURL(/returnTo=%2Fdashboard/)
    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      'Dashboard está bloqueado',
    )
    await expect(page.getByRole('heading', { name: 'Estoque agora' })).toHaveCount(0)
  })

  test('redirects an anonymous visitor to login', async ({ page }) => {
    await page.goto(ROUTES.app)
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fdashboard$/)
  })

  test('redirects an Operator from Dashboard to New Sale', async ({
    page,
    identityFixture,
  }) => {
    await identityFixture.mockOperatorSession()
    await identityFixture.mockOperatorAccount()
    await page.goto(ROUTES.app)
    await expect(page).toHaveURL(/\/sales\/new\/?$/)
    await expect(page.getByRole('heading', { name: 'Nova venda' })).toBeVisible()
  })

  test('sends a blocked Operator to New Sale, blocked as PDV and not as the Dashboard', async ({
    page,
    identityFixture,
    billingFixture,
  }) => {
    await identityFixture.mockOperatorSession()
    await identityFixture.mockOperatorAccount()
    await billingFixture.mockBlockedAfterTrial()

    await page.goto(ROUTES.app)

    await expect(page).toHaveURL(/\/blocked-module\?module=pdv&returnTo=%2Fsales%2Fnew$/)
    await expect(page).not.toHaveURL(/module=analytics/)
  })

  test('keeps the unavailable-auth boundary on the protected dashboard', async ({
    page,
    identityFixture,
  }) => {
    await identityFixture.mockSessionUnavailable()
    await page.goto(ROUTES.app)

    await expect(page).toHaveURL(ROUTES.app)
    await expect(
      page.getByRole('heading', { name: 'Acesso temporariamente indisponível' }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Tentar novamente' })).toBeVisible()
  })

  test('keeps dashboard controls readable at a narrow viewport', async ({
    page,
    identityFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mockAnalytics(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(ROUTES.app)

    await expect(
      page.getByRole('heading', { name: 'Dashboard', exact: true }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Valor', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Qtd.', exact: true })).toBeVisible()
    await expect(
      page.getByRole('combobox', { name: 'Período do dashboard' }),
    ).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Buscar no Balcato' })).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390)
    await page.setViewportSize({ width: 320, height: 720 })
    await page.waitForFunction(() => document.documentElement.scrollWidth <= 320)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320)
  })

  test('refetches dashboard data after a page reload', async ({
    page,
    identityFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mockAnalytics(page)

    let salesRequests = 0
    let stockRequests = 0
    page.on('request', (request) => {
      if (request.url().includes('/analytics/sales?period=')) salesRequests += 1
      if (request.url().endsWith('/analytics/stock-attention')) stockRequests += 1
    })

    await page.goto(ROUTES.app)
    await expect(
      page.getByRole('heading', { name: 'Dashboard', exact: true }),
    ).toBeVisible()
    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Dashboard', exact: true }),
    ).toBeVisible()

    expect(salesRequests).toBeGreaterThanOrEqual(1)
    expect(stockRequests).toBeGreaterThanOrEqual(1)
  })
})
