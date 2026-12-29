import type { Locator, Page } from '@playwright/test'

import { expect, test } from '../../playwright'
import {
  type AnalyticsTransportFixture,
  hideBrowserAutomationSignals,
  readWorkflowEvents,
} from '../../fixtures/analytics-transport-fixture'
import type { IdentityModuleFixture } from '../../fixtures/identity-module-fixture'
import {
  type PdvFixture,
  type PdvResaleProductJson,
  salePackagingResponse,
} from '../../fixtures/pdv-module-fixture'

const PRODUCT_ID = 'product-portion'
const SIZE_ID = 'size-medium'
const INITIAL_PAGE_READY_TIMEOUT_MS = 30_000
const CART_STORAGE_KEY = 'balcato.pdv.new-sale-cart.browser-establishment-id'

const product = {
  productId: PRODUCT_ID,
  name: 'Taça de morango',
  kind: 'portion',
  stockControl: 'single',
  isActive: true,
  isAvailable: true,
  sizes: [
    {
      sizeId: SIZE_ID,
      name: 'Médio',
      quantity: 2,
      basePrice: 20,
      isActive: true,
      isAvailable: true,
      accompaniments: [],
    },
  ],
  salePackagings: [],
  resaleBrands: [],
}

const previewCart = {
  establishmentId: 'establishment-1',
  lines: [
    {
      accompanimentIds: [],
      kind: 'portion',
      productId: PRODUCT_ID,
      quantity: 1,
      sizeId: SIZE_ID,
      baseUnitPrice: 20,
      finalUnitPrice: 20,
      subtotal: 20,
      consumptions: [],
    },
  ],
  discounts: [],
  subtotal: 20,
  totalDiscount: 0,
  total: 20,
}

const resaleProduct = {
  productId: 'product-resale',
  name: 'Pote pronto',
  kind: 'resale',
  stockControl: 'by-brand',
  isActive: true,
  isAvailable: true,
  sizes: [],
  salePackagings: [],
  resaleBrands: [
    {
      brandId: 'brand-1',
      name: 'Marca Frooty',
      isActive: true,
      isAvailable: true,
      salePackagings: [salePackagingResponse('packaging-unit', 'Unidade', 1, 15)],
    },
  ],
}

const popsicleProduct: PdvResaleProductJson = {
  productId: 'product-popsicle',
  name: 'Picolé de morango',
  unit: 'un',
  kind: 'resale',
  stockControl: 'by-brand',
  isActive: true,
  isAvailable: true,
  sizes: [],
  salePackagings: [],
  resaleBrands: [
    {
      brandId: 'brand-kibon',
      name: 'Kibon',
      isActive: true,
      isAvailable: true,
      availableQuantity: 24,
      salePackagings: [
        salePackagingResponse('kibon-unit', 'Unidade', 1, 6),
        salePackagingResponse('kibon-box', 'Caixa com 12', 12, 60),
      ],
    },
    {
      brandId: 'brand-froneri',
      name: 'Froneri',
      isActive: true,
      isAvailable: false,
      availableQuantity: 0,
      salePackagings: [salePackagingResponse('froneri-unit', 'Unidade', 1, 5, false)],
    },
  ],
}

const waterProduct: PdvResaleProductJson = {
  productId: 'product-water',
  name: 'Água mineral',
  unit: 'un',
  kind: 'resale',
  stockControl: 'single',
  isActive: true,
  isAvailable: true,
  availableQuantity: 5,
  sizes: [],
  salePackagings: [
    salePackagingResponse('water-unit', 'Unidade', 1, 4),
    salePackagingResponse('water-pack', 'Pack 6', 6, 21, false),
  ],
  resaleBrands: [],
}

const REGISTERED_RESALE_BODY = {
  kind: 'registered',
  order: {
    id: 'order-registered-2',
    establishmentId: 'establishment-1',
    idempotencyKey: 'registration-key-2',
    sequenceNumber: 43,
    createdBy: 'manager-1',
    createdByName: 'Maria Manager',
    status: 'registered',
    lines: [
      {
        product: {
          productId: 'product-popsicle',
          name: 'Picolé de morango',
          kind: 'resale',
        },
        brand: { brandId: 'brand-kibon', name: 'Kibon' },
        salePackaging: {
          salePackagingId: 'kibon-unit',
          name: 'Unidade',
          quantity: 1,
        },
        accompaniments: [],
        quantity: 2,
        baseUnitPrice: 6,
        finalUnitPrice: 6,
        subtotal: 12,
        consumptions: [],
      },
    ],
    discounts: [],
    subtotal: 12,
    totalDiscount: 0,
    total: 12,
    paymentMethod: 'pix',
    createdAt: '2026-08-27T12:00:00.000Z',
  },
  replayed: false,
}

const REGISTERED_PIX_RESPONSE = {
  body: {
    kind: 'registered',
    order: {
      id: 'order-registered-1',
      establishmentId: 'establishment-1',
      idempotencyKey: 'registration-key-1',
      sequenceNumber: 42,
      createdBy: 'manager-1',
      createdByName: 'Maria Manager',
      status: 'registered',
      channel: {
        channelId: 'channel-balcao',
        name: 'Balcão',
        percentage: 0,
      },
      lines: [
        {
          product: {
            productId: PRODUCT_ID,
            name: 'Taça de morango',
            kind: 'portion',
          },
          size: { sizeId: SIZE_ID, name: 'Médio', quantity: 2 },
          brand: undefined,
          accompaniments: [],
          quantity: 1,
          baseUnitPrice: 20,
          finalUnitPrice: 20,
          subtotal: 20,
          consumptions: [],
        },
      ],
      discounts: [],
      subtotal: 20,
      totalDiscount: 0,
      total: 20,
      paymentMethod: 'pix',
      createdAt: '2026-08-27T12:00:00.000Z',
    },
    replayed: false,
  },
  heading: 'Pedido registrado',
  name: 'registered',
  status: 201,
  viewport: { width: 1481, height: 1050 },
} satisfies RegistrationMock

