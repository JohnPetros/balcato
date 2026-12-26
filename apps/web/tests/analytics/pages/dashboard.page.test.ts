import type { Locator, Page } from '@playwright/test'

import { ROUTES } from '../../../src/constants/routes'
import { expect, test } from '../../playwright'
import { establishmentSettingsJson } from '../../fixtures/identity-data-fixtures'

const NOW = new Date('2026-09-13T13:00:00.000Z')
const UPDATED_TODAY = 'Atualizado hoje às 10:00'

function dashboardHeader(page: Page) {
  return page
    .locator('header')
    .filter({ has: page.getByRole('heading', { name: 'Dashboard', exact: true }) })
}

async function boxOf(locator: Locator) {
  await expect(locator).toBeVisible()
  const box = await locator.boundingBox()
  if (!box) throw new Error('The element has no box')
  return box
}

async function expectTopToBottom(...locators: Locator[]) {
  const tops: number[] = []
  for (const locator of locators) tops.push((await boxOf(locator)).y)
  expect(tops).toEqual([...tops].sort((first, second) => first - second))
  expect(new Set(tops).size).toBe(tops.length)
}

function dashboardCards(page: Page) {
  return {
    summary: page.getByRole('region', { name: 'Resumo de vendas' }),
    cancellations: page.getByText('2 cancelamentos no período'),
    stock: page.getByRole('heading', { name: 'Estoque agora' }),
    chart: page.getByRole('heading', { name: 'Evolução das vendas' }),
  }
}

