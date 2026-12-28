import { expect, test } from '../../playwright'
import {
  salePackagingResponse,
  type PdvResaleProductJson,
} from '../../fixtures/pdv-module-fixture'

const byBrandWater: PdvResaleProductJson = {
  productId: '11111111-1111-4111-8111-111111111113',
  name: 'Água mineral',
  unit: 'un',
  kind: 'resale',
  stockControl: 'by-brand',
  isActive: true,
  isAvailable: true,
  sizes: [],
  salePackagings: [],
  resaleBrands: [
    {
      brandId: '22222222-2222-4222-8222-222222222221',
      name: 'Crystal',
      isActive: true,
      isAvailable: true,
      salePackagings: [
        salePackagingResponse('33333333-3333-4333-8333-333333333331', 'Unidade', 1, 6),
        salePackagingResponse(
          '33333333-3333-4333-8333-333333333332',
          'Pack com 6',
          6,
          30,
        ),
      ],
    },
    {
      brandId: '22222222-2222-4222-8222-222222222222',
      name: 'Bonafont',
      isActive: true,
      isAvailable: true,
      salePackagings: [
        salePackagingResponse('33333333-3333-4333-8333-333333333333', 'Unidade', 1, 5),
      ],
    },
  ],
}

test('denies Operators access to discount creation', async ({
  page,
  identityFixture,
}) => {
  await identityFixture.mockOperatorSession()
  await identityFixture.mockOperatorAccount()
  await page.goto('/discounts/new')
  await expect(page).toHaveURL('/access-denied')
  await expect(page.getByRole('heading', { name: 'Acesso negado' })).toBeVisible()
})

test('renders the Combo create page for a Manager', async ({ page, identityFixture }) => {
  await identityFixture.mockManagerSession()
  await identityFixture.mockManagerAccount()
  await page.route('**/discounts/catalog**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [], page: 1, pageSize: 50, total: 0, totalPages: 0 }),
    })
  })
  await page.goto('/discounts/new')
  await expect(page.getByRole('heading', { name: 'Adicionar desconto' })).toBeVisible()
  await expect(page.getByLabel('Nome do combo')).toBeVisible()
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  const productDialog = page.getByRole('dialog', { name: 'Adicionar produto' })
  await expect(productDialog).toBeVisible()
  const portionsFilter = productDialog.getByRole('button', { name: 'Porções' })
  await portionsFilter.click()
  await expect(portionsFilter).toHaveAttribute('aria-pressed', 'true')
  await expect(portionsFilter).toHaveClass(/bg-primary/)
  await expect(productDialog.getByRole('button', { name: 'Todos' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
})

test('configures a single-stock resale product with its only sale packaging', async ({
  page,
  identityFixture,
}) => {
  await identityFixture.mockManagerSession()
  await identityFixture.mockManagerAccount()
  await page.route('**/discounts/catalog**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        items: [
          {
            productId: 'resale-cup',
            name: 'Copo 300 ml',
            unit: 'un',
            kind: 'resale',
            stockControl: 'single',
            isActive: true,
            isAvailable: true,
            sizes: [],
            salePackagings: [salePackagingResponse('packaging-cup', 'Unidade', 1, 4.5)],
            resaleBrands: [],
          },
        ],
        page: 1,
        pageSize: 50,
        total: 1,
        totalPages: 1,
      }),
    })
  })

  await page.goto('/discounts/new')
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  const productDialog = page.getByRole('dialog', { name: 'Adicionar produto' })
  await productDialog.getByRole('button', { name: 'Revendas' }).click()
  await productDialog.getByRole('button', { name: 'Copo 300 ml' }).click()
  const packaging = productDialog.getByRole('radio', { name: 'Unidade' })
  await expect(packaging).toHaveAccessibleDescription('1 un · R$ 4,50')
  await expect(packaging).toBeChecked()
  await expect(
    productDialog.getByRole('button', { name: 'Adicionar ao combo' }),
  ).toBeEnabled()
})