test.describe('NewSalePage', () => {
  for (const viewport of [
    { height: 1050, width: 1481, name: 'desktop' },
    { height: 844, width: 390, name: 'narrow' },
  ]) {
    test(`renders the catalog and preserves the preview request at ${viewport.name} viewport`, async ({
      page,
      identityFixture,
      pdvFixture,
    }) => {
      const consoleErrors: string[] = []
      const failedRequests: string[] = []
      const requests: { body: unknown; method: string; path: string }[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text())
      })
      page.on('requestfailed', (request) => {
        failedRequests.push(request.url())
      })

      await identityFixture.mockManagerSession()
      await identityFixture.mockManagerAccount()
      await pdvFixture.mockSalesChannels()
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.route('**/orders/catalog*', async (route) => {
        requests.push({
          body: undefined,
          method: route.request().method(),
          path: new URL(route.request().url()).pathname,
        })
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            items: [product],
            page: 1,
            pageSize: 20,
            total: 1,
            totalPages: 1,
          }),
          status: 200,
        })
      })
      await page.route('**/orders/preview*', async (route) => {
        requests.push({
          body: route.request().postDataJSON(),
          method: route.request().method(),
          path: new URL(route.request().url()).pathname,
        })
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ cart: previewCart, previewToken: 'preview-token' }),
          status: 200,
        })
      })

      await page.goto('/sales/new')
      await expect(page).toHaveURL(/\/sales\/new$/)
      await expect(page.getByRole('heading', { name: 'Nova venda' })).toBeVisible({
        timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
      })
      const addButton = page.getByRole('button', {
        name: 'Adicionar Taça de morango',
      })
      await expect(addButton).toBeVisible()
      await addButton.focus()
      await expect(addButton).toBeFocused()

      await addButton.click()
      const dialog = page.getByRole('dialog', { name: 'Taça de morango' })
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
      await expect(page.getByText('Taça de morango').last()).toBeVisible()
      await expect
        .poll(() =>
          requests.some(
            (request) =>
              request.method === 'POST' &&
              request.path === '/orders/preview' &&
              JSON.stringify(request.body) ===
                JSON.stringify({
                  lines: [
                    {
                      accompanimentIds: [],
                      kind: 'portion',
                      productId: PRODUCT_ID,
                      quantity: 1,
                      sizeId: SIZE_ID,
                    },
                  ],
                }),
          ),
        )
        .toBe(true)
      await expect(page.getByRole('main').getByText('R$ 20,00').last()).toBeVisible()

      expect(
        requests.some(
          (request) => request.method === 'GET' && request.path === '/orders/catalog',
        ),
      ).toBe(true)
      expect(consoleErrors).toEqual([])
      expect(failedRequests).toEqual([])
    })
  }

  for (const viewport of [
    { width: 1481, height: 1050, name: 'desktop' },
    { width: 390, height: 844, name: 'narrow' },
  ]) {
    test(`groups accompaniments by configured type through selection and cart at ${viewport.name} viewport`, async ({
      page,
      identityFixture,
      pdvFixture,
    }) => {
      const diagnostics: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') diagnostics.push(message.text())
      })
      page.on('requestfailed', (request) => diagnostics.push(request.url()))
      const accompaniments = [
        { accompanimentId: 'granola', name: 'Granola', type: 'Cobertura', basePrice: 2 },
        { accompanimentId: 'pacoca', name: 'Paçoca', type: 'Cobertura', basePrice: 2 },
        { accompanimentId: 'milk', name: 'Leite em pó', type: 'Extra', basePrice: 2 },
        { accompanimentId: 'banana', name: 'Banana', type: 'Extra', basePrice: 0 },
      ].map((item) => ({
        ...item,
        quantityPerPortion: 1,
        isActive: true,
        isAvailable: true,
      }))
      await identityFixture.mockManagerSession()
      await identityFixture.mockManagerAccount()
      await pdvFixture.mockSalesChannels()
      await page.setViewportSize(viewport)
      await page.route('**/orders/catalog*', (route) =>
        route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            items: [{ ...product, sizes: [{ ...product.sizes[0], accompaniments }] }],
            page: 1,
            pageSize: 20,
            total: 1,
            totalPages: 1,
          }),
        }),
      )
      const previewRequests: unknown[] = []
      await page.route('**/orders/preview*', (route) => {
        const body = route.request().postDataJSON()
        previewRequests.push(body)
        return route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            cart: {
              ...previewCart,
              lines: [{ ...previewCart.lines[0], ...body.lines[0] }],
            },
            previewToken: 'preview-token',
          }),
        })
      })
      await page.goto('/sales/new')
      await expect(page).toHaveURL(/\/sales\/new$/)
      const addProduct = page.getByRole('button', { name: 'Adicionar Taça de morango' })
      await addProduct.focus()
      await addProduct.press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Taça de morango' })
      const toppings = dialog.getByRole('group', { name: 'Cobertura', exact: true })
      const extras = dialog.getByRole('group', { name: 'Extra', exact: true })
      await expect(toppings.getByRole('checkbox')).toHaveCount(2)
      await expect(extras.getByRole('checkbox')).toHaveCount(2)
      await toppings.getByRole('checkbox', { name: 'Granola', exact: true }).check()
      await toppings.getByRole('checkbox', { name: 'Paçoca', exact: true }).check()
      await extras.getByRole('checkbox', { name: 'Leite em pó', exact: true }).check()
      const banana = extras.getByRole('checkbox', { name: 'Banana', exact: true })
      await expect(banana).toHaveAccessibleDescription('Grátis')
      await banana.focus()
      await banana.press('Space')
      await expect(banana).toBeChecked()
      await dialog.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
      const cart = page.getByRole('main')
      await expect(cart.getByText('Acompanhamentos', { exact: true })).toBeVisible()
      await expect(cart.getByRole('term')).toHaveText(['Cobertura', 'Extra'])
      await expect(cart.getByRole('definition')).toHaveText([
        'Granola · + R$ 2,00Paçoca · + R$ 2,00',
        'Leite em pó · + R$ 2,00Banana · R$ 0,00',
      ])
      await expect
        .poll(() => previewRequests)
        .toContainEqual({
          lines: [
            {
              accompanimentIds: ['granola', 'pacoca', 'milk', 'banana'],
              kind: 'portion',
              productId: PRODUCT_ID,
              quantity: 1,
              sizeId: SIZE_ID,
            },
          ],
        })
      await expect(
        page.evaluate(
          () =>
            document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).resolves.toBe(true)
      await cart.getByText('Acompanhamentos', { exact: true }).scrollIntoViewIfNeeded()
      expect(diagnostics).toEqual([])
    })
  }

  test('restores the in-progress cart and its payment method after reloading the sale route', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    await prepareSale(
      page,
      identityFixture,
      pdvFixture,
      { width: 1481, height: 1050 },
      undefined,
      false,
    )

    await page.getByRole('button', { name: 'Adicionar Taça de morango' }).click()
    await page
      .getByRole('dialog', { name: 'Taça de morango' })
      .getByRole('button', { name: 'Adicionar ao carrinho' })
      .click()
    await page.getByRole('radio', { name: 'Crédito' }).click()
    await expect(page.getByRole('button', { name: 'Registrar pedido' })).toBeEnabled({
      timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
    })
    await expect
      .poll(() =>
        page.evaluate((key) => window.localStorage.getItem(key), CART_STORAGE_KEY),
      )
      .toContain('"paymentMethod":"credit-card"')
    await page.reload()
    await expect(page.getByRole('button', { name: 'Registrar pedido' })).toBeEnabled({
      timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
    })
    await expect(page.getByRole('radio', { name: 'Crédito' })).toBeChecked()
    await expect(page.getByText('Taça de morango').last()).toBeVisible()
  })

  test('discards a cart saved in the previous storage format', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    await page.addInitScript(([key, cart]) => window.localStorage.setItem(key, cart), [
      CART_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        channelId: 'channel-delivery',
        lineInputs: [
          {
            accompanimentIds: [],
            kind: 'portion',
            productId: PRODUCT_ID,
            quantity: 1,
            sizeId: SIZE_ID,
          },
        ],
        products: [product],
      }),
    ] as const)

    await prepareSale(
      page,
      identityFixture,
      pdvFixture,
      { width: 1481, height: 1050 },
      undefined,
      false,
    )

    await expect(page.getByText('Seu pedido está vazio.')).toBeVisible({
      timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
    })
    await expect(page.getByRole('combobox', { name: 'Canal de venda' })).toContainText(
      'Sem canal',
    )
    for (const radio of await page.getByRole('radio').all()) {
      await expect(radio).not.toBeChecked()
    }
    await expect(page.getByText('Falta escolher a forma de pagamento.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Registrar pedido' })).toBeDisabled()
  })

  for (const viewport of [
    { height: 1050, width: 1481, name: 'desktop' },
    { height: 844, width: 390, name: 'narrow' },
  ]) {
    test(`selects a payment method with the keyboard in 44 px targets at ${viewport.name} viewport`, async ({
      page,
      identityFixture,
      pdvFixture,
    }) => {
      const consoleErrors: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text())
      })
      await prepareSale(
        page,
        identityFixture,
        pdvFixture,
        viewport,
        undefined,
        true,
        undefined,
        null,
      )

      const group = page.getByRole('radiogroup', { name: 'Forma de pagamento' })
      await group.scrollIntoViewIfNeeded()
      await expect(group.getByRole('radio')).toHaveCount(4)
      for (const radio of await group.getByRole('radio').all()) {
        const box = await radio.boundingBox()
        expect(box?.width).toBeGreaterThanOrEqual(44)
        expect(box?.height).toBeGreaterThanOrEqual(44)
        await expect(radio).not.toBeChecked()
      }

      await page.getByRole('combobox', { name: 'Canal de venda' }).focus()
      await page.keyboard.press('Tab')
      const pix = group.getByRole('radio', { name: 'Pix' })
      await expect(pix).toBeFocused()
      await page.keyboard.press('ArrowRight')
      const credit = group.getByRole('radio', { name: 'Crédito' })
      await expect(credit).toBeChecked()
      await expect(credit).toBeFocused()
      await expect(pix).not.toBeChecked()
      await page.keyboard.press('ArrowRight')
      await expect(group.getByRole('radio', { name: 'Débito' })).toBeChecked()
      await page.keyboard.press('ArrowLeft')
      await expect(credit).toBeChecked()
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', { name: /^Editar / })).toBeFocused()
      const hasHorizontalScroll = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(hasHorizontalScroll).toBe(false)
      expect(consoleErrors).toEqual([])
    })
  }

  test('blocks registration until a method is chosen and keeps it out of the preview', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    const previewBodies: unknown[] = []
    const registrationBodies: unknown[] = []
    await page.clock.install()
    page.on('request', (request) => {
      const { pathname } = new URL(request.url())
      if (request.method() !== 'POST') return
      if (pathname === '/orders/preview') previewBodies.push(request.postDataJSON())
      if (pathname === '/orders') registrationBodies.push(request.postDataJSON())
    })
    await prepareSale(
      page,
      identityFixture,
      pdvFixture,
      { width: 1481, height: 1050 },
      REGISTERED_PIX_RESPONSE,
      true,
      undefined,
      null,
    )

    const registerButton = page.getByRole('button', { name: 'Registrar pedido' })
    const reason = page.getByText('Falta escolher a forma de pagamento.')
    await expect(registerButton).toBeDisabled()
    await expect(
      page.getByText('Escolha como o cliente vai pagar para registrar o pedido.'),
    ).toBeVisible()
    await expect(reason).toBeVisible()
    await expect(registerButton).toHaveAttribute(
      'aria-describedby',
      (await reason.getAttribute('id')) ?? '',
    )
    const previewCount = previewBodies.length

    await page.getByRole('radio', { name: 'Débito' }).click()
    await page.getByRole('radio', { name: 'Crédito' }).click()
    await expect(registerButton).toBeEnabled()
    await expect(reason).toHaveCount(0)
    await expect(
      page.getByText('Escolha como o cliente vai pagar para registrar o pedido.'),
    ).toHaveCount(0)
    await page.clock.fastForward(1000)
    expect(previewBodies).toHaveLength(previewCount)
    for (const body of previewBodies) expect(body).not.toHaveProperty('paymentMethod')
    await expect(page.getByRole('main').getByText('R$ 20,00').last()).toBeVisible()

    await registerButton.click()
    const dialog = page.getByRole('dialog', { name: 'Registrar pedido?' })
    await expect(dialog).toContainText('Canal de venda')
    await expect(dialog).toContainText('Sem canal')
    await expect(dialog).toContainText('Forma de pagamento')
    await expect(dialog).toContainText('Cartão de crédito')
    await expect(dialog).toContainText('1 item · 1 unidade')
    await dialog.getByRole('button', { name: 'Registrar pedido' }).click()
    await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible()

    expect(registrationBodies).toHaveLength(1)
    expect(registrationBodies[0]).toMatchObject({
      idempotencyKey: expect.any(String),
      paymentMethod: 'credit-card',
      previewToken: 'preview-token',
    })
    expect(previewBodies).toHaveLength(previewCount)
    await expect(page.getByRole('main').getByText('Forma de pagamento')).toBeVisible()
    await expect(
      page.getByRole('main').getByRole('definition').filter({ hasText: 'Pix' }),
    ).toHaveCount(1)
  })

  test('clears the channel and method after a registration and keeps the channel on Limpar pedido', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    await prepareSale(
      page,
      identityFixture,
      pdvFixture,
      { width: 1481, height: 1050 },
      REGISTERED_PIX_RESPONSE,
    )
    const channelField = page.getByRole('combobox', { name: 'Canal de venda' })
    await channelField.click()
    await page.getByRole('option', { name: /Balcão/ }).click()
    await expect(channelField).toContainText('Balcão')

    await page.getByRole('button', { name: 'Limpar pedido' }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Limpar pedido' })
      .click()
    await expect(page.getByText('Nenhum item adicionado')).toBeVisible()
    await expect(channelField).toContainText('Balcão')
    for (const radio of await page.getByRole('radio').all()) {
      await expect(radio).not.toBeChecked()
    }

    await page.getByRole('button', { name: 'Adicionar Taça de morango' }).click()
    await page
      .getByRole('dialog', { name: 'Taça de morango' })
      .getByRole('button', { name: 'Adicionar ao carrinho' })
      .click()
    await page.getByRole('radio', { name: 'Pix' }).click()
    await expect(page.getByRole('button', { name: 'Registrar pedido' })).toBeEnabled({
      timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
    })
    await page.getByRole('button', { name: 'Registrar pedido' }).click()
    await page
      .getByRole('dialog', { name: 'Registrar pedido?' })
      .getByRole('button', { name: 'Registrar pedido' })
      .click()
    await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible()
    await page.getByRole('button', { name: 'Iniciar nova venda' }).click()

    await expect(page.getByRole('heading', { name: 'Nova venda' })).toBeVisible()
    await expect(page.getByText('Nenhum item adicionado')).toBeVisible()
    await expect(channelField).toContainText('Sem canal')
    for (const radio of await page.getByRole('radio').all()) {
      await expect(radio).not.toBeChecked()
    }
  })

  test('sends a new idempotency key when the method changes after a failed registration', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    const registrationBodies: { idempotencyKey: string; paymentMethod: string }[] = []
    await page.route('**/orders', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.fallback()
        return
      }
      registrationBodies.push(route.request().postDataJSON())
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Falha temporária' }),
        status: 503,
      })
    })
    await prepareSale(page, identityFixture, pdvFixture, {
      width: 1481,
      height: 1050,
    })

    await page.getByRole('button', { name: 'Registrar pedido' }).click()
    await page
      .getByRole('dialog', { name: 'Registrar pedido?' })
      .getByRole('button', { name: 'Registrar pedido' })
      .click()
    await page
      .getByRole('dialog', { name: 'Não foi possível registrar' })
      .getByRole('button', { name: 'Voltar ao pedido' })
      .click()
    await expect(page.getByRole('radio', { name: 'Pix' })).toBeChecked()
    await page.getByRole('radio', { name: 'Dinheiro' }).click()
    await page.getByRole('button', { name: 'Registrar pedido' }).click()
    await page
      .getByRole('dialog', { name: 'Registrar pedido?' })
      .getByRole('button', { name: 'Registrar pedido' })
      .click()
    const failureDialog = page.getByRole('dialog', { name: 'Não foi possível registrar' })
    await expect(failureDialog).toBeVisible()
    await failureDialog.getByRole('button', { name: 'Voltar ao pedido' }).click()

    expect(registrationBodies).toHaveLength(2)
    expect(registrationBodies[0]?.paymentMethod).toBe('pix')
    expect(registrationBodies[1]?.paymentMethod).toBe('cash')
    expect(registrationBodies[1]?.idempotencyKey).not.toBe(
      registrationBodies[0]?.idempotencyKey,
    )
    await expect(page.getByRole('radio', { name: 'Dinheiro' })).toBeChecked()
  })

  test('shows product card skeletons while the catalog loads', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await pdvFixture.mockSalesChannels()
    await page.setViewportSize({ width: 1106, height: 575 })
    await page.route('**/orders/catalog*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 10000))
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          items: [product],
          page: 1,
          pageSize: 20,
          total: 1,
          totalPages: 1,
        }),
        status: 200,
      })
    })

    await page.goto('/sales/new', { waitUntil: 'commit' })
    await expect(page.getByRole('heading', { name: 'Nova venda' })).toBeVisible({
      timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
    })
    const loadingState = page.getByRole('status', { name: 'Carregando produtos' })
    await expect(loadingState).toBeVisible()
    await expect(loadingState.locator(':scope > *')).toHaveCount(4)
    await expect(loadingState).toBeHidden({ timeout: INITIAL_PAGE_READY_TIMEOUT_MS })
  })

  for (const viewport of [
    { width: 1481, height: 1050, name: 'desktop' },
    { width: 390, height: 844, name: 'narrow' },
  ]) {
    test(`reveals unavailable products only for a search and blocks their activation at ${viewport.name} viewport`, async ({
      page,
      identityFixture,
      pdvFixture,
    }) => {
      const diagnostics: string[] = []
      const catalogQueries: URLSearchParams[] = []
      const previewRequests: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') diagnostics.push(message.text())
      })
      page.on('requestfailed', (request) => diagnostics.push(request.url()))
      const outOfStockProduct = {
        ...resaleProduct,
        productId: 'product-out-of-stock',
        name: 'Pote de açaí 1 L',
        stockControl: 'single',
        availability: 'out_of_stock',
        isAvailable: false,
        salePackagings: [salePackagingResponse('packaging-pot', 'Unidade', 1, 28, false)],
        resaleBrands: [],
      }
      const missingPriceProduct = {
        ...outOfStockProduct,
        productId: 'product-missing-price',
        name: 'Pote de açaí 500 ml',
        availability: 'missing_price',
        salePackagings: [],
      }
      await identityFixture.mockManagerSession()
      await identityFixture.mockManagerAccount()
      await pdvFixture.mockSalesChannels()
      await page.setViewportSize(viewport)
      await page.route('**/orders/preview*', async (route) => {
        previewRequests.push(route.request().url())
        await route.abort()
      })
      await page.route('**/orders/catalog*', async (route) => {
        const query = new URL(route.request().url()).searchParams
        catalogQueries.push(query)
        const isSearching = Boolean(query.get('search'))
        const items = isSearching
          ? [
              { ...product, availability: 'available' },
              outOfStockProduct,
              missingPriceProduct,
            ]
          : [product]
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            items,
            page: Number(query.get('page')),
            pageSize: 20,
            total: items.length,
            totalPages: 1,
          }),
          status: 200,
        })
      })

      await page.goto('/sales/new')
      await expect(page.getByText('Taça de morango').first()).toBeVisible({
        timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
      })
      await expect(page.getByText('1 produtos elegíveis · 0 adicionados')).toBeVisible()
      await expect(page.getByText('Sem estoque')).toHaveCount(0)
      await expect(page.getByText('Sem preço', { exact: true })).toHaveCount(0)

      const searchInput = page.getByRole('textbox', { name: 'Buscar produto por nome' })
      const requestsBeforeSearch = catalogQueries.length
      await searchInput.pressSequentially('  açaí  ', { delay: 40 })
      await expect(page.getByText('3 produtos encontrados · 0 adicionados')).toBeVisible()
      const searchedQueries = catalogQueries.slice(requestsBeforeSearch)
      expect(searchedQueries.map((query) => query.get('search'))).toEqual(['açaí'])
      expect(searchedQueries[0]?.get('page')).toBe('1')
      await expect(page.getByText('Preço não definido')).toBeVisible()
      await expect(page.getByText('R$ 28,00')).toBeVisible()
      await expect(page.getByText('Preço sob consulta')).toHaveCount(0)
      await expect(page.getByText('Sem estoque')).toBeVisible()
      await expect(page.getByText('Sem preço', { exact: true })).toBeVisible()

      const outOfStockButton = page.getByRole('button', {
        name: 'Adicionar Pote de açaí 1 L',
      })
      const missingPriceButton = page.getByRole('button', {
        name: 'Adicionar Pote de açaí 500 ml',
      })
      await expect(outOfStockButton).toHaveAttribute('aria-disabled', 'true')
      await expect(outOfStockButton).not.toHaveAttribute('disabled', /.*/)
      await expect(outOfStockButton).toHaveAccessibleDescription('Sem estoque')
      await expect(missingPriceButton).toHaveAccessibleDescription('Sem preço')

      await searchInput.focus()
      for (let step = 0; step < 12; step += 1) {
        if (
          await missingPriceButton.evaluate(
            (element) => element === document.activeElement,
          )
        ) {
          break
        }
        await page.keyboard.press('Tab')
      }
      await expect(missingPriceButton).toBeFocused()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(missingPriceButton).toBeFocused()
      // Playwright treats aria-disabled controls as not enabled, so force the user click.
      await missingPriceButton.click({ force: true })
      await outOfStockButton.click({ force: true })
      await expect(page.getByRole('dialog')).toHaveCount(0)
      expect(previewRequests).toEqual([])
      await expect(page).toHaveURL(/\/sales\/new$/)
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true)

      const requestsBeforeClear = catalogQueries.length
      await searchInput.fill('')
      await expect(page.getByText('1 produtos elegíveis · 0 adicionados')).toBeVisible()
      await expect(page.getByText('Sem estoque')).toHaveCount(0)
      // The cached default list shows before its refresh is sent, so wait for the request.
      await expect.poll(() => catalogQueries.length).toBeGreaterThan(requestsBeforeClear)
      expect(
        catalogQueries.slice(requestsBeforeClear).map((query) => query.get('search')),
      ).toEqual([null])
      expect(diagnostics).toEqual([])
    })
  }

  test('drops the searched page while an uncached default list loads after clearing the search', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    const unavailableProduct = {
      ...resaleProduct,
      productId: 'product-out-of-stock',
      name: 'Pote de açaí 1 L',
      availability: 'out_of_stock',
      isAvailable: false,
    }
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await pdvFixture.mockSalesChannels()
    await page.setViewportSize({ width: 1481, height: 1050 })
    let releaseDefaultList: () => void = () => undefined
    const defaultListGate = new Promise<void>((resolve) => {
      releaseDefaultList = resolve
    })
    let isDefaultListRequested = false
    await page.route('**/orders/catalog*', async (route) => {
      const query = new URL(route.request().url()).searchParams
      const isSearching = Boolean(query.get('search'))
      const isUncachedDefault = !isSearching && query.get('kind') === 'portion'
      if (isUncachedDefault) {
        isDefaultListRequested = true
        await defaultListGate
      }
      const items = isSearching
        ? [{ ...product, availability: 'available' }, unavailableProduct]
        : [{ ...product, availability: 'available' }]
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          items,
          page: 1,
          pageSize: 20,
          total: items.length,
          totalPages: 1,
        }),
        status: 200,
      })
    })

    await page.goto('/sales/new')
    await expect(page.getByText('Taça de morango').first()).toBeVisible({
      timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
    })
    const searchInput = page.getByRole('textbox', { name: 'Buscar produto por nome' })
    await searchInput.fill('açaí')
    await expect(page.getByText('2 produtos encontrados · 0 adicionados')).toBeVisible()
    await page.getByRole('button', { name: 'Porções' }).click()
    await expect(page.getByText('2 produtos encontrados · 0 adicionados')).toBeVisible()

    await searchInput.fill('')
    await expect.poll(() => isDefaultListRequested).toBe(true)
    // The default request is still pending: no searched card or count may remain on screen.
    expect(await page.getByText('Sem estoque').count()).toBe(0)
    expect(await page.getByText('Pote de açaí 1 L').count()).toBe(0)
    expect(await page.getByText('2 produtos encontrados · 0 adicionados').count()).toBe(0)

    releaseDefaultList()
    await expect(page.getByText('1 produtos elegíveis · 0 adicionados')).toBeVisible()
    await expect(page.getByText('Sem estoque')).toHaveCount(0)
  })

  test('presents a catalog item without availability from its isAvailable fact', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await pdvFixture.mockSalesChannels()
    await page.setViewportSize({ width: 1481, height: 1050 })
    await page.route('**/orders/catalog*', (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          items: [product, { ...resaleProduct, isAvailable: false }],
          page: 1,
          pageSize: 20,
          total: 2,
          totalPages: 1,
        }),
        status: 200,
      }),
    )

    await page.goto('/sales/new')
    await expect(page.getByText('Taça de morango').first()).toBeVisible({
      timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
    })
    await expect(page.getByText('Disponível', { exact: true })).toHaveCount(1)
    await expect(page.getByText('Sem estoque')).toHaveCount(1)
    await expect(
      page.getByRole('button', { name: 'Adicionar Pote pronto' }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  test('resets the catalog page when the debounced search changes', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    const catalogQueries: URLSearchParams[] = []
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await pdvFixture.mockSalesChannels()
    await page.setViewportSize({ width: 1481, height: 1050 })
    await page.route('**/orders/catalog*', (route) => {
      const query = new URL(route.request().url()).searchParams
      catalogQueries.push(query)
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          items: [product],
          page: Number(query.get('page')),
          pageSize: 20,
          total: 40,
          totalPages: 2,
        }),
        status: 200,
      })
    })

    await page.goto('/sales/new')
    await expect(page.getByText('Taça de morango').first()).toBeVisible({
      timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
    })
    await page.getByRole('button', { name: 'Página 2' }).click()
    await expect.poll(() => catalogQueries.at(-1)?.get('page')).toBe('2')
    await page.getByRole('textbox', { name: 'Buscar produto por nome' }).fill('taça')
    await expect.poll(() => catalogQueries.at(-1)?.get('search')).toBe('taça')
    expect(catalogQueries.at(-1)?.get('page')).toBe('1')
    expect(
      catalogQueries.some(
        (query) => query.get('search') === 'taça' && query.get('page') === '2',
      ),
    ).toBe(false)
  })

  for (const viewport of [
    { height: 1050, width: 1481, name: 'desktop' },
    { height: 844, width: 390, name: 'narrow' },
  ]) {
    test(`sells a sale packaging with the keyboard, edits it and registers it at ${viewport.name} viewport`, async ({
      page,
      identityFixture,
      pdvFixture,
    }) => {
      const consoleErrors: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text())
      })
      await identityFixture.mockManagerSession()
      await identityFixture.mockManagerAccount()
      await pdvFixture.mockSalesChannels()
      const catalog = await pdvFixture.mockSaleCatalog([popsicleProduct, waterProduct])
      const registrations: unknown[] = []
      await page.route('**/orders', async (route) => {
        registrations.push(route.request().postDataJSON())
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify(REGISTERED_RESALE_BODY),
          status: 201,
        })
      })
      await page.setViewportSize(viewport)
      await page.goto('/sales/new')

      const popsicleCard = page.getByRole('button', {
        name: 'Adicionar Picolé de morango',
      })
      await expect(popsicleCard).toBeVisible({ timeout: INITIAL_PAGE_READY_TIMEOUT_MS })
      await expect(page.getByText('Kibon · 2 embalagens')).toBeVisible()
      await expect(page.getByText('A partir de R$ 6,00')).toBeVisible()
      // Only the unit fits a balance of 5, so its card shows that price and name.
      await expect(page.getByText('R$ 4,00', { exact: true })).toBeVisible()
      await expect(page.getByText('Unidade', { exact: true })).toBeVisible()

      await popsicleCard.focus()
      await popsicleCard.press('Enter')
      const dialog = page.getByRole('dialog', { name: 'Picolé de morango' })
      const addButton = dialog.getByRole('button', { name: /Adicionar ao carrinho/ })
      const kibon = dialog.getByRole('radio', { name: 'Kibon' })
      await expect(kibon).not.toBeChecked()
      await expect(dialog.getByRole('radio', { name: 'Froneri' })).toBeDisabled()
      await expect(addButton).toBeDisabled()
      await expect(
        dialog.getByText('Falta escolher a marca e a embalagem.'),
      ).toBeVisible()

      await tabTo(page, kibon)
      await page.keyboard.press('Space')
      await expect(kibon).toBeChecked()
      const unit = dialog.getByRole('radio', { name: 'Unidade' })
      const box = dialog.getByRole('radio', { name: 'Caixa com 12' })
      await tabTo(page, unit)
      await page.keyboard.press('ArrowRight')
      await expect(box).toBeFocused()
      await expect(box).toBeChecked()
      await tabTo(page, dialog.getByRole('button', { name: 'Aumentar quantidade' }))
      await page.keyboard.press('Enter')
      await expect(
        dialog.getByText(
          '2 × Caixa com 12: a baixa será de 24 un no estoque da marca Kibon.',
        ),
      ).toBeVisible()
      await expect(addButton).toContainText('R$ 120,00')
      expect(
        await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth),
      ).toBe(true)
      await tabTo(page, addButton)
      await page.keyboard.press('Enter')
      await expect(dialog).toBeHidden()

      await expect(
        page.getByText('Kibon · Caixa com 12 · baixa 12 un cada'),
      ).toBeVisible()
      await expect
        .poll(() => catalog.previewRequests.at(-1)?.lines)
        .toEqual([
          {
            brandId: 'brand-kibon',
            kind: 'resale',
            productId: 'product-popsicle',
            quantity: 2,
            salePackagingId: 'kibon-box',
          },
        ])

      await page.getByRole('button', { name: 'Editar Picolé de morango' }).click()
      await expect(kibon).toBeChecked()
      await expect(box).toBeChecked()
      await expect(dialog.getByRole('status', { name: 'Quantidade' })).toHaveText('2')
      await unit.click()
      await addButton.click()
      await expect(page.getByText('Kibon · Unidade · baixa 1 un cada')).toBeVisible()
      await expect
        .poll(() =>
          page.evaluate((key) => window.localStorage.getItem(key), CART_STORAGE_KEY),
        )
        .toContain('"version":3')

      await page.reload()
      await expect(page.getByText('Kibon · Unidade · baixa 1 un cada')).toBeVisible({
        timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
      })

      await page.getByRole('radio', { name: 'Pix' }).click()
      const registerButton = page.getByRole('button', { name: 'Registrar pedido' })
      await expect(registerButton).toBeEnabled()
      await registerButton.click()
      await page
        .getByRole('dialog', { name: 'Registrar pedido?' })
        .getByRole('button', { name: 'Registrar pedido' })
        .click()
      await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible()
      await expect(
        page.getByRole('main').getByText('Kibon · Unidade · 2 un.'),
      ).toBeVisible()
      expect(registrations).toEqual([
        expect.objectContaining({
          lines: [expect.objectContaining({ salePackagingId: 'kibon-unit' })],
        }),
      ])
      expect(consoleErrors).toEqual([])
    })
  }

  test('keeps the only sellable packaging selected and states why the others are not', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await pdvFixture.mockSalesChannels()
    await pdvFixture.mockSaleCatalog([waterProduct])
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/sales/new')

    await page
      .getByRole('button', { name: 'Adicionar Água mineral' })
      .click({ timeout: INITIAL_PAGE_READY_TIMEOUT_MS })
    const dialog = page.getByRole('dialog', { name: 'Água mineral' })
    await expect(dialog.getByRole('radio', { name: 'Unidade' })).toBeChecked()
    await expect(dialog.getByRole('radio', { name: 'Pack 6' })).toBeDisabled()
    await expect(dialog.getByText('Estoque insuficiente: restam 5 un')).toBeVisible()
    await expect(
      dialog.getByText('Unidade é a única embalagem disponível e já está selecionada.'),
    ).toBeVisible()
    const addButton = dialog.getByRole('button', { name: /Adicionar ao carrinho/ })
    await expect(addButton).toBeEnabled()
    await expect(addButton).toBeInViewport()
  })

  test('redirects an anonymous visitor to login', async ({ page }) => {
    await page.goto('/sales/new')
    await expect(page).toHaveURL(/\/login/, { timeout: INITIAL_PAGE_READY_TIMEOUT_MS })
  })

  test('covers the portion and resale configuration states at their reference viewports', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    const consoleErrors: string[] = []
    const failedRequests: string[] = []
    const responseDiagnostics: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('requestfailed', (request) => failedRequests.push(request.url()))
    page.on('response', (response) => {
      if (response.status() >= 400) {
        responseDiagnostics.push(`${response.status()} ${response.url()}`)
      }
    })

    await prepareSale(
      page,
      identityFixture,
      pdvFixture,
      { width: 756, height: 966 },
      undefined,
      false,
    )
    const portionAddButton = page.getByRole('button', {
      name: 'Adicionar Taça de morango',
    })
    await portionAddButton.focus()
    await expect(portionAddButton).toBeFocused()
    await portionAddButton.press('Enter')
    const portionDialog = page.getByRole('dialog', { name: 'Taça de morango' })
    await expect(portionDialog).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(1)
    const portionSizeButton = portionDialog.getByRole('button', { name: /Médio/ })
    await portionSizeButton.focus()
    await expect(portionSizeButton).toBeFocused()
    const portionCancelButton = portionDialog.getByRole('button', { name: 'Cancelar' })
    await portionCancelButton.focus()
    await expect(portionCancelButton).toBeFocused()
    await portionCancelButton.press('Enter')
    await expect(portionDialog).toBeHidden()

    await page.setViewportSize({ width: 756, height: 866 })
    const resaleAddButton = page.getByRole('button', {
      name: 'Adicionar Pote pronto',
    })
    await resaleAddButton.focus()
    await expect(resaleAddButton).toBeFocused()
    await resaleAddButton.press('Enter')
    const resaleDialog = page.getByRole('dialog', { name: 'Pote pronto' })
    await expect(resaleDialog).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(1)
    const brandOption = resaleDialog.getByRole('radio', { name: 'Marca Frooty' })
    await brandOption.focus()
    await expect(brandOption).toBeFocused()
    const resaleCancelButton = resaleDialog.getByRole('button', { name: 'Cancelar' })
    await resaleCancelButton.focus()
    await expect(resaleCancelButton).toBeFocused()
    await resaleCancelButton.press('Enter')
    await expect(resaleDialog).toBeHidden()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(consoleErrors).toEqual([])
    expect(failedRequests).toEqual([])
    expect(responseDiagnostics).toEqual([])
  })

  test('covers the registered-order confirmation at the desktop reference viewport', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    const consoleErrors: string[] = []
    const failedRequests: string[] = []
    const failedResponses: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('requestfailed', (request) => failedRequests.push(request.url()))
    page.on('response', (response) => {
      if (response.status() >= 400) {
        failedResponses.push(`${response.status()} ${response.url()}`)
      }
    })

    await prepareSale(
      page,
      identityFixture,
      pdvFixture,
      { width: 1481, height: 1050 },
      REGISTERED_PIX_RESPONSE,
    )
    const registerButton = page.getByRole('button', { name: 'Registrar pedido' })
    await registerButton.focus()
    await expect(registerButton).toBeFocused()
    await registerButton.press('Enter')
    const confirmationDialog = page.getByRole('dialog', { name: 'Registrar pedido?' })
    await expect(confirmationDialog).toBeVisible()
    const confirmButton = confirmationDialog.getByRole('button', {
      name: 'Registrar pedido',
    })
    await confirmButton.focus()
    await expect(confirmButton).toBeFocused()
    await confirmButton.press('Enter')

    await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Registrar pedido?' })).toHaveCount(0)
    await expect(page.getByText('#0042')).toBeVisible()
    const metadata = page.getByRole('main').getByRole('definition')
    await expect(page.getByRole('main').getByText('Forma de pagamento')).toBeVisible()
    await expect(metadata.filter({ hasText: 'Pix' })).toHaveCount(1)
    await expect(page.getByText('Taça de morango').first()).toBeVisible()
    await expect(page.getByRole('main').getByText('R$ 20,00').last()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Iniciar nova venda' })).toBeVisible()
    const printDocument = page.locator('body > .order-print-document')
    await expect(printDocument).toContainText('Pedido #00042')
    await expect(printDocument).toContainText('Maria Manager')
    await expect(printDocument).not.toBeVisible()
    const originalUrl = page.url()
    await page.evaluate(() => {
      window.print = () => window.dispatchEvent(new Event('afterprint'))
    })
    const printButton = page.getByRole('button', { name: 'Imprimir pedido' })
    await printButton.focus()
    await printButton.press('Enter')
    await expect(printButton).toBeEnabled()
    await expect(printButton).toBeFocused()
    await printButton.press('Space')
    await expect(page).toHaveURL(originalUrl)
    expect(consoleErrors).toEqual([])
    expect(failedRequests).toEqual([])
    expect(failedResponses).toEqual([])
  })

  for (const viewport of [
    { width: 1560, height: 1178, name: 'desktop' },
    { width: 390, height: 844, name: 'narrow' },
  ]) {
    test(`reviews repriced values and requires a second confirmation at ${viewport.name} viewport`, async ({
      page,
      identityFixture,
      pdvFixture,
    }) => {
      const firstRepricedCart = {
        ...previewCart,
        lines: previewCart.lines.map((line) => ({
          ...line,
          accompanimentIds: ['granola'],
          finalUnitPrice: 24,
          subtotal: 24,
        })),
        subtotal: 24,
        total: 24,
      }
      const secondRepricedCart = {
        ...firstRepricedCart,
        lines: firstRepricedCart.lines.map((line) => ({
          ...line,
          finalUnitPrice: 25,
          subtotal: 25,
        })),
        subtotal: 25,
        total: 25,
      }
      const registrationRequests: Record<string, unknown>[] = []
      const consoleErrors: string[] = []
      const failedRequests: string[] = []
      const failedResponses: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text())
      })
      page.on('requestfailed', (request) => failedRequests.push(request.url()))
      page.on('response', (response) => {
        if (response.status() >= 400) {
          failedResponses.push(`${response.status()} ${new URL(response.url()).pathname}`)
        }
      })
      await page.route('**/orders', async (route) => {
        registrationRequests.push(route.request().postDataJSON())
        if (registrationRequests.length === 1) {
          await route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify({
              kind: 'repriced',
              recalculatedCart: firstRepricedCart,
              previewToken: 'fresh-preview-token-1',
              changes: [
                {
                  kind: 'catalog',
                  cause: 'accompaniment-price',
                  previous: { label: 'Granola', amount: 3 },
                  current: { label: 'Granola', amount: 4 },
                },
                {
                  kind: 'catalog',
                  previous: { label: 'Açaí tradicional', amount: 23 },
                  current: { label: 'Açaí tradicional', amount: 24 },
                },
                {
                  kind: 'catalog',
                  previous: { label: 'Total do pedido', amount: 23 },
                  current: { label: 'Total do pedido', amount: 24 },
                },
                ...Array.from({ length: 24 }, (_, index) => ({
                  kind: 'catalog' as const,
                  previous: { label: `Item ${index + 1}`, amount: index + 1 },
                  current: { label: `Item ${index + 1}`, amount: index + 2 },
                })),
              ],
            }),
            status: 409,
          })
          return
        }

        if (registrationRequests.length === 2) {
          await route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify({
              kind: 'repriced',
              recalculatedCart: secondRepricedCart,
              previewToken: 'fresh-preview-token-2',
              changes: [
                {
                  kind: 'catalog',
                  cause: 'accompaniment-price',
                  previous: { label: 'Granola', amount: 4 },
                  current: { label: 'Granola', amount: 5 },
                },
                {
                  kind: 'catalog',
                  previous: { label: 'Açaí tradicional', amount: 24 },
                  current: { label: 'Açaí tradicional', amount: 25 },
                },
                {
                  kind: 'catalog',
                  previous: { label: 'Total do pedido', amount: 24 },
                  current: { label: 'Total do pedido', amount: 25 },
                },
                ...Array.from({ length: 24 }, (_, index) => ({
                  kind: 'catalog' as const,
                  previous: { label: `Item ${index + 1}`, amount: index + 2 },
                  current: { label: `Item ${index + 1}`, amount: index + 3 },
                })),
              ],
            }),
            status: 409,
          })
          return
        }

        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            kind: 'registered',
            order: {
              id: 'order-repriced-1',
              establishmentId: 'establishment-1',
              idempotencyKey: 'registration-key-3',
              sequenceNumber: 43,
              createdBy: 'manager-1',
              createdByName: 'Maria Manager',
              status: 'registered',
              channel: undefined,
              lines: [],
              discounts: [],
              subtotal: 25,
              totalDiscount: 0,
              total: 25,
              createdAt: '2026-08-27T12:00:00.000Z',
            },
            replayed: false,
          }),
          status: 201,
        })
      })

      await prepareSale(
        page,
        identityFixture,
        pdvFixture,
        viewport,
        undefined,
        true,
        (requestNumber) => {
          if (requestNumber === 1)
            return { cart: previewCart, previewToken: 'preview-token' }
          if (requestNumber === 2)
            return {
              cart: firstRepricedCart,
              previewToken: 'fresh-preview-token-1',
            }
          return { cart: secondRepricedCart, previewToken: 'fresh-preview-token-2' }
        },
      )
      await expect(page).toHaveURL('/sales/new')
      await page.getByRole('button', { name: 'Registrar pedido' }).click()
      const initialConfirmation = page.getByRole('dialog', { name: 'Registrar pedido?' })
      await initialConfirmation.getByRole('button', { name: 'Registrar pedido' }).click()

      const reviewDialog = page.getByRole('dialog', { name: 'Revise os preços' })
      await expect(reviewDialog).toBeVisible()
      await expect(reviewDialog).toContainText(
        'O preço de um acompanhamento mudou antes do registro.',
      )
      await expect(reviewDialog).toContainText('Granola: R$ 3,00 → R$ 4,00')
      await expect(reviewDialog).toContainText('Açaí tradicional: R$ 23,00 → R$ 24,00')
      await expect(reviewDialog).toContainText('R$ 23,00 → R$ 24,00')
      await expect(registrationRequests).toHaveLength(1)

      const reviewButton = reviewDialog.getByRole('button', { name: 'Revisar valores' })
      if (viewport.name === 'narrow') {
        const summary = reviewDialog.getByRole('region', {
          name: 'Resumo dos novos valores',
        })
        const changedValues = summary.getByRole('status', { name: 'Valores atualizados' })
        await expect(summary.getByText('Total do pedido')).toBeInViewport()
        await expect(
          summary.getByText('Revise os novos valores e confirme o pedido novamente.'),
        ).toBeInViewport()
        await expect
          .poll(() =>
            reviewButton.evaluate((element) => {
              const bounds = element.getBoundingClientRect()
              return bounds.top >= 0 && bounds.bottom <= window.innerHeight
            }),
          )
          .toBe(true)
        await expect
          .poll(() =>
            changedValues.evaluate(
              (element) => element.scrollHeight > element.clientHeight,
            ),
          )
          .toBe(true)
        await changedValues.evaluate((element) => {
          element.scrollTop = element.scrollHeight
        })
        await expect
          .poll(() =>
            reviewButton.evaluate((element) => {
              const bounds = element.getBoundingClientRect()
              return bounds.top >= 0 && bounds.bottom <= window.innerHeight
            }),
          )
          .toBe(true)
        await expect(summary.getByText('Total do pedido')).toBeInViewport()
      }
      await reviewButton.focus()
      await expect(reviewButton).toBeFocused()
      await reviewButton.press('Enter')
      const renewedConfirmation = page.getByRole('dialog', { name: 'Registrar pedido?' })
      await expect(renewedConfirmation).toBeVisible()
      expect(registrationRequests).toHaveLength(1)

      const renewedConfirmButton = renewedConfirmation.getByRole('button', {
        name: 'Registrar pedido',
      })
      await renewedConfirmButton.focus()
      await renewedConfirmButton.press('Enter')

      await expect.poll(() => registrationRequests.length).toBe(2)
      await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toHaveCount(
        0,
      )
      await expect(reviewDialog).toBeVisible()
      await expect(reviewDialog).toContainText('Granola: R$ 4,00 → R$ 5,00')
      await expect(reviewDialog).toContainText('Açaí tradicional: R$ 24,00 → R$ 25,00')
      await expect(reviewDialog).toContainText('R$ 24,00 → R$ 25,00')

      const secondReviewButton = reviewDialog.getByRole('button', {
        name: 'Revisar valores',
      })
      await secondReviewButton.focus()
      await expect(secondReviewButton).toBeFocused()
      await secondReviewButton.press('Enter')
      const secondRenewedConfirmation = page.getByRole('dialog', {
        name: 'Registrar pedido?',
      })
      await expect(secondRenewedConfirmation).toBeVisible()
      expect(registrationRequests).toHaveLength(2)
      const secondConfirmButton = secondRenewedConfirmation.getByRole('button', {
        name: 'Registrar pedido',
      })
      await secondConfirmButton.focus()
      await secondConfirmButton.press('Enter')

      await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible()
      await expect.poll(() => registrationRequests.length).toBe(3)
      expect(registrationRequests[0]).toMatchObject({ previewToken: 'preview-token' })
      expect(registrationRequests[1]).toMatchObject({
        previewToken: 'fresh-preview-token-1',
        lines: [expect.objectContaining({ accompanimentIds: ['granola'] })],
      })
      expect(registrationRequests[2]).toMatchObject({
        previewToken: 'fresh-preview-token-2',
        lines: [expect.objectContaining({ accompanimentIds: ['granola'] })],
      })
      expect(registrationRequests[1]?.idempotencyKey).not.toBe(
        registrationRequests[0]?.idempotencyKey,
      )
      expect(registrationRequests[2]?.idempotencyKey).not.toBe(
        registrationRequests[1]?.idempotencyKey,
      )
      expect(consoleErrors).toHaveLength(2)
      expect(
        consoleErrors.every((error) => error.includes('status of 409 (Conflict)')),
      ).toBe(true)
      expect(failedRequests).toEqual([])
      expect(failedResponses).toEqual(['409 /orders', '409 /orders'])
    })
  }

  for (const outcome of [
    {
      body: {
        kind: 'repriced',
        recalculatedCart: {
          ...previewCart,
          subtotal: 24,
          total: 24,
        },
        previewToken: 'fresh-preview-token',
        changes: [
          {
            kind: 'catalog',
            previous: { label: 'Granola', amount: 3 },
            current: { label: 'Granola', amount: 4 },
          },
          {
            kind: 'catalog',
            previous: { label: 'Taça de morango · Médio', amount: 23 },
            current: { label: 'Taça de morango · Médio', amount: 24 },
          },
          {
            kind: 'catalog',
            previous: { label: 'Total do pedido', amount: 23 },
            current: { label: 'Total do pedido', amount: 24 },
          },
        ],
      },
      heading: 'Revise os preços',
      name: 'repriced',
      status: 409,
      actionName: 'Revisar valores',
      viewport: { width: 717, height: 546 },
    },
    {
      body: {
        kind: 'review-required',
        shortages: [
          {
            productId: PRODUCT_ID,
            productName: 'Taça de morango',
            requiredQuantity: 2,
            availableQuantity: 1,
            unit: 'un.',
          },
        ],
        changes: [],
      },
      heading: 'Revise o pedido',
      name: 'review-required',
      status: 409,
      actionName: 'Revisar pedido',
      viewport: { width: 717, height: 547 },
    },
    {
      body: {
        kind: 'correction-required',
        invalidConfigurations: [
          {
            productId: PRODUCT_ID,
            productName: 'Taça de morango',
            selectedKind: 'portion',
            selectedId: SIZE_ID,
            reason: 'unavailable',
            correctiveMessage: 'Escolha um tamanho disponível.',
          },
        ],
        shortages: [],
        changes: [],
      },
      heading: 'Corrija o pedido',
      name: 'correction-required',
      status: 409,
      actionName: 'Revisar itens',
      viewport: { width: 717, height: 564 },
    },
    {
      body: { message: 'Registro revertido com segurança.' },
      heading: 'Não foi possível registrar',
      name: 'rollback',
      status: 503,
      actionName: 'Voltar ao pedido',
      viewport: { width: 717, height: 420 },
    },
  ] as const) {
    test(`covers the ${outcome.name} registration state`, async ({
      page,
      identityFixture,
      pdvFixture,
    }) => {
      const consoleErrors: string[] = []
      const failedRequests: string[] = []
      const responseDiagnostics: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text())
      })
      page.on('requestfailed', (request) => failedRequests.push(request.url()))
      page.on('response', (response) => {
        if (response.status() >= 400) {
          responseDiagnostics.push(`${response.status()} ${response.url()}`)
        }
      })

      await page.setViewportSize(outcome.viewport)
      await prepareSale(page, identityFixture, pdvFixture, undefined, outcome)
      const registerButton = page.getByRole('button', { name: 'Registrar pedido' })
      await registerButton.focus()
      await expect(registerButton).toBeFocused()
      await registerButton.press('Enter')
      const confirmationDialog = page.getByRole('dialog', { name: 'Registrar pedido?' })
      await expect(confirmationDialog).toBeVisible()
      const confirmButton = confirmationDialog.getByRole('button', {
        name: 'Registrar pedido',
      })
      await confirmButton.focus()
      await expect(confirmButton).toBeFocused()
      await confirmButton.press('Enter')
      const outcomeDialog = page.getByRole('dialog', { name: outcome.heading })
      await expect(outcomeDialog).toBeVisible()
      await expect(confirmationDialog).toBeHidden()
      await expect(page.getByRole('dialog')).toHaveCount(1)
      const actionButton = outcomeDialog.getByRole('button', {
        name: outcome.actionName,
      })
      await expect(actionButton).toBeVisible()
      await actionButton.focus()
      await expect(actionButton).toBeFocused()
      if (outcome.status >= 400) {
        expect(consoleErrors).toHaveLength(1)
        expect(consoleErrors[0]).toContain(`status of ${outcome.status}`)
        expect(responseDiagnostics).toHaveLength(1)
        expect(responseDiagnostics[0]).toContain(`${outcome.status} `)
        expect(responseDiagnostics[0]).toContain('/orders')
      } else {
        expect(consoleErrors).toEqual([])
        expect(responseDiagnostics).toEqual([])
      }
      expect(failedRequests).toEqual([])
      await page.waitForTimeout(500)
    })
  }

  for (const viewport of [
    { width: 717, height: 420, name: 'desktop' },
    { width: 390, height: 844, name: 'narrow' },
  ]) {
    test(`covers neutral verification at ${viewport.name} viewport`, async ({
      page,
      identityFixture,
      pdvFixture,
    }) => {
      let registerCount = 0
      let releaseReplay: (() => void) | undefined
      const registrationRequests: unknown[] = []
      const consoleErrors: string[] = []
      const failedRequests: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(message.text())
      })
      page.on('requestfailed', (request) => failedRequests.push(request.url()))
      await page.route('**/orders', async (route) => {
        registerCount += 1
        registrationRequests.push(route.request().postDataJSON())
        if (registerCount === 1) {
          await route.abort()
          return
        }
        await new Promise<void>((resolve) => {
          releaseReplay = resolve
        })
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Ainda não resolvido' }),
          status: 503,
        })
      })
      await prepareSale(page, identityFixture, pdvFixture, viewport)
      await page.getByRole('button', { name: 'Registrar pedido' }).click()
      await page
        .getByRole('dialog', { name: 'Registrar pedido?' })
        .getByRole('button', { name: 'Registrar pedido' })
        .click()
      await expect(
        page.getByRole('status', { name: 'Verificando registro' }),
      ).toBeVisible({
        timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
      })
      await expect(page.getByRole('dialog', { name: 'Registrar pedido?' })).toHaveCount(0)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(
        page.getByRole('status', { name: 'Verificando registro' }),
      ).toBeFocused()
      await expect.poll(() => registrationRequests.length).toBe(2)
      expect(registrationRequests[0]).toEqual(registrationRequests[1])
      expect(registrationRequests[0]).toMatchObject({
        idempotencyKey: expect.any(String),
        previewToken: 'preview-token',
      })
      expect(consoleErrors).toHaveLength(1)
      expect(consoleErrors[0]).toContain('ERR_FAILED')
      expect(consoleErrors.filter((error) => !error.includes('ERR_FAILED'))).toEqual([])
      expect(failedRequests).toHaveLength(1)
      expect(failedRequests[0]).toContain('/orders')
      releaseReplay?.()
    })
  }
})

