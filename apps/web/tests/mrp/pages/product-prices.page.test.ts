import {
  ProductFaker,
  ProductSizeFaker,
  SalePackagingFaker,
} from '@balcato/core/mrp/domain/entities/fakers'

import { expect, test } from '../../playwright'

const PRODUCT_ID = 'product-pricing-1'
const SIZE_ID = 'size-small'

const PORTION_PRODUCT = ProductFaker.fake({
  id: PRODUCT_ID,
  establishmentId: 'establishment-1',
  name: 'Açaí especial',
  unit: 'ml',
  categories: ['portion'],
  stockControl: 'single',
  status: 'active',
})

const PORTION_SIZE = ProductSizeFaker.fake({
  id: SIZE_ID,
  establishmentId: 'establishment-1',
  productId: PRODUCT_ID,
  name: '300 ml',
  quantity: 300,
  price: 18.5,
  isActive: true,
})

const RESALE_PRODUCT = ProductFaker.fake({
  id: PRODUCT_ID,
  establishmentId: 'establishment-1',
  name: 'Pote de açaí',
  unit: 'un',
  categories: ['resale'],
  stockControl: 'single',
  status: 'active',
})

const UNIT_PACKAGING = SalePackagingFaker.fake({
  id: 'packaging-unit',
  establishmentId: 'establishment-1',
  productId: PRODUCT_ID,
  name: 'Unidade',
  quantity: 1,
  price: 12,
})

const PACK_PACKAGING = SalePackagingFaker.fake({
  id: 'packaging-pack',
  establishmentId: 'establishment-1',
  productId: PRODUCT_ID,
  name: 'Pack com 6',
  quantity: 6,
  price: 60,
  position: 1,
})

const FROOTY = {
  id: 'brand-frooty',
  establishmentId: 'establishment-1',
  productId: PRODUCT_ID,
  name: 'Frooty',
  unit: 'un',
  packageQuantity: 2,
  packagePrice: 20,
  isPrimary: true,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
}

const DUPLICATE_NAME_MESSAGE = 'Já existe uma embalagem com este nome neste produto.'