test('selects one resale brand and its packaging with radio controls', async ({
  page,
  identityFixture,
}) => {
  await identityFixture.mockManagerSession()
  await identityFixture.mockManagerAccount()
  await page.route('**/discounts/catalog**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        items: [byBrandWater],
        page: 1,
        pageSize: 50,
        total: 1,
        totalPages: 1,
      }),
    })
  })

  await page.goto('/discounts/new')
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  const productDialog = page.getByRole('dialog', { name: 'Adicionar produto' })
  await productDialog.getByRole('button', { name: 'Revendas' }).click()
  await productDialog.getByRole('button', { name: 'Água mineral' }).click()

  const crystalRadio = productDialog.getByRole('radio', { name: 'Crystal' })
  const bonafontRadio = productDialog.getByRole('radio', { name: 'Bonafont' })
  await expect(crystalRadio).toBeVisible()
  await expect(bonafontRadio).toBeVisible()
  await expect(crystalRadio).not.toBeChecked()
  await expect(bonafontRadio).not.toBeChecked()

  await crystalRadio.check()
  await expect(crystalRadio).toBeChecked()
  await expect(bonafontRadio).not.toBeChecked()

  await bonafontRadio.check()
  await expect(crystalRadio).not.toBeChecked()
  await expect(bonafontRadio).toBeChecked()
})

test('saves a By-brand resale component with the chosen sale packaging', async ({
  page,
  identityFixture,
}) => {
  const createdBodies: unknown[] = []
  await identityFixture.mockManagerSession()
  await identityFixture.mockManagerAccount()
  await page.setViewportSize({ width: 1440, height: 1050 })
  await page.route('**/discounts/catalog**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        items: [
          byBrandWater,
          {
            productId: '11111111-1111-4111-8111-111111111111',
            name: 'Açaí 500 ml',
            kind: 'portion',
            stockControl: 'single',
            isActive: true,
            isAvailable: true,
            sizes: [
              {
                sizeId: '11111111-1111-4111-8111-111111111112',
                name: '500 ml',
                quantity: 500,
                basePrice: 14,
                isActive: true,
                isAvailable: true,
                accompaniments: [],
              },
            ],
            salePackagings: [],
            resaleBrands: [],
          },
        ],
        page: 1,
        pageSize: 50,
        total: 2,
        totalPages: 1,
      }),
    })
  })
  await page.route('**/discounts?*', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [], page: 1, pageSize: 10, total: 0, totalPages: 0 }),
    })
  })
  await page.route('**/discounts', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    createdBodies.push(route.request().postDataJSON())
    await route.fulfill({
      contentType: 'application/json',
      status: 201,
      body: JSON.stringify({
        combo: {
          components: [],
          createdAt: '2026-08-01T12:00:00.000Z',
          establishmentId: 'establishment-1',
          fixedPrice: 35,
          id: 'combo-1',
          name: 'Combo Açaí + Água',
          status: 'active',
          type: 'combo',
          updatedAt: '2026-08-01T12:00:00.000Z',
        },
        components: [],
        normalPrice: 44,
        savings: 9,
      }),
    })
  })

  await page.goto('/discounts/new')
  const openButton = page.getByRole('button', { name: 'Adicionar produto' })
  await openButton.click()
  const productDialog = page.getByRole('dialog', { name: 'Adicionar produto' })
  await productDialog.getByRole('button', { name: 'Açaí 500 ml' }).click()
  await productDialog.getByRole('button', { name: 'Adicionar ao combo' }).click()

  await openButton.click()
  const addButton = productDialog.getByRole('button', { name: 'Adicionar ao combo' })
  await productDialog.getByRole('button', { name: 'Água mineral' }).click()
  await expect(productDialog.getByRole('radiogroup', { name: 'Embalagem' })).toHaveCount(
    0,
  )
  await expect(addButton).toBeDisabled()
  await productDialog.getByRole('radio', { name: 'Crystal' }).check()
  await expect(
    productDialog.getByRole('radio', { name: 'Crystal' }),
  ).toHaveAccessibleDescription('2 embalagens')
  await expect(
    productDialog.getByRole('radiogroup', { name: 'Embalagem' }),
  ).toHaveAccessibleDescription('O combo exige exatamente esta embalagem.')
  await expect(addButton).toBeDisabled()

  // Keyboard: arrows move the single selection inside the packaging group.
  const unit = productDialog.getByRole('radio', { name: 'Unidade' })
  const pack = productDialog.getByRole('radio', { name: 'Pack com 6' })
  await unit.focus()
  await page.keyboard.press('Space')
  await expect(unit).toBeChecked()
  await page.keyboard.press('ArrowRight')
  await expect(pack).toBeChecked()
  await expect(pack).toBeFocused()
  await expect(pack).toHaveAccessibleDescription('6 un · R$ 30,00')
  await expect(productDialog.getByRole('button', { name: /Água mineral/ })).toContainText(
    'Revenda · Crystal · Pack com 6',
  )
  await addButton.click()
  await expect(page.getByText('Água mineral · Crystal · Pack com 6')).toBeVisible()

  await page.getByLabel('Nome do combo').fill('Combo Açaí + Água')
  await page.getByLabel('Preço do combo').fill('35')
  await page.getByRole('button', { name: 'Criar combo' }).click()

  await expect(page).toHaveURL(/\/discounts(?:\?|$)/)
  expect(createdBodies).toEqual([
    {
      name: 'Combo Açaí + Água',
      status: 'active',
      fixedPrice: 35,
      components: [
        {
          kind: 'portion',
          productId: '11111111-1111-4111-8111-111111111111',
          quantity: 1,
          sizeId: '11111111-1111-4111-8111-111111111112',
          accompanimentIds: [],
        },
        {
          kind: 'resale',
          productId: '11111111-1111-4111-8111-111111111113',
          quantity: 1,
          brandId: '22222222-2222-4222-8222-222222222221',
          salePackagingId: '33333333-3333-4333-8333-333333333332',
        },
      ],
    },
  ])
})