if (process.env.BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE !== '1') {
  test('NewSalePage sends no product analytics while collection is off', async ({
    page,
    identityFixture,
    pdvFixture,
  }) => {
    const analyticsRequests: string[] = []
    page.on('request', (request) => {
      if (/posthog/i.test(new URL(request.url()).hostname)) {
        analyticsRequests.push(request.url())
      }
    })
    await prepareSale(
      page,
      identityFixture,
      pdvFixture,
      undefined,
      REGISTERED_PIX_RESPONSE,
    )
    await confirmSale(page)

    await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible()
    await page.waitForTimeout(500)
    expect(analyticsRequests).toEqual([])
  })
}

if (process.env.BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE === '1') {
  test.describe('NewSalePage analytics', () => {
    test.use({
      userAgent:
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36',
    })

    test.beforeEach(async ({ page }) => {
      await page.addInitScript(hideBrowserAutomationSignals)
    })

    test('records one start with the first item and one completion with safe details', async ({
      page,
      identityFixture,
      pdvFixture,
      analyticsTransportFixture,
    }) => {
      const [line] = REGISTERED_PIX_RESPONSE.body.order.lines
      await prepareSale(
        page,
        identityFixture,
        pdvFixture,
        undefined,
        {
          ...REGISTERED_PIX_RESPONSE,
          body: {
            ...REGISTERED_PIX_RESPONSE.body,
            order: {
              ...REGISTERED_PIX_RESPONSE.body.order,
              lines: [line, { ...line, quantity: 5 }],
            },
          },
        },
        false,
      )
      await expectVisitSent(analyticsTransportFixture)
      await page.getByRole('button', { name: 'Adicionar Taça de morango' }).click()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await page.waitForTimeout(500)
      expect(saleEvents(analyticsTransportFixture)).toEqual([])

      await addItem(page)
      await addItem(page)
      await page.getByRole('radio', { name: 'Pix' }).click()
      await confirmSale(page)
      await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible()
      await expectSaleEvents(analyticsTransportFixture, [
        'workflow_started',
        'workflow_completed',
      ])

      const [started, completed] = saleEvents(analyticsTransportFixture)
      const context = {
        schema_version: 1,
        environment: 'stg',
        workflow: 'sale',
        workflow_id: started?.properties.workflow_id,
        establishment_id: 'browser-establishment-id',
        role: 'manager',
      }
      expect(started?.properties).toEqual({
        ...context,
        event: 'workflow_started',
        workflow_id: expect.any(String),
      })
      expect(completed?.properties).toEqual({
        ...context,
        event: 'workflow_completed',
        attempt: 1,
        payment_method: 'pix',
        item_count: 2,
        channel_used: true,
        combo_applied: false,
        duration_ms: expect.any(Number),
      })
      const sent = JSON.stringify(analyticsTransportFixture.events())
      for (const privateValue of [
        'Taça de morango',
        PRODUCT_ID,
        'Balcão',
        'order-registered-1',
        'registration-key-1',
        'Maria Manager',
      ]) {
        expect(sent).not.toContain(privateValue)
      }
    })

    test('continues the same sale after leaving and reloading, without duration', async ({
      page,
      identityFixture,
      pdvFixture,
      analyticsTransportFixture,
    }) => {
      await prepareSale(
        page,
        identityFixture,
        pdvFixture,
        { width: 1481, height: 1050 },
        REGISTERED_PIX_RESPONSE,
      )
      await expectSaleEvents(analyticsTransportFixture, ['workflow_started'])

      await page.getByRole('link', { name: 'Canais de venda' }).click()
      await expect(page).toHaveURL(/\/sales-channels/)
      await page.getByRole('link', { name: 'Nova venda' }).click()
      await expect(page.getByRole('radio', { name: 'Pix' })).toBeChecked()
      await page.reload()
      await expect(page.getByRole('radio', { name: 'Pix' })).toBeChecked({
        timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
      })
      await confirmSale(page)
      await expectSaleEvents(analyticsTransportFixture, [
        'workflow_started',
        'workflow_completed',
      ])

      const [started, completed] = saleEvents(analyticsTransportFixture)
      expect(completed?.properties.workflow_id).toBe(started?.properties.workflow_id)
      expect(completed?.properties).not.toHaveProperty('duration_ms')
    })

    test('gives the sale after an emptied cart a new ID', async ({
      page,
      identityFixture,
      pdvFixture,
      analyticsTransportFixture,
    }) => {
      await prepareSale(page, identityFixture, pdvFixture, { width: 1481, height: 1050 })
      await page.getByRole('button', { name: 'Limpar pedido' }).click()
      await page
        .getByRole('alertdialog')
        .getByRole('button', { name: 'Limpar pedido' })
        .click()
      await expect(page.getByText('Nenhum item adicionado')).toBeVisible()
      await addItem(page)

      await expectSaleEvents(analyticsTransportFixture, [
        'workflow_started',
        'workflow_started',
      ])
      const [first, second] = saleEvents(analyticsTransportFixture)
      expect(first?.properties.workflow_id).not.toBe(second?.properties.workflow_id)
    })

    test('separates repeated blocks from server and connection failures', async ({
      page,
      identityFixture,
      pdvFixture,
      analyticsTransportFixture,
    }) => {
      const review = {
        kind: 'correction-required',
        invalidConfigurations: [
          {
            productId: PRODUCT_ID,
            productName: 'Taça de morango',
            selectedKind: 'portion',
            selectedId: SIZE_ID,
            reason: 'unavailable',
            correctiveMessage: 'Escolha um tamanho disponível.',
          },
        ],
        shortages: [
          {
            productId: PRODUCT_ID,
            productName: 'Taça de morango',
            requiredQuantity: 2,
            availableQuantity: 1,
            unit: 'un.',
          },
        ],
        changes: [
          {
            kind: 'catalog',
            previous: { label: 'Granola', amount: 3 },
            current: { label: 'Granola', amount: 4 },
          },
        ],
      }
      let requestsCount = 0
      await page.route('**/orders', async (route) => {
        requestsCount += 1
        if (requestsCount > 3) {
          await route.abort()
          return
        }
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify(requestsCount < 3 ? review : { message: 'Falha' }),
          status: requestsCount < 3 ? 409 : 503,
        })
      })
      await prepareSale(page, identityFixture, pdvFixture)

      for (const [heading, action] of [
        ['Corrija o pedido', 'Revisar itens'],
        ['Corrija o pedido', 'Revisar itens'],
        ['Não foi possível registrar', 'Voltar ao pedido'],
      ]) {
        await confirmSale(page)
        const dialog = page.getByRole('dialog', { name: heading })
        await dialog.getByRole('button', { name: action }).click()
        await expect(dialog).toBeHidden()
      }
      await confirmSale(page)
      await expect.poll(() => requestsCount).toBe(5)
      await expectSaleEvents(analyticsTransportFixture, [
        'workflow_started',
        'workflow_blocked',
        'workflow_blocked',
        'workflow_failed',
        'workflow_failed',
      ])

      const [, ...results] = saleEvents(analyticsTransportFixture)
      const reasons = ['prices_changed', 'insufficient_stock', 'invalid_configuration']
      expect(results.map(({ properties }) => properties)).toEqual([
        expect.objectContaining({ attempt: 1, block_reasons: reasons }),
        expect.objectContaining({ attempt: 2, block_reasons: reasons }),
        expect.objectContaining({
          attempt: 3,
          failure_code: 'server_error',
          status_class: '5xx',
        }),
        expect.objectContaining({ attempt: 4, failure_code: 'network_error' }),
      ])
      expect(JSON.stringify(results)).not.toContain('Granola')
    })

    test('records one completion when the automatic retry confirms the order', async ({
      page,
      identityFixture,
      pdvFixture,
      analyticsTransportFixture,
    }) => {
      let requestsCount = 0
      await page.route('**/orders', async (route) => {
        requestsCount += 1
        if (requestsCount === 1) {
          await route.abort()
          return
        }
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ ...REGISTERED_PIX_RESPONSE.body, replayed: true }),
          status: 200,
        })
      })
      await prepareSale(page, identityFixture, pdvFixture)
      await confirmSale(page)

      await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible()
      await expectSaleEvents(analyticsTransportFixture, [
        'workflow_started',
        'workflow_completed',
      ])
      expect(saleEvents(analyticsTransportFixture)[1]?.properties.attempt).toBe(1)
    })

    test('restores carts saved without a valid sale ID and records only the next sale', async ({
      page,
      identityFixture,
      pdvFixture,
      analyticsTransportFixture,
    }) => {
      await prepareSale(page, identityFixture, pdvFixture, { width: 1481, height: 1050 })
      await expectSaleEvents(analyticsTransportFixture, ['workflow_started'])

      for (const saleId of [undefined, 'order-registered-1']) {
        await page.evaluate(
          ([key, id]) => {
            const cart = JSON.parse(window.localStorage.getItem(key as string) ?? '{}')
            window.localStorage.setItem(
              key as string,
              JSON.stringify({ ...cart, saleId: id }),
            )
          },
          [CART_STORAGE_KEY, saleId],
        )
        await page.reload()
        await expect(page.getByRole('radio', { name: 'Pix' })).toBeChecked({
          timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
        })
        await expect(page.getByRole('button', { name: 'Registrar pedido' })).toBeEnabled()
      }
      await page.route('**/orders', async (route) => {
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify(REGISTERED_PIX_RESPONSE.body),
          status: 201,
        })
      })
      await confirmSale(page)
      await page.getByRole('button', { name: 'Iniciar nova venda' }).click()
      await addItem(page)

      await expectSaleEvents(analyticsTransportFixture, [
        'workflow_started',
        'workflow_started',
      ])
    })

    test('records an Operator sale and keeps the page unchanged when PostHog rejects it', async ({
      page,
      identityFixture,
      pdvFixture,
      analyticsTransportFixture,
    }) => {
      const registrations: string[] = []
      page.on('request', (request) => {
        if (request.method() === 'POST' && request.url().endsWith('/orders')) {
          registrations.push(request.url())
        }
      })
      analyticsTransportFixture.failOnceForEvent('workflow_completed')
      await prepareSale(
        page,
        identityFixture,
        pdvFixture,
        undefined,
        REGISTERED_PIX_RESPONSE,
        true,
        undefined,
        'Pix',
        'operator',
      )
      await confirmSale(page)

      await expect(page.getByRole('heading', { name: 'Pedido registrado' })).toBeVisible()
      await expect
        .poll(() => saleEvents(analyticsTransportFixture).at(1)?.event)
        .toBe('workflow_completed')
      expect(saleEvents(analyticsTransportFixture)[1]?.properties).toMatchObject({
        role: 'operator',
        establishment_id: 'browser-establishment-id',
      })
      expect(registrations).toHaveLength(1)
      await expect(page.locator('[data-sonner-toast]')).toHaveCount(0)
    })

    test('filters valid and malformed PDV candidates from a direct consumer', async ({
      page,
      identityFixture,
      pdvFixture,
      analyticsTransportFixture,
    }) => {
      await prepareSale(page, identityFixture, pdvFixture, undefined, undefined, false)
      await expectVisitSent(analyticsTransportFixture)

      await page.getByRole('button', { name: 'Emit PDV analytics events' }).click()
      await expect
        .poll(() => pdvEvents(analyticsTransportFixture).map(({ event }) => event))
        .toEqual([
          'workflow_started',
          'workflow_blocked',
          'workflow_failed',
          'workflow_completed',
          'workflow_started',
          'workflow_validation_failed',
          'workflow_completed',
        ])

      await page
        .getByRole('button', { name: 'Emit malformed PDV analytics candidates' })
        .click()
      await expect
        .poll(() =>
          pdvEvents(analyticsTransportFixture)
            .slice(7)
            .map(({ event }) => event),
        )
        .toEqual(['workflow_started', 'workflow_started', 'workflow_completed'])
      await page.waitForTimeout(500)
      expect(pdvEvents(analyticsTransportFixture)).toHaveLength(10)
      expect(JSON.stringify(analyticsTransportFixture.events())).not.toContain(
        'PRIVATE_SENTINEL',
      )
    })
  })
}