test.describe('DashboardPage', () => {
  test('renders the Manager dashboard and changes the period', async ({
    page,
    identityFixture,
    analyticsFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await analyticsFixture.mock()
    await page.clock.setFixedTime(NOW)
    await page.setViewportSize({ width: 1481, height: 1232 })
    await page.goto(ROUTES.app)

    await expect(page).toHaveURL(ROUTES.app)
    await expect(
      page.getByRole('heading', { name: 'Dashboard', exact: true }),
    ).toBeVisible()
    await expect(page.getByText('15 de ago.–13 de set.', { exact: true })).toBeVisible()
    await expect(page.getByText(UPDATED_TODAY, { exact: true })).toBeVisible()
    await expect(page.getByText('R$ 1.250,00', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Estoque agora' })).toBeVisible()
    await expect(page.getByRole('listitem').locator('svg')).toHaveCount(1)
    await expect(page.getByText('R$ 720,00', { exact: true })).toBeVisible()
    await expect(page.getByText('60,0% de margem', { exact: true })).toBeVisible()
    await expect(page.getByText('+9,1%', { exact: true })).toBeVisible()
    await expect(page.getByText('Cobertura de custos 96%')).toBeVisible()
    await expect(
      page.getByText('8 unidades · margem 60% · cobertura de custos 68%', {
        exact: true,
      }),
    ).toBeVisible()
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

  test('sends a blocked Manager to the blocked Dashboard page', async ({
    page,
    identityFixture,
    billingFixture,
    analyticsFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await analyticsFixture.mock()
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
    analyticsFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await analyticsFixture.mock()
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
    analyticsFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await analyticsFixture.mock()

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

  test.describe('update time', () => {
    test.use({ timezoneId: 'Asia/Tokyo' })

    test.beforeEach(async ({ page, identityFixture }) => {
      await identityFixture.mockManagerSession()
      await identityFixture.mockManagerAccount()
      await page.clock.setFixedTime(NOW)
    })

    test('claims no update until sales load, keeping the header height', async ({
      page,
      analyticsFixture,
    }) => {
      const firstLoad = analyticsFixture.holdReply()
      const retry = analyticsFixture.holdReply()
      let nextReply = firstLoad.reply
      await analyticsFixture.mock({ sales: () => nextReply })
      await page.goto(ROUTES.app)

      const header = dashboardHeader(page)
      const placeholder = header.locator('div[aria-hidden="true"]')
      const neverUpdated = header.getByText('Ainda não atualizado', { exact: true })
      const heights: number[] = []
      async function measure() {
        heights.push((await boxOf(header)).height)
      }

      expect(
        await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone),
      ).toBe('Asia/Tokyo')
      await expect(page.getByRole('status', { name: 'Carregando vendas' })).toHaveCount(1)
      await expect(placeholder).toHaveCount(1)
      await expect(header.getByText(/^Atualizado/)).toHaveCount(0)
      await expect(header.locator('svg')).toHaveCount(0)
      await measure()

      firstLoad.release(analyticsFixture.failure())
      await expect(neverUpdated).toBeVisible()
      await expect(header.locator('svg')).toHaveCount(0)
      await expect(placeholder).toHaveCount(0)
      await measure()

      nextReply = retry.reply
      await page
        .getByRole('alert')
        .filter({ hasText: 'Não foi possível carregar vendas.' })
        .getByRole('button', { name: 'Tentar novamente' })
        .click()
      await expect(placeholder).toHaveCount(1)
      await expect(neverUpdated).toHaveCount(0)
      await measure()

      retry.release(analyticsFixture.reply(analyticsFixture.salesAnalyticsJson()))
      await expect(header.getByText(UPDATED_TODAY, { exact: true })).toBeVisible()
      await expect(header.locator('svg')).toHaveCount(1)
      await expect(placeholder).toHaveCount(0)
      await measure()

      expect(new Set(heights).size).toBe(1)
    })

    test('keeps the last successful time when a refresh fails', async ({
      page,
      analyticsFixture,
    }) => {
      let nextReply = analyticsFixture.reply(analyticsFixture.salesAnalyticsJson())
      await analyticsFixture.mock({ sales: () => nextReply })
      await page.goto(ROUTES.app)
      const updatedToday = page.getByText(UPDATED_TODAY, { exact: true })
      await expect(updatedToday).toBeVisible()

      nextReply = analyticsFixture.failure()
      await page.getByRole('button', { name: 'Atualizar', exact: true }).click()

      await expect(page.getByText('Dados de vendas desatualizados.')).toBeVisible()
      await expect(updatedToday).toBeVisible()
    })

    test('gives each outdated warning the time of its own source', async ({
      page,
      analyticsFixture,
    }) => {
      let nextSales = analyticsFixture.reply(analyticsFixture.salesAnalyticsJson())
      let nextStock = analyticsFixture.reply({
        ...analyticsFixture.stockAttentionJson(),
        updatedAt: '2026-09-13T01:00:00.000Z',
      })
      await analyticsFixture.mock({ sales: () => nextSales, stock: () => nextStock })
      await page.setViewportSize({ width: 320, height: 720 })
      await page.goto(ROUTES.app)
      await expect(dashboardCards(page).stock).toBeVisible()

      nextSales = analyticsFixture.failure()
      nextStock = analyticsFixture.failure()
      await page.getByRole('button', { name: 'Atualizar', exact: true }).click()

      const warnings = page.getByRole('status').filter({ hasText: 'desatualizados' })
      await expect(warnings.getByRole('paragraph')).toHaveText([
        'Dados de vendas desatualizados. Última atualização bem-sucedida hoje às 10:00.',
        'Dados de estoque desatualizados. Última atualização bem-sucedida em 12 de set. às 22:00.',
      ])
      for (const retry of await warnings.getByRole('button').all()) {
        expect((await retry.boundingBox())?.height).toBeGreaterThanOrEqual(44)
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(320)
    })

    test('reads the stock time from the settings when sales never loaded', async ({
      page,
      analyticsFixture,
    }) => {
      await page.route(/\/establishments\/current(\?.*)?$/, async (route) => {
        if (!['fetch', 'xhr'].includes(route.request().resourceType())) {
          await route.fallback()
          return
        }

        await route.fulfill({
          contentType: 'application/json',
          status: 200,
          body: JSON.stringify(establishmentSettingsJson({ timeZone: 'America/Manaus' })),
        })
      })
      let nextStock = analyticsFixture.reply(analyticsFixture.stockAttentionJson())
      await analyticsFixture.mock({
        sales: analyticsFixture.failure,
        stock: () => nextStock,
      })
      await page.goto(ROUTES.app)
      await expect(dashboardCards(page).stock).toBeVisible()

      nextStock = analyticsFixture.failure()
      await page.getByRole('button', { name: 'Atualizar', exact: true }).click()

      await expect(
        page
          .getByRole('status')
          .filter({ hasText: 'Dados de estoque' })
          .getByRole('paragraph'),
      ).toHaveText(
        'Dados de estoque desatualizados. Última atualização bem-sucedida hoje às 09:00.',
      )
    })

    test('hides the previous time while a new period loads', async ({
      page,
      analyticsFixture,
    }) => {
      const lastSevenDays = analyticsFixture.holdReply()
      await analyticsFixture.mock({
        sales: (period) =>
          period === 'last-7-days'
            ? lastSevenDays.reply
            : analyticsFixture.reply(analyticsFixture.salesAnalyticsJson()),
      })
      await page.goto(ROUTES.app)
      const header = dashboardHeader(page)
      await expect(header.getByText(UPDATED_TODAY, { exact: true })).toBeVisible()

      await page.getByRole('button', { name: '7 dias' }).click()

      await expect(header.locator('div[aria-hidden="true"]')).toHaveCount(1)
      await expect(header.getByText(/^Atualizado/)).toHaveCount(0)

      lastSevenDays.release(analyticsFixture.reply(analyticsFixture.salesAnalyticsJson()))
      await expect(header.getByText(UPDATED_TODAY, { exact: true })).toBeVisible()
    })

    test('keeps the header height when an older update loads from 640 px up', async ({
      page,
      analyticsFixture,
    }) => {
      const firstLoad = analyticsFixture.holdReply()
      await analyticsFixture.mock({ sales: () => firstLoad.reply })
      await page.setViewportSize({ width: 640, height: 900 })
      await page.goto(ROUTES.app)

      const header = dashboardHeader(page)
      async function heightsByWidth() {
        const heights: number[] = []
        for (const width of [640, 768]) {
          await page.setViewportSize({ width, height: 900 })
          heights.push((await boxOf(header)).height)
        }
        return heights
      }

      await expect(header.locator('div[aria-hidden="true"]')).toHaveCount(1)
      const loadingHeights = await heightsByWidth()

      firstLoad.release(
        analyticsFixture.reply({
          ...analyticsFixture.salesAnalyticsJson(),
          updatedAt: '2026-09-13T01:00:00.000Z',
        }),
      )
      await expect(
        header.getByText('Atualizado em 12 de set. às 22:00', { exact: true }),
      ).toBeVisible()

      expect(await heightsByWidth()).toEqual(loadingHeights)
    })
  })

  test.describe('card order', () => {
    test.beforeEach(async ({ page, identityFixture }) => {
      await identityFixture.mockManagerSession()
      await identityFixture.mockManagerAccount()
      await page.setViewportSize({ width: 390, height: 844 })
    })

    test('shows stock before the sales chart only below 1024px', async ({
      page,
      analyticsFixture,
    }) => {
      await analyticsFixture.mock()
      await page.goto(ROUTES.app)
      const { summary, cancellations, stock, chart } = dashboardCards(page)

      for (const width of [390, 320, 1023]) {
        await page.setViewportSize({ width, height: 844 })
        await expectTopToBottom(summary, cancellations, stock, chart)
      }
      for (const width of [1024, 1481]) {
        await page.setViewportSize({ width, height: 1232 })
        await expectTopToBottom(summary, cancellations, chart, stock)
      }
    })

    test('keeps the stock placeholder before the chart placeholder', async ({
      page,
      analyticsFixture,
    }) => {
      const sales = analyticsFixture.holdReply()
      const stock = analyticsFixture.holdReply()
      await analyticsFixture.mock({
        sales: () => sales.reply,
        stock: () => stock.reply,
      })
      await page.goto(ROUTES.app)

      await expectTopToBottom(
        page.getByRole('status', { name: 'Carregando estoque' }),
        page.locator('section[aria-hidden="true"]').first(),
      )

      sales.release(analyticsFixture.reply(analyticsFixture.salesAnalyticsJson()))
      stock.release(analyticsFixture.reply(analyticsFixture.stockAttentionJson()))
    })

    test('keeps a stock failure before the sales chart', async ({
      page,
      analyticsFixture,
    }) => {
      await analyticsFixture.mock({ stock: analyticsFixture.failure })
      await page.goto(ROUTES.app)

      await expectTopToBottom(
        page.getByRole('alert').filter({ hasText: 'Não foi possível carregar estoque.' }),
        dashboardCards(page).chart,
      )
    })

    test('keeps outdated stock before the sales chart', async ({
      page,
      analyticsFixture,
    }) => {
      let nextReply = analyticsFixture.reply(analyticsFixture.stockAttentionJson())
      await analyticsFixture.mock({ stock: () => nextReply })
      await page.goto(ROUTES.app)
      const { stock, chart } = dashboardCards(page)
      await expect(stock).toBeVisible()

      nextReply = analyticsFixture.failure()
      await page.getByRole('button', { name: 'Atualizar', exact: true }).click()

      await expectTopToBottom(
        page.getByText('Dados de estoque desatualizados.'),
        stock,
        chart,
      )
    })

    test('keeps stock before the card of a period without sales', async ({
      page,
      analyticsFixture,
    }) => {
      const withoutSales = analyticsFixture.salesAnalyticsJson()
      withoutSales.summary.validOrders = 0
      await analyticsFixture.mock({ sales: () => analyticsFixture.reply(withoutSales) })
      await page.goto(ROUTES.app)

      await expectTopToBottom(
        dashboardCards(page).stock,
        page.getByRole('heading', { name: 'Ainda não há dados suficientes' }),
      )
    })
  })

  test.describe('sales channel links', () => {
    test.beforeEach(async ({ identityFixture, pdvFixture, analyticsFixture }) => {
      await identityFixture.mockManagerSession()
      await identityFixture.mockManagerAccount()
      await pdvFixture.mockSalesChannels()
      await analyticsFixture.mock({
        sales: () =>
          analyticsFixture.reply({
            ...analyticsFixture.salesAnalyticsJson(),
            channels: analyticsFixture.salesChannelRowsJson(),
          }),
      })
    })

    for (const activation of ['click', 'Enter'] as const) {
      test(`opens the unfiltered sales channel page with ${activation}`, async ({
        page,
      }) => {
        await page.goto(ROUTES.app)
        const link = page.getByRole('link', { name: 'Balcão', exact: true })

        if (activation === 'click') await link.click()
        else await link.press('Enter')

        await expect(page).toHaveURL(ROUTES.salesChannels)
      })
    }

    test('fits a long channel name at 320px with a visible focus outline', async ({
      page,
      analyticsFixture,
    }) => {
      await page.setViewportSize({ width: 320, height: 720 })
      await page.goto(ROUTES.app)
      const card = page.getByRole('region', { name: 'Canais de venda' })
      const link = card.getByRole('link', { name: analyticsFixture.longChannelName })

      await card.getByRole('link', { name: 'Ver canais de venda' }).focus()
      await page.keyboard.press('Tab')

      await expect(link).toBeFocused()
      await expect(link).toHaveCSS('outline-style', 'solid')
      await expect(link).toHaveCSS('outline-width', '2px')
      await expect(card.getByRole('link', { name: 'Delivery próprio' })).toHaveCount(0)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(320)
      const cardBox = await boxOf(card)
      const amountBox = await boxOf(card.getByText('R$ 500,00 · 40%'))
      expect(amountBox.x).toBeGreaterThanOrEqual(cardBox.x)
      expect(amountBox.x + amountBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width)
    })
  })
})