test('configures a portion product with its active filter state', async ({
  page,
  identityFixture,
}) => {
  await identityFixture.mockManagerSession()
  await identityFixture.mockManagerAccount()
  await page.route('**/discounts/catalog**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        items: [
          {
            productId: 'portion-acai',
            name: 'Açaí 500 ml',
            kind: 'portion',
            stockControl: 'single',
            isActive: true,
            isAvailable: true,
            sizes: [
              {
                sizeId: 'portion-acai-500',
                name: '500 ml',
                quantity: 500,
                basePrice: 14,
                isActive: true,
                isAvailable: true,
                accompaniments: [],
              },
            ],
            salePackagings: [],
            resaleBrands: [],
          },
        ],
        page: 1,
        pageSize: 50,
        total: 1,
        totalPages: 1,
      }),
    })
  })

  await page.goto('/discounts/new')
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  const productDialog = page.getByRole('dialog', { name: 'Adicionar produto' })
  const portionsFilter = productDialog.getByRole('button', { name: 'Porções' })
  await portionsFilter.click()
  await expect(portionsFilter).toHaveClass(/bg-primary/)
  await productDialog.getByRole('button', { name: 'Açaí 500 ml' }).click()
  await expect(
    productDialog.getByRole('button', { name: /500 ml R\$ 14,00/ }),
  ).toBeVisible()
  await productDialog.getByRole('button', { name: '500 ml R$ 14,00' }).click()
  await productDialog.getByRole('button', { name: 'Adicionar ao combo' }).click()

  const removeButton = page.getByRole('button', { name: 'Remover Açaí 500 ml' })
  await removeButton.click()
  const removalDialog = page.getByRole('alertdialog', {
    name: 'Remover produto do Combo?',
  })
  await expect(removalDialog).toContainText(
    'O produto Açaí 500 ml será removido da composição.',
  )
  await removalDialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(removeButton).toBeVisible()

  await removeButton.click()
  await page
    .getByRole('alertdialog', { name: 'Remover produto do Combo?' })
    .getByRole('button', { name: 'Remover produto' })
    .click()
  await expect(removeButton).toHaveCount(0)
  await expect(page.getByText('Nenhum produto adicionado.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Adicionar produto' })).toBeFocused()
})

