import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  BrandFaker,
  ProductFaker,
  SalePackagingFaker,
} from '@balcato/core/mrp/domain/entities/fakers'
import type { ProductPricingDetails } from '@balcato/core/mrp/domain/structures'

import { findSuggestedPackaging } from '../find-suggested-packaging'
import { AccompanimentPriceField, type AccompanimentPriceFieldProps } from '../index'

const SUGGESTED_PACKAGING = { name: 'Unidade', quantity: 1, unit: 'un' as const }

function createPricing(
  overrides: Partial<ProductPricingDetails> = {},
): ProductPricingDetails {
  return {
    product: ProductFaker.fake({ categories: ['accompaniment', 'resale'], unit: 'un' }),
    mode: 'resale-single',
    sizes: [],
    salePackagingLists: [
      {
        isPrimaryBrand: false,
        salePackagings: [
          SalePackagingFaker.fake({ name: 'Pack 6', quantity: 6 }),
          SalePackagingFaker.fake({ name: 'Unidade', quantity: 1, isActive: false }),
          SalePackagingFaker.fake({ name: 'Avulso', quantity: 1 }),
        ],
      },
    ],
    accompanimentPrice: null,
    suggestedAccompanimentPrice: 3,
    ...overrides,
  }
}

function renderField(overrides: Partial<AccompanimentPriceFieldProps> = {}) {
  return render(
    <AccompanimentPriceField
      accompanimentPriceError={false}
      accompanimentPriceIsSaved={false}
      accompanimentPriceLoading={false}
      accompanimentPriceSuggestion={null}
      priceDescribedBy='accompaniment-price-help'
      priceHelpVariant='all-portions'
      priceRegistration={
        {
          name: 'accompanimentPrice',
          onBlur: async () => undefined,
          onChange: async () => undefined,
          ref: () => undefined,
        } as AccompanimentPriceFieldProps['priceRegistration']
      }
      retryAccompanimentPrice={vi.fn()}
      {...overrides}
    />,
  )
}

describe('AccompanimentPriceField', () => {
  afterEach(cleanup)

  it('renders the price input with the currency prefix and the help of its owner', () => {
    renderField()

    const input = screen.getByRole('textbox', { name: 'Preço do acompanhamento' })
    expect(input.getAttribute('name')).toBe('accompanimentPrice')
    expect(input.getAttribute('aria-describedby')).toBe('accompaniment-price-help')
    expect(input.getAttribute('aria-invalid')).toBe('false')
    expect(screen.getByText('R$')).toBeTruthy()
    expect(screen.getByText(/Este preço vale para todas as porções\./)).toBeTruthy()
  })

  it.each([
    ['selected-portions', 'Este preço vale para as porções selecionadas.'],
    ['single-link', 'Este preço vale só para este vínculo.'],
    ['all-portions', 'Este preço vale para todas as porções.'],
  ] as const)('explains the %s scope of the price', (priceHelpVariant, text) => {
    renderField({ priceHelpVariant })

    expect(screen.getByText(text, { exact: false }).id).toBe('accompaniment-price-help')
    expect(screen.getAllByText(/Este preço vale/)).toHaveLength(1)
  })

  it('shows that the price is already configured instead of a suggestion', () => {
    renderField({
      accompanimentPriceIsSaved: true,
      accompanimentPriceSuggestion: SUGGESTED_PACKAGING,
    })

    expect(screen.getByText('Preço já configurado.')).toBeTruthy()
    expect(screen.queryByText(/Sugestão:/)).toBeNull()
  })

  it.each([
    ['resale-single', 'Sugestão: preço da embalagem de venda Unidade (1 un).'],
    [
      'resale-by-brand',
      'Sugestão: preço da embalagem Unidade (1 un) da marca principal.',
    ],
  ] as const)('explains a %s suggestion', (mode, text) => {
    renderField({
      accompanimentPriceSuggestion: SUGGESTED_PACKAGING,
      accompanimentPriceSuggestionMode: mode,
    })

    expect(screen.getByText(text)).toBeTruthy()
  })

  it('announces loading, validation and read failure with a retry', () => {
    const retryAccompanimentPrice = vi.fn()
    renderField({
      accompanimentPriceError: true,
      accompanimentPriceLoading: true,
      priceError: 'Informe um preço válido.',
      retryAccompanimentPrice,
    })

    expect(screen.getByText('Carregando preço do acompanhamento…')).toBeTruthy()
    expect(screen.getByText('Informe um preço válido.').getAttribute('id')).toBe(
      'accompaniment-price-validation-error',
    )
    expect(
      screen
        .getByRole('textbox', { name: 'Preço do acompanhamento' })
        .getAttribute('aria-invalid'),
    ).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(
      screen.getByText('Não foi possível carregar o preço do acompanhamento.'),
    ).toBeTruthy()
    expect(retryAccompanimentPrice).toHaveBeenCalledTimes(1)
  })
})

describe('findSuggestedPackaging', () => {
  it('names the first active packaging with quantity one of the product', () => {
    expect(findSuggestedPackaging(createPricing())).toEqual({
      name: 'Avulso',
      quantity: 1,
      unit: 'un',
    })
  })

  it('names the packaging of the main brand for a Resale by brand', () => {
    const pricing = createPricing({
      mode: 'resale-by-brand',
      salePackagingLists: [false, true].map((isPrimaryBrand) => ({
        brand: BrandFaker.fake(),
        isPrimaryBrand,
        salePackagings: [
          SalePackagingFaker.fake({ name: isPrimaryBrand ? 'Lata' : 'Garrafa' }),
        ],
      })),
    })

    expect(findSuggestedPackaging(pricing)?.name).toBe('Lata')
  })

  it.each([
    ['nothing is loaded', undefined],
    ['nothing is proposed', createPricing({ suggestedAccompanimentPrice: null })],
    ['there is no packaging list', createPricing({ salePackagingLists: [] })],
    [
      'no active packaging has quantity one',
      createPricing({
        salePackagingLists: [
          {
            isPrimaryBrand: false,
            salePackagings: [SalePackagingFaker.fake({ quantity: 12 })],
          },
        ],
      }),
    ],
  ])('proposes nothing when %s', (_, pricing) => {
    expect(findSuggestedPackaging(pricing)).toBeNull()
  })
})