async function addItem(page: Page) {
  await page
    .getByRole('button', {
      name: /^Adicionar (outra configuração de )?Taça de morango$/,
    })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Taça de morango' })
  await dialog.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(dialog).toBeHidden()
}

async function confirmSale(page: Page) {
  const registerButton = page.getByRole('button', { name: 'Registrar pedido' })
  await expect(registerButton).toBeEnabled({ timeout: INITIAL_PAGE_READY_TIMEOUT_MS })
  await registerButton.click()
  await page
    .getByRole('dialog', { name: 'Registrar pedido?' })
    .getByRole('button', { name: 'Registrar pedido' })
    .click()
}

function pdvEvents(fixture: AnalyticsTransportFixture) {
  return readWorkflowEvents(fixture, ['sale', 'order_cancellation'])
}

function saleEvents(fixture: AnalyticsTransportFixture) {
  return readWorkflowEvents(fixture, ['sale'])
}

async function expectSaleEvents(
  fixture: AnalyticsTransportFixture,
  expectedEvents: readonly string[],
) {
  await expect
    .poll(() => saleEvents(fixture).map(({ event }) => event))
    .toEqual(expectedEvents)
}

async function expectVisitSent(fixture: AnalyticsTransportFixture) {
  await expect
    .poll(() => fixture.eventAttempts('feature_visited').length)
    .toBeGreaterThan(0)
}