for (const viewport of [
  { width: 1481, height: 1050, name: 'desktop' },
  { width: 390, height: 844, name: 'narrow' },
]) {
  test(`reveals disabled picker rows for a search and keeps them unselectable at ${viewport.name} viewport`, async ({
    page,
    identityFixture,
  }) => {
    const diagnostics: string[] = []
    const catalogQueries: URLSearchParams[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') diagnostics.push(message.text())
    })
    page.on('requestfailed', (request) => diagnostics.push(request.url()))
    const availableProduct = {
      productId: 'portion-acai',
      name: 'Açaí tradicional',
      kind: 'portion',
      stockControl: 'single',
      isActive: true,
      isAvailable: true,
      availability: 'available',
      sizes: [
        {
          sizeId: 'portion-acai-500',
          name: '500 ml',
          quantity: 500,
          basePrice: 14,
          isActive: true,
          isAvailable: true,
          accompaniments: [],
        },
      ],
      salePackagings: [],
      resaleBrands: [],
    }
    const outOfStockProduct = {
      productId: 'resale-out-of-stock',
      name: 'Pote de açaí 1 L',
      kind: 'resale',
      stockControl: 'single',
      isActive: true,
      isAvailable: false,
      availability: 'out_of_stock',
      sizes: [],
      salePackagings: [salePackagingResponse('packaging-pot', 'Unidade', 1, 28, false)],
      resaleBrands: [],
    }
    const missingPriceProduct = {
      ...outOfStockProduct,
      productId: 'resale-missing-price',
      name: 'Pote de açaí 500 ml',
      availability: 'missing_price',
      salePackagings: [],
    }
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await page.setViewportSize(viewport)
    await page.route('**/discounts/catalog**', async (route) => {
      const query = new URL(route.request().url()).searchParams
      catalogQueries.push(query)
      const items = query.get('search')
        ? [availableProduct, outOfStockProduct, missingPriceProduct]
        : [availableProduct]
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          items,
          page: 1,
          pageSize: 50,
          total: items.length,
          totalPages: 1,
        }),
      })
    })

    await page.goto('/discounts/new')
    await page.getByRole('button', { name: 'Adicionar produto' }).click()
    const productDialog = page.getByRole('dialog', { name: 'Adicionar produto' })
    await expect(
      productDialog.getByRole('button', { name: /Açaí tradicional/ }),
    ).toBeVisible()
    await expect(productDialog.getByText('Sem estoque')).toHaveCount(0)
    await expect(productDialog.getByText('Sem preço', { exact: true })).toHaveCount(0)

    const requestsBeforeSearch = catalogQueries.length
    await productDialog
      .getByRole('textbox', { name: 'Buscar produtos' })
      .pressSequentially('  açaí ', { delay: 40 })
    const outOfStockRow = productDialog.getByRole('button', { name: /Pote de açaí 1 L/ })
    const missingPriceRow = productDialog.getByRole('button', {
      name: /Pote de açaí 500 ml/,
    })
    await expect(outOfStockRow).toBeVisible()
    expect(
      catalogQueries.slice(requestsBeforeSearch).map((query) => query.get('search')),
    ).toEqual(['açaí'])
    await expect(outOfStockRow).toHaveAttribute('aria-disabled', 'true')
    await expect(outOfStockRow).not.toHaveAttribute('aria-pressed', /.*/)
    await expect(outOfStockRow).toHaveAccessibleDescription('Sem estoque')
    await expect(missingPriceRow).toHaveAccessibleDescription('Sem preço')
    await expect(outOfStockRow).toContainText('Sem estoque')
    await expect(missingPriceRow).toContainText('Sem preço')

    const emptyConfiguration = productDialog.getByText(
      'Selecione um produto para configurar.',
    )
    await outOfStockRow.click({ force: true })
    await expect(emptyConfiguration).toBeVisible()
    await missingPriceRow.focus()
    await expect(missingPriceRow).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await expect(emptyConfiguration).toBeVisible()
    await expect(missingPriceRow).toBeFocused()
    await expect(missingPriceRow).not.toHaveAttribute('aria-pressed', /.*/)
    await expect(
      productDialog.getByRole('button', { name: 'Adicionar ao combo' }),
    ).toBeDisabled()

    await productDialog.getByRole('button', { name: /Açaí tradicional/ }).click()
    await expect(
      productDialog.getByRole('heading', { name: 'Açaí tradicional' }),
    ).toBeVisible()
    await outOfStockRow.click({ force: true })
    await expect(
      productDialog.getByRole('heading', { name: 'Açaí tradicional' }),
    ).toBeVisible()

    const requestsBeforeClear = catalogQueries.length
    await productDialog.getByRole('textbox', { name: 'Buscar produtos' }).fill('')
    await expect(outOfStockRow).toHaveCount(0)
    // The cached default list shows before its background refetch reaches the route.
    await expect.poll(() => catalogQueries.length).toBeGreaterThan(requestsBeforeClear)
    expect(
      catalogQueries.slice(requestsBeforeClear).map((query) => query.get('search')),
    ).toEqual([null])
    expect(diagnostics).toEqual([])
  })
}