test.describe('ProductPricesPage', () => {
  test('redirects anonymous access and preserves the semantic product path', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1560, height: 1178 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await page.waitForURL(/\/login\?returnTo=/)
    await expect(page).toHaveURL(/\/login\?returnTo=/)
    expect(new URL(page.url()).searchParams.get('returnTo')).toBe(
      `/products/${PRODUCT_ID}/prices`,
    )
  })

  test('renders a populated Portion table at the canonical URL', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    const consoleErrors: string[] = []
    const failedRequests: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('requestfailed', (request) => {
      failedRequests.push(`${request.method()} ${request.url()}`)
    })
    const { requests } = await mrpFixture.mockProductPricing({
      respond: () => ({ body: portionPricingResponse([PORTION_SIZE]) }),
    })

    await page.setViewportSize({ width: 1560, height: 1178 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)

    await expect(page).toHaveURL(`/products/${PRODUCT_ID}/prices`)
    await expect(page.getByRole('heading', { name: PORTION_PRODUCT.name })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Tamanhos e preços' })).toBeVisible()
    await expect(page.getByRole('row', { name: /300 ml.*300 ml/ })).toBeVisible()
    await expect(page.getByRole('cell', { name: 'R$ 18,50' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Lucro' })).toBeVisible()
    await expect(page.getByRole('cell', { name: 'R$ 11,00' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Editar 300 ml' })).toBeVisible()
    expect(requests[0]?.method).toBe('GET')
    expect(requests[0]?.url.pathname).toBe(`/products/${PRODUCT_ID}/pricing`)
    expect(consoleErrors).toEqual([])
    expect(failedRequests).toEqual([])
  })

  test('lets Operators read configured sizes without pricing management controls', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockOperatorSession()
    await identityFixture.mockOperatorAccount()
    await mrpFixture.mockProductPricing({
      respond: () => ({ body: portionPricingResponse([PORTION_SIZE]) }),
    })

    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await expect(page).toHaveURL(`/products/${PRODUCT_ID}/prices`)
    await expect(page.getByRole('heading', { name: PORTION_PRODUCT.name })).toBeVisible()
    await expect(page.getByRole('row', { name: /300 ml.*300 ml/ })).toBeVisible()
    await expect(page.getByRole('cell', { name: 'R$ 18,50' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Adicionar tamanho/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Editar 300 ml' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Remover 300 ml' })).toHaveCount(0)
  })

  test('keeps accompaniment pricing in Link/Edit and retains sale packagings for combined products', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    const accompanimentOnlyProduct = ProductFaker.fake({
      id: 'product-accompaniment-only',
      name: 'Granola',
      categories: ['accompaniment'],
      stockControl: 'single',
    })
    const combinedProduct = ProductFaker.fake({
      id: 'product-accompaniment-resale',
      name: 'Granola em pote',
      categories: ['accompaniment', 'resale'],
      stockControl: 'single',
    })
    await mrpFixture.mockProductPricing({
      respond: (request) => {
        const isCombined = request.url.pathname.includes(combinedProduct.id)
        const product = isCombined ? combinedProduct : accompanimentOnlyProduct
        return {
          body: {
            product,
            mode: isCombined ? 'resale-single' : 'accompaniment',
            sizes: [],
            salePackagingLists: isCombined
              ? [
                  {
                    isPrimaryBrand: false,
                    salePackagings: [{ ...UNIT_PACKAGING, price: 15 }],
                  },
                ]
              : [],
            accompanimentPrice: 4,
            suggestedAccompanimentPrice: null,
          },
        }
      },
    })
    await mrpFixture.mockGlobalAccompaniment({
      respond: (request) => {
        const product = request.url.pathname.includes(combinedProduct.id)
          ? combinedProduct
          : accompanimentOnlyProduct
        return {
          body: {
            accompanimentProductId: product.id,
            accompanimentProductName: product.name,
            isGlobal: false,
            unit: product.unit,
            salePrice: 4,
          },
        }
      },
    })
    await page.route('**/products/**', async (route) => {
      const { pathname } = new URL(route.request().url())
      if (pathname === `/products/${accompanimentOnlyProduct.id}/stock`) {
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            product: accompanimentOnlyProduct,
            stockQuantity: 0,
            stockSituation: 'normal',
            brands: [],
          }),
        })
        return
      }
      if (pathname === `/products/${accompanimentOnlyProduct.id}/stock-transactions`) {
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ items: [], page: 1, limit: 5, total: 0 }),
        })
        return
      }
      await route.fallback()
    })

    await page.goto(`/products/${accompanimentOnlyProduct.id}/prices`)
    await expect(page).toHaveURL(`/products/${accompanimentOnlyProduct.id}/stock`)
    await expect(
      page.getByRole('heading', { name: accompanimentOnlyProduct.name }),
    ).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Preços' })).toHaveCount(0)
    await expect(page.getByLabel('Preço do acompanhamento')).toHaveCount(0)

    await page.goto(`/products/${combinedProduct.id}/prices`)
    await expect(page.getByRole('heading', { name: combinedProduct.name })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Preços' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Preço de revenda' })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Preço de revenda' })).toHaveValue(
      '15,00',
    )
    await expect(page.getByLabel('Preço do acompanhamento')).toHaveCount(0)
  })

  test('focuses the validated size destination after the pricing card loads', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mrpFixture.mockProductPricing({
      respond: () => ({ body: portionPricingResponse([PORTION_SIZE]) }),
    })

    await page.goto(`/products/${PRODUCT_ID}/prices?focus=sizes`)

    const heading = page.getByRole('heading', { name: 'Tamanhos e preços' })
    await expect(heading).toBeVisible()
    await expect(heading.locator('xpath=ancestor::section[1]')).toBeFocused()
  })

  test('covers a populated Portion table with horizontal scrolling at 390x844', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mrpFixture.mockProductPricing({
      respond: () => ({ body: portionPricingResponse([PORTION_SIZE]) }),
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)

    await expect(page.getByRole('heading', { name: PORTION_PRODUCT.name })).toBeVisible()
    await expect(page.getByRole('row', { name: /300 ml.*300 ml/ })).toBeVisible()
    const tableViewport = page.getByRole('table').locator('..')
    await expect
      .poll(() =>
        tableViewport.evaluate((element) => element.scrollWidth > element.clientWidth),
      )
      .toBe(true)
  })

  test('covers the supplied Portion references after the label correction', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mrpFixture.mockProductPricing({
      respond: () => ({ body: portionPricingResponse([PORTION_SIZE]) }),
    })

    await page.setViewportSize({ width: 1560, height: 1178 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await expect(page.getByRole('heading', { name: PORTION_PRODUCT.name })).toBeVisible()
    await expect(page.getByRole('row', { name: /300 ml.*300 ml/ })).toBeVisible()

    const addButton = page.getByRole('button', { name: 'Adicionar tamanho' })
    await addButton.click()
    const addDialog = page.getByRole('dialog', { name: 'Adicionar tamanho' })
    await expect(addDialog).toBeVisible()
    await addDialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(addDialog).toBeHidden()
    await expect(addButton).toBeFocused()

    const editButton = page.getByRole('button', { name: 'Editar 300 ml' })
    await editButton.click()
    const editDialog = page.getByRole('dialog', { name: 'Editar tamanho' })
    await expect(editDialog).toBeVisible()
    await editDialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(editDialog).toBeHidden()
    await expect(editButton).toBeFocused()

    const removeButton = page.getByRole('button', { name: 'Remover 300 ml' })
    await removeButton.click()
    const removeDialog = page.getByRole('dialog', { name: 'Remover tamanho?' })
    await expect(removeDialog).toBeVisible()
  })

  test('covers the supplied Single-stock Resale reference', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mrpFixture.mockProductPricing({
      respond: () => ({ body: resalePricingResponse() }),
    })

    await page.setViewportSize({ width: 1560, height: 1178 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await expect(
      page.getByRole('heading', { name: 'Embalagens de venda (2)' }),
    ).toBeVisible()
    await expect(
      page.getByRole('row', { name: /Pack com 6.*6 un.*R\$\s60,00.*Ativa/ }),
    ).toBeVisible()
  })

  test('covers Portion loading at desktop', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let finishLoading: (() => void) | undefined
    await mrpFixture.mockProductPricing({
      respond: () =>
        new Promise((resolve) => {
          finishLoading = () => resolve({ body: portionPricingResponse([PORTION_SIZE]) })
        }),
    })

    await page.setViewportSize({ width: 1560, height: 1178 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await expect(
      page.getByRole('status', { name: 'Carregando preços do produto' }),
    ).toBeVisible()
    // The loading state renders before the mocked request reaches its handler.
    await expect.poll(() => finishLoading).toBeDefined()
    finishLoading?.()
    await expect(page.getByRole('heading', { name: 'Tamanhos e preços' })).toBeVisible()
  })

  test('covers Portion loading at 390x844', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let finishLoading: (() => void) | undefined
    await mrpFixture.mockProductPricing({
      respond: () =>
        new Promise((resolve) => {
          finishLoading = () => resolve({ body: portionPricingResponse([PORTION_SIZE]) })
        }),
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await expect(
      page.getByRole('status', { name: 'Carregando preços do produto' }),
    ).toBeVisible()
    // The loading state renders before the mocked request reaches its handler.
    await expect.poll(() => finishLoading).toBeDefined()
    finishLoading?.()
    await expect(page.getByRole('heading', { name: 'Tamanhos e preços' })).toBeVisible()
  })

  test('covers Portion read error/retry and empty at desktop', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let calls = 0
    await mrpFixture.mockProductPricing({
      respond: () => {
        calls += 1
        return calls === 1
          ? { body: { message: 'pricing unavailable' }, status: 503 }
          : { body: portionPricingResponse([]) }
      },
    })

    await page.setViewportSize({ width: 1560, height: 1178 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await expect(page.getByText('Não foi possível carregar os preços')).toBeVisible()
    await page.getByRole('button', { name: 'Tentar novamente' }).click()
    await expect(page.getByText('Nenhum tamanho cadastrado')).toBeVisible()
  })

  test('covers Portion read error/retry and empty at 390x844', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let calls = 0
    await mrpFixture.mockProductPricing({
      respond: () => {
        calls += 1
        return calls === 1
          ? { body: { message: 'pricing unavailable' }, status: 503 }
          : { body: portionPricingResponse([]) }
      },
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await expect(page.getByText('Não foi possível carregar os preços')).toBeVisible()
    await page.getByRole('button', { name: 'Tentar novamente' }).click()
    await expect(page.getByText('Nenhum tamanho cadastrado')).toBeVisible()
  })

  test('covers size validation, pending and mutation-error recovery at 390x844', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let sizes = [] as (typeof PORTION_SIZE)[]
    let postCalls = 0
    let finishPending: (() => void) | undefined
    await mrpFixture.mockProductPricing({
      respond: ({ method, body }) => {
        if (method === 'POST') {
          postCalls += 1
          if (postCalls === 1) {
            return new Promise((resolve) => {
              finishPending = () => {
                sizes = [
                  ProductSizeFaker.fake({
                    id: 'size-pending',
                    establishmentId: 'establishment-1',
                    productId: PRODUCT_ID,
                    name: String((body as { name: string }).name),
                    quantity: Number((body as { quantity: number }).quantity),
                    price: Number((body as { price: number }).price),
                  }),
                ]
                resolve({ body: portionPricingResponse(sizes), status: 201 })
              }
            })
          }
          return { body: { message: 'Não foi possível salvar o tamanho' }, status: 503 }
        }
        return { body: portionPricingResponse(sizes) }
      },
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await page.getByRole('button', { name: 'Adicionar primeiro tamanho' }).click()
    const dialog = page.getByRole('dialog', { name: 'Adicionar tamanho' })
    await dialog.getByLabel('Quantidade').fill('0')
    await dialog.getByLabel('Preço').fill('-1')
    await dialog.getByRole('button', { name: 'Adicionar tamanho' }).click()
    await expect(dialog.getByRole('alert')).toHaveCount(3)

    await dialog.getByLabel('Nome').fill('500 ml')
    await dialog.getByLabel('Quantidade').fill('500')
    await dialog.getByLabel('Preço').fill('22,50')
    await dialog.getByRole('button', { name: 'Adicionar tamanho' }).click()
    await expect(dialog.getByRole('button', { name: 'Salvando…' })).toBeVisible()

    await expect.poll(() => finishPending).toBeDefined()
    finishPending?.()
    await expect(dialog).toBeHidden()
    await page.getByRole('button', { name: 'Adicionar tamanho' }).click()
    const mutationErrorDialog = page.getByRole('dialog', { name: 'Adicionar tamanho' })
    await mutationErrorDialog.getByLabel('Nome').fill('600 ml')
    await mutationErrorDialog.getByLabel('Quantidade').fill('600')
    await mutationErrorDialog.getByLabel('Preço').fill('24,50')
    await mutationErrorDialog.getByRole('button', { name: 'Adicionar tamanho' }).click()
    await expect(mutationErrorDialog.getByRole('alert')).toBeVisible()
  })

  test('retains invalid add values and submits a new size through the mocked REST contract', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let sizes = [] as (typeof PORTION_SIZE)[]
    const { requests } = await mrpFixture.mockProductPricing({
      respond: ({ method, url, body }) => {
        if (method === 'POST' && url.pathname.endsWith('/sizes')) {
          sizes = [
            ProductSizeFaker.fake({
              id: 'size-new',
              establishmentId: 'establishment-1',
              productId: PRODUCT_ID,
              name: String((body as { name: string }).name),
              quantity: Number((body as { quantity: number }).quantity),
              price: Number((body as { price: number }).price),
            }),
          ]
          return { body: portionPricingResponse(sizes), status: 201 }
        }
        return { body: portionPricingResponse(sizes) }
      },
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await page.getByRole('button', { name: 'Adicionar primeiro tamanho' }).click()
    const dialog = page.getByRole('dialog', { name: 'Adicionar tamanho' })
    await expect(dialog.getByLabel('Nome')).toBeFocused()
    await dialog.getByLabel('Nome').fill('')
    await dialog.getByLabel('Quantidade').fill('0')
    await dialog.getByLabel('Preço').fill('-1')
    await dialog.getByRole('button', { name: 'Adicionar tamanho' }).click()
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('alert')).toHaveCount(3)
    await expect(dialog.getByLabel('Nome')).toHaveValue('')

    await dialog.getByLabel('Nome').fill('500 ml')
    await dialog.getByLabel('Quantidade').fill('500')
    await dialog.getByLabel('Preço').fill('22,50')
    await dialog.getByRole('button', { name: 'Adicionar tamanho' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole('row', { name: /500 ml.*500 ml/ })).toBeVisible()
    const request = requests.find(
      ({ method, url }) => method === 'POST' && url.pathname.endsWith('/sizes'),
    )
    expect(request?.body).toEqual({ name: '500 ml', quantity: 500, price: 22.5 })
  })

  test('supports edit, cancel, confirm removal and focus return', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let sizes = [PORTION_SIZE]
    const { requests } = await mrpFixture.mockProductPricing({
      respond: ({ method, body }) => {
        if (method === 'PATCH') {
          sizes = [{ ...PORTION_SIZE, name: String((body as { name: string }).name) }]
          return { body: portionPricingResponse(sizes) }
        }
        if (method === 'DELETE') {
          sizes = []
          return { body: null, status: 204 }
        }
        return { body: portionPricingResponse(sizes) }
      },
    })

    await page.setViewportSize({ width: 1560, height: 1178 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    const editButton = page.getByRole('button', { name: 'Editar 300 ml' })
    await editButton.click()
    const editDialog = page.getByRole('dialog', { name: 'Editar tamanho' })
    await editDialog.getByLabel('Nome').fill('300 ml família')
    await editDialog.getByRole('button', { name: 'Salvar alterações' }).click()
    await expect(editDialog).toBeHidden()
    await expect(page.getByRole('row', { name: /300 ml família.*300 ml/ })).toBeVisible()

    const removeButton = page.getByRole('button', { name: 'Remover 300 ml família' })
    await removeButton.click()
    const removeDialog = page.getByRole('dialog', { name: 'Remover tamanho?' })
    await removeDialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(removeDialog).toBeHidden()
    await expect(removeButton).toBeFocused()

    await removeButton.click()
    await removeDialog.getByRole('button', { name: 'Remover tamanho' }).click()
    await expect(removeDialog).toBeHidden()
    await expect(page.getByText('Nenhum tamanho cadastrado')).toBeVisible()
    expect(requests.some(({ method }) => method === 'PATCH')).toBe(true)
    expect(requests.some(({ method }) => method === 'DELETE')).toBe(true)
  })

  test('recovers a Portion read error and renders the empty action', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let calls = 0
    await mrpFixture.mockProductPricing({
      respond: () => {
        calls += 1
        return calls === 1
          ? { body: { message: 'pricing unavailable' }, status: 503 }
          : { body: portionPricingResponse([]) }
      },
    })

    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await expect(page.getByText('Não foi possível carregar os preços')).toBeVisible()
    await page.getByRole('button', { name: 'Tentar novamente' }).click()
    await expect(page.getByText('Nenhum tamanho cadastrado')).toBeVisible()
  })

  test('switches a sale packaging off at once and reverts it when saving fails', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let isActive = true
    let patchCalls = 0
    const { requests } = await mrpFixture.mockProductPricing({
      respond: ({ method, body }) => {
        if (method === 'PATCH') {
          patchCalls += 1
          if (patchCalls === 2) {
            return { body: { message: 'Não foi possível salvar o status' }, status: 503 }
          }
          isActive = Boolean((body as { isActive: boolean }).isActive)
        }
        return {
          body: resalePricingResponse([{ ...UNIT_PACKAGING, isActive }, PACK_PACKAGING]),
        }
      },
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    const toggle = page.getByRole('switch', { name: 'Embalagem Unidade ativa' })
    await expect(toggle).toBeChecked()
    await expect(page.getByLabel('Quantidade por embalagem')).toHaveCount(0)
    await toggle.focus()
    await toggle.press('Space')

    await expect(toggle).not.toBeChecked()
    await expect(page.getByText('Inativa · fora do PDV')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // The switch changes before its request is sent, so wait for the request.
    await expect.poll(() => patchCalls).toBe(1)
    const request = requests.find(({ method }) => method === 'PATCH')
    expect(request?.url.pathname).toBe(
      `/products/${PRODUCT_ID}/sale-packagings/packaging-unit`,
    )
    expect(request?.body).toEqual({ isActive: false })

    await toggle.click()
    await expect(page.getByText('Não foi possível salvar o status')).toBeVisible()
    await expect(toggle).not.toBeChecked()
  })

  test('switches a single price off and back on', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let isActive = true
    const { requests } = await mrpFixture.mockProductPricing({
      respond: ({ method, body }) => {
        if (method === 'PATCH') {
          isActive = Boolean((body as { isActive: boolean }).isActive)
        }
        return { body: resalePricingResponse([{ ...UNIT_PACKAGING, isActive }]) }
      },
    })

    await page.goto(`/products/${PRODUCT_ID}/prices`)
    const toggle = page.getByRole('switch', {
      name: 'Preço de revenda: venda no PDV ativa',
    })
    await toggle.click()
    await expect(toggle).not.toBeChecked()
    await expect(page.getByText('Inativa · fora do PDV')).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
    await toggle.click()
    await expect(toggle).toBeChecked()
    // The switch changes before its request is sent, so wait for the request.
    await expect
      .poll(() => requests.filter(({ method }) => method === 'PATCH').length)
      .toBe(2)
    expect(
      requests.filter(({ method }) => method === 'PATCH').map(({ body }) => body),
    ).toEqual([{ isActive: false }, { isActive: true }])
  })

  test('saves a single price on leaving the field and keeps the focus', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let salePackagings: (typeof UNIT_PACKAGING)[] = []
    const { requests } = await mrpFixture.mockProductPricing({
      respond: ({ method, body }) => {
        if (method === 'POST' || method === 'PATCH') {
          salePackagings = [
            { ...UNIT_PACKAGING, price: (body as { price: number }).price },
          ]
        }
        return { body: resalePricingResponse(salePackagings) }
      },
    })

    await page.goto(`/products/${PRODUCT_ID}/prices`)
    const price = page.getByRole('textbox', { name: 'Preço de revenda' })
    await price.fill('4,50')
    await price.press('Tab')

    await expect(page.getByRole('switch')).toBeChecked()
    await expect(price).toHaveValue('4,50')
    // The first save must not remount the row under the keyboard user.
    await expect(
      page.getByRole('button', { name: 'Vender também em pacotes ou caixas' }),
    ).toBeFocused()

    await price.fill('5,00')
    await price.press('Enter')
    await expect(price).toHaveValue('5,00')
    await expect(price).toBeEnabled()

    await price.fill('9,00')
    await price.press('Escape')
    await expect(price).toHaveValue('5,00')

    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(
      requests
        .filter(({ method }) => method !== 'GET')
        .map(({ method, body }) => ({ method, body })),
    ).toEqual([
      { method: 'POST', body: { name: 'Unidade', quantity: 1, price: 4.5 } },
      { method: 'PATCH', body: { price: 5 } },
    ])
  })

  test('lists one price per brand in a table that fits from 1024px to desktop', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mrpFixture.mockProductPricing({
      respond: () => ({
        body: byBrandPricingResponse([
          {
            brand: FROOTY,
            isPrimaryBrand: true,
            salePackagings: [{ ...UNIT_PACKAGING, brandId: FROOTY.id }],
          },
          {
            brand: { ...FROOTY, id: 'brand-polpa', name: 'Polpa', isPrimary: false },
            isPrimaryBrand: false,
            salePackagings: [],
          },
        ]),
      }),
    })
    const price = page.getByRole('textbox', { name: 'Preço de revenda de Frooty' })
    const link = page
      .getByRole('button', { name: 'Vender também em pacotes ou caixas' })
      .first()
    const brand = page.getByRole('heading', { name: 'Frooty' })
    const card = page.locator('#sale-packagings')

    for (const width of [1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`/products/${PRODUCT_ID}/prices`)
      await expect(price).toHaveValue('12,00')
      await expect(page.getByRole('switch')).toBeChecked()
      await expect(page.getByRole('table')).toHaveCount(0)
      await expect(page.getByText('Fora do PDV', { exact: true })).toBeVisible()
      // The column headings only show where the brands fit side by side.
      for (const heading of ['Marca', 'Preço', 'Status']) {
        await expect(card.getByText(heading, { exact: true })).toBeVisible({
          visible: width >= 1280,
        })
      }

      const cardBox = await card.boundingBox()
      const linkBox = await link.boundingBox()
      const brandBox = await brand.boundingBox()
      expect(brandBox?.width).toBeGreaterThan(30)
      expect((linkBox?.x ?? 0) + (linkBox?.width ?? 0)).toBeLessThanOrEqual(
        (cardBox?.x ?? 0) + (cardBox?.width ?? 0),
      )
    }
  })

  test('adds a sale packaging and keeps the dialog values on invalid input and duplicate name at 390x844', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let salePackagings = [UNIT_PACKAGING]
    let postCalls = 0
    const { requests } = await mrpFixture.mockProductPricing({
      respond: ({ method }) => {
        if (method === 'POST') {
          postCalls += 1
          if (postCalls === 1) {
            return { body: { message: DUPLICATE_NAME_MESSAGE }, status: 409 }
          }
          salePackagings = [UNIT_PACKAGING, PACK_PACKAGING]
          return { body: resalePricingResponse(salePackagings), status: 201 }
        }
        return { body: resalePricingResponse(salePackagings) }
      },
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    const addButton = page.getByRole('button', {
      name: 'Vender também em pacotes ou caixas',
    })
    await addButton.click()
    const dialog = page.getByRole('dialog', { name: 'Adicionar embalagem de venda' })
    await expect(dialog.getByLabel('Nome')).toBeFocused()
    await dialog.getByLabel('Quantidade').fill('0')
    await dialog.getByRole('button', { name: 'Adicionar embalagem' }).click()

    await expect(dialog.getByRole('alert')).toHaveCount(3)
    await expect(dialog.getByLabel('Nome')).toBeFocused()
    await expect(dialog.getByLabel('Nome')).toHaveAttribute('aria-invalid', 'true')
    expect(requests.filter(({ method }) => method === 'POST')).toHaveLength(0)

    await dialog.getByLabel('Nome').fill('Pack com 6')
    await dialog.getByLabel('Quantidade').fill('6')
    await dialog.getByLabel('Preço de venda').fill('60,00')
    await expect(
      dialog.getByText('Cada Pack com 6 vendido baixa 6 un do estoque.'),
    ).toBeVisible()
    await dialog.getByRole('button', { name: 'Adicionar embalagem' }).click()

    await expect(dialog.getByRole('alert')).toHaveText(DUPLICATE_NAME_MESSAGE)
    await expect(dialog.getByLabel('Nome')).toBeFocused()
    await expect(dialog.getByLabel('Preço de venda')).toHaveValue('60,00')
    await dialog.getByRole('button', { name: 'Adicionar embalagem' }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByRole('row', { name: /Pack com 6/ })).toBeVisible()
    // The link is gone with the single price, so the card takes the focus.
    await expect(
      page.getByRole('region', { name: 'Embalagens de venda (2)' }),
    ).toBeFocused()
    expect(requests.find(({ method }) => method === 'POST')?.body).toEqual({
      name: 'Pack com 6',
      quantity: 6,
      price: 60,
    })
  })

  test('edits a sale packaging, including its status, through the dialog', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let salePackaging = PACK_PACKAGING
    const { requests } = await mrpFixture.mockProductPricing({
      respond: ({ method, body }) => {
        if (method === 'PATCH') {
          salePackaging = { ...salePackaging, ...(body as Partial<typeof salePackaging>) }
        }
        return { body: resalePricingResponse([salePackaging]) }
      },
    })

    await page.goto(`/products/${PRODUCT_ID}/prices`)
    const editButton = page.getByRole('button', { name: 'Editar Pack com 6' })
    await editButton.click()
    const dialog = page.getByRole('dialog', { name: 'Editar embalagem de venda' })
    await expect(dialog.getByText('Pack com 6 de Pote de açaí.')).toBeVisible()
    await dialog.getByLabel('Preço de venda').fill('57,50')
    await dialog.getByRole('switch').click()
    await expect(dialog.getByText('Inativa', { exact: true })).toBeVisible()
    await dialog.getByRole('button', { name: 'Salvar alterações' }).click()

    await expect(dialog).toBeHidden()
    await expect(
      page.getByRole('row', { name: /Pack com 6.*R\$\s57,50.*Inativa/ }),
    ).toBeVisible()
    await expect(editButton).toBeFocused()
    expect(requests.find(({ method }) => method === 'PATCH')?.body).toEqual({
      name: 'Pack com 6',
      quantity: 6,
      price: 57.5,
      isActive: false,
    })
  })

  test('lists the Combos in the removal confirmation and removes the sale packaging', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let salePackagings = [UNIT_PACKAGING, PACK_PACKAGING]
    const { requests } = await mrpFixture.mockProductPricing({
      respond: ({ method, url }) => {
        if (url.pathname.endsWith('/removal-impact')) {
          const isPack = url.pathname.includes(PACK_PACKAGING.id)
          return {
            body: {
              salePackagingName: isPack ? 'Pack com 6' : 'Unidade',
              combos: isPack
                ? [
                    { discountId: 'combo-1', name: 'Combo Churrasco', status: 'active' },
                    { discountId: 'combo-2', name: 'Combo Família', status: 'active' },
                  ]
                : [],
            },
          }
        }
        if (method === 'DELETE') {
          salePackagings = salePackagings.filter(
            (item) => !url.pathname.endsWith(item.id),
          )
        }
        return { body: resalePricingResponse(salePackagings) }
      },
    })

    await page.goto(`/products/${PRODUCT_ID}/prices`)
    const removePack = page.getByRole('button', { name: 'Remover Pack com 6' })
    await removePack.click()
    const packDialog = page.getByRole('dialog', { name: 'Remover Pack com 6?' })
    await expect(packDialog.getByRole('listitem')).toHaveText([
      'Combo Churrasco',
      'Combo Família',
    ])
    await packDialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(removePack).toBeFocused()
    expect(requests.some(({ method }) => method === 'DELETE')).toBe(false)

    await removePack.click()
    await packDialog.getByRole('button', { name: 'Remover e desativar combos' }).click()
    await expect(packDialog).toBeHidden()
    await expect(removePack).toHaveCount(0)
    // With only the Unidade left, the card goes back to the single price field.
    await expect(page.getByRole('region', { name: 'Preço de revenda' })).toBeFocused()
    await expect(page.getByRole('textbox', { name: 'Preço de revenda' })).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
    expect(
      requests.filter(({ method }) => method === 'DELETE').map(({ url }) => url.pathname),
    ).toEqual([`/products/${PRODUCT_ID}/sale-packagings/packaging-pack`])
  })

  test('focuses the card after a removal that follows a dismissed confirmation', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    let salePackagings = [UNIT_PACKAGING, PACK_PACKAGING]
    await mrpFixture.mockProductPricing({
      respond: ({ method, url }) => {
        if (url.pathname.endsWith('/removal-impact')) {
          return { body: { salePackagingName: 'Unidade', combos: [] } }
        }
        if (method === 'DELETE') salePackagings = [UNIT_PACKAGING]
        return { body: resalePricingResponse(salePackagings) }
      },
    })

    await page.goto(`/products/${PRODUCT_ID}/prices`)
    const removeUnit = page.getByRole('button', { name: 'Remover Unidade' })
    await removeUnit.press('Enter')
    await expect(page.getByRole('dialog', { name: 'Remover Unidade?' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(removeUnit).toBeFocused()

    await page.getByRole('button', { name: 'Remover Pack com 6' }).press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Remover Pack com 6?' })
    const confirm = dialog.getByRole('button', { name: 'Remover embalagem' })
    // Disabled until the Combos are known; a key press would not wait for it.
    await expect(confirm).toBeEnabled()
    await confirm.press('Enter')

    await expect(dialog).toBeHidden()
    await expect(page.getByRole('button', { name: 'Remover Pack com 6' })).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Preço de revenda' })).toBeFocused()
  })

  test('shows Operators the sale packagings read-only with status badges', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockOperatorSession()
    await identityFixture.mockOperatorAccount()
    await mrpFixture.mockProductPricing({
      respond: () => ({
        body: resalePricingResponse([
          UNIT_PACKAGING,
          { ...PACK_PACKAGING, isActive: false },
        ]),
      }),
    })

    await page.goto(`/products/${PRODUCT_ID}/prices`)

    await expect(page.getByText('Só gerentes podem alterar as embalagens.')).toBeVisible()
    await expect(page.getByText('Inativa · fora do PDV')).toBeVisible()
    await expect(page.getByRole('switch')).toHaveCount(0)
    await expect(page.getByRole('columnheader', { name: 'Ações' })).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: /Adicionar embalagem|Editar|Remover/ }),
    ).toHaveCount(0)
  })

  for (const focus of ['sale-packagings', 'resale']) {
    test(`focuses the sale packagings card from focus=${focus}`, async ({
      page,
      identityFixture,
      mrpFixture,
    }) => {
      await identityFixture.mockManagerSession()
      await identityFixture.mockManagerAccount()
      await mrpFixture.mockProductPricing({
        respond: () => ({ body: byBrandPricingResponse() }),
      })

      await page.goto(`/products/${PRODUCT_ID}/prices?focus=${focus}`)

      await expect(page.getByRole('region', { name: 'Preço de revenda' })).toBeFocused()
    })
  }

  test('covers Single-stock table scrolling without page overflow at 390x844', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mrpFixture.mockProductPricing({
      respond: () => ({ body: resalePricingResponse() }),
    })

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)

    await expect(page.getByRole('row', { name: /Pack com 6/ })).toBeVisible()
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      )
      .toBe(true)
  })

  test('renders By-brand no-brands guidance without an unbranded fallback', async ({
    page,
    identityFixture,
    mrpFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await mrpFixture.mockProductPricing({
      respond: () => ({ body: byBrandPricingResponse([]) }),
    })

    await page.setViewportSize({ width: 1560, height: 1178 })
    await page.goto(`/products/${PRODUCT_ID}/prices`)
    await expect(page.getByText('Nenhuma marca cadastrada')).toBeVisible()
    await expect(
      page.getByText(
        'Cadastre uma marca em Estoque antes de configurar a revenda por marca.',
      ),
    ).toBeVisible()
    await expect(page.getByLabel('Quantidade por embalagem')).toHaveCount(0)

    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    await expect(page.getByText('Nenhuma marca cadastrada')).toBeVisible()
  })

  for (const viewport of [
    { label: 'desktop', width: 1560, height: 1178 },
    { label: '390x844', width: 390, height: 844 },
  ]) {
    test(`covers By-brand failed add and recovery at ${viewport.label}`, async ({
      page,
      identityFixture,
      mrpFixture,
    }) => {
      await identityFixture.mockManagerSession()
      await identityFixture.mockManagerAccount()
      let saveCalls = 0
      let salePackagings: (typeof UNIT_PACKAGING)[] = []
      const { requests } = await mrpFixture.mockProductPricing({
        respond: ({ method }) => {
          if (method === 'POST') {
            saveCalls += 1
            if (saveCalls === 1) {
              return { body: { message: 'Não foi possível salvar a marca' }, status: 503 }
            }
            salePackagings = [{ ...UNIT_PACKAGING, brandId: FROOTY.id }]
          }
          return {
            body: byBrandPricingResponse([
              { brand: FROOTY, isPrimaryBrand: true, salePackagings },
            ]),
          }
        },
      })

      await page.setViewportSize(viewport)
      await page.goto(`/products/${PRODUCT_ID}/prices`)
      await expect(page.getByText('Fora do PDV', { exact: true })).toBeVisible()
      await page
        .getByRole('button', { name: 'Vender também em pacotes ou caixas' })
        .click()
      const dialog = page.getByRole('dialog', {
        name: 'Adicionar embalagem de venda da marca Frooty',
      })
      await dialog.getByLabel('Nome').fill('Unidade')
      await dialog.getByLabel('Quantidade').fill('1')
      await dialog.getByLabel('Preço de venda').fill('12,00')
      await dialog.getByRole('button', { name: 'Adicionar embalagem' }).click()
      await expect(dialog.getByRole('alert')).toBeVisible()
      await dialog.getByRole('button', { name: 'Adicionar embalagem' }).click()

      await expect(dialog).toBeHidden()
      await expect(
        page.getByRole('textbox', { name: 'Preço de revenda de Frooty' }),
      ).toBeVisible()
      await expect(page.getByText('Marca principal')).toBeVisible()
      expect(
        requests
          .filter(({ method }) => method === 'POST')
          .every(
            ({ url }) =>
              url.pathname ===
              `/products/${PRODUCT_ID}/brands/brand-frooty/sale-packagings`,
          ),
      ).toBe(true)
    })
  }
})

function portionPricingResponse(sizes: readonly (typeof PORTION_SIZE)[]) {
  return {
    product: PORTION_PRODUCT,
    mode: 'portion',
    sizes: sizes.map((size) => ({
      size,
      operatingCost: 7.5,
      profit: size.price - 7.5,
      marginPercentage: ((size.price - 7.5) / size.price) * 100,
    })),
    salePackagingLists: [],
  }
}

function resalePricingResponse(
  salePackagings: readonly unknown[] = [UNIT_PACKAGING, PACK_PACKAGING],
) {
  return {
    product: RESALE_PRODUCT,
    mode: 'resale-single',
    sizes: [],
    salePackagingLists: [{ isPrimaryBrand: false, salePackagings }],
  }
}

function byBrandPricingResponse(
  salePackagingLists: readonly unknown[] = [
    {
      brand: FROOTY,
      isPrimaryBrand: true,
      salePackagings: [{ ...UNIT_PACKAGING, brandId: FROOTY.id }],
    },
  ],
) {
  return {
    product: { ...RESALE_PRODUCT, stockControl: 'by-brand' },
    mode: 'resale-by-brand',
    sizes: [],
    salePackagingLists,
  }
}