type RegistrationMock = {
  actionName?: string
  body: unknown
  heading: string
  name: string
  status: number
  viewport: { width: number; height: number }
}

async function prepareSale(
  page: Page,
  identityFixture: IdentityModuleFixture,
  pdvFixture: PdvFixture,
  viewport?: { width: number; height: number },
  registration?: RegistrationMock,
  addToCart = true,
  previewResponse?: (requestNumber: number) => unknown,
  paymentMethodLabel: string | null = 'Pix',
  role: 'manager' | 'operator' = 'manager',
) {
  if (role === 'manager') {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
  } else {
    await identityFixture.mockOperatorSession()
    await identityFixture.mockOperatorAccount()
  }
  await pdvFixture.mockSalesChannels()
  if (viewport) await page.setViewportSize(viewport)
  await page.route('**/orders/catalog*', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        items: [product, resaleProduct],
        page: 1,
        pageSize: 20,
        total: 2,
        totalPages: 1,
      }),
      status: 200,
    })
  })
  let previewRequestNumber = 0
  await page.route('**/orders/preview*', async (route) => {
    previewRequestNumber += 1
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(
        previewResponse?.(previewRequestNumber) ?? {
          cart: previewCart,
          previewToken: 'preview-token',
        },
      ),
      status: 200,
    })
  })
  if (registration) {
    await page.route('**/orders', async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(registration.body),
        status: registration.status,
      })
    })
  }
  await page.goto('/sales/new')
  await expect(page.getByRole('heading', { name: 'Nova venda' })).toBeVisible({
    timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
  })
  if (addToCart) {
    await page.getByRole('button', { name: 'Adicionar Taça de morango' }).click()
    await page
      .getByRole('dialog', { name: 'Taça de morango' })
      .getByRole('button', { name: 'Adicionar ao carrinho' })
      .click()
    if (paymentMethodLabel) {
      await page.getByRole('radio', { name: paymentMethodLabel }).click()
      await expect(page.getByRole('button', { name: 'Registrar pedido' })).toBeEnabled({
        timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
      })
    } else {
      await expect(page.getByText('R$ 20,00').first()).toBeVisible({
        timeout: INITIAL_PAGE_READY_TIMEOUT_MS,
      })
    }
  }
}

/** Moves the keyboard focus forward until it reaches the target. */
async function tabTo(page: Page, target: Locator) {
  for (let step = 0; step < 20; step += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  await expect(target).toBeFocused()
}