test('drops the searched rows while an uncached default list loads after clearing the search', async ({
  page,
  identityFixture,
}) => {
  const baseProduct = {
    kind: 'resale',
    stockControl: 'single',
    isActive: true,
    sizes: [],
    salePackagings: [salePackagingResponse('packaging-pot', 'Unidade', 1, 28)],
    resaleBrands: [],
  }
  const availableProduct = {
    ...baseProduct,
    productId: 'resale-available',
    name: 'Açaí pronto',
    isAvailable: true,
    availability: 'available',
  }
  const outOfStockProduct = {
    ...baseProduct,
    productId: 'resale-out-of-stock',
    name: 'Pote de açaí 1 L',
    isAvailable: false,
    availability: 'out_of_stock',
  }
  let releaseDefaultList: () => void = () => undefined
  const defaultListGate = new Promise<void>((resolve) => {
    releaseDefaultList = resolve
  })
  let isDefaultListRequested = false
  await identityFixture.mockManagerSession()
  await identityFixture.mockManagerAccount()
  await page.setViewportSize({ width: 1481, height: 1050 })
  await page.route('**/discounts/catalog**', async (route) => {
    const query = new URL(route.request().url()).searchParams
    const isSearching = Boolean(query.get('search'))
    if (!isSearching && query.get('kind') === 'resale') {
      isDefaultListRequested = true
      await defaultListGate
    }
    const items = isSearching ? [availableProduct, outOfStockProduct] : [availableProduct]
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        items,
        page: 1,
        pageSize: 50,
        total: items.length,
        totalPages: 1,
      }),
    })
  })

  await page.goto('/discounts/new')
  await page.getByRole('button', { name: 'Adicionar produto' }).click()
  const productDialog = page.getByRole('dialog', { name: 'Adicionar produto' })
  const searchInput = productDialog.getByRole('textbox', { name: 'Buscar produtos' })
  await expect(productDialog.getByText('Açaí pronto')).toBeVisible()
  await searchInput.fill('açaí')
  await expect(productDialog.getByText('Pote de açaí 1 L')).toBeVisible()
  await productDialog.getByRole('button', { name: 'Revendas' }).click()
  await expect(productDialog.getByText('Pote de açaí 1 L')).toBeVisible()

  await searchInput.fill('')
  await expect.poll(() => isDefaultListRequested).toBe(true)
  // The default request is still pending: no searched row may remain on screen.
  expect(await productDialog.getByText('Pote de açaí 1 L').count()).toBe(0)
  expect(await productDialog.getByText('Sem estoque').count()).toBe(0)

  releaseDefaultList()
  await expect(productDialog.getByText('Açaí pronto')).toBeVisible()
  await expect(productDialog.getByText('Pote de açaí 1 L')).toHaveCount(0)
})
