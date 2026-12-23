import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BrandFaker, SalePackagingFaker } from '@balcato/core/mrp/domain/entities/fakers'
import { ConflictError } from '@balcato/core/shared/domain/errors'

import { useRegisterSalePackagingAction } from '@/ui/mrp/hooks/use-register-sale-packaging-action'
import { useUpdateSalePackagingAction } from '@/ui/mrp/hooks/use-update-sale-packaging-action'

import {
  useSalePackagingDialog,
  type UseSalePackagingDialogProps,
} from '../use-sale-packaging-dialog'

vi.mock('@/ui/mrp/hooks/use-register-sale-packaging-action', () => ({
  useRegisterSalePackagingAction: vi.fn(),
}))
vi.mock('@/ui/mrp/hooks/use-update-sale-packaging-action', () => ({
  useUpdateSalePackagingAction: vi.fn(),
}))

const useRegisterSalePackagingActionMock = vi.mocked(useRegisterSalePackagingAction)
const useUpdateSalePackagingActionMock = vi.mocked(useUpdateSalePackagingAction)
const registerSalePackaging = vi.fn()
const updateSalePackaging = vi.fn()
const onOpenChange = vi.fn()
const onSuccess = vi.fn()

function renderDialog(overrides: Partial<UseSalePackagingDialogProps> = {}) {
  return renderHook(() => {
    const dialog = useSalePackagingDialog({
      onOpenChange,
      onSuccess,
      productId: 'product-1',
      unit: 'un',
      ...overrides,
    })
    // The errors are read during render so that the form keeps publishing them.
    void dialog.errors.name
    return dialog
  }).result
}

type DialogResult = ReturnType<typeof renderDialog>

async function type(
  result: DialogResult,
  values: Partial<Record<'name' | 'quantity' | 'price', string>>,
) {
  for (const [name, value] of Object.entries(values)) {
    const field = result.current.register(name as 'name')
    await act(async () => {
      await field.onChange({ target: { name, value }, type: 'change' })
    })
  }
}

async function submit(result: DialogResult) {
  await act(async () => result.current.handleSubmit())
}

describe('useSalePackagingDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    registerSalePackaging.mockResolvedValue(undefined)
    updateSalePackaging.mockResolvedValue(undefined)
    useRegisterSalePackagingActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerSalePackaging,
    })
    useUpdateSalePackagingActionMock.mockReturnValue({
      error: null,
      isPending: false,
      updateSalePackaging,
    })
  })

  afterEach(cleanup)

  it('adds a sale packaging to the brand with numbers and without a status', async () => {
    const brand = BrandFaker.fake({ id: 'kibon' })
    const result = renderDialog({ brand })

    expect(result.current.isEdit).toBe(false)
    expect(result.current.stockPreview).toBeNull()
    await type(result, { name: ' Pack com 6 ', quantity: '1,5', price: '21,90' })
    expect(result.current.stockPreview).toBe(
      'Cada Pack com 6 vendido baixa 1,5 un do estoque.',
    )
    await submit(result)

    expect(registerSalePackaging).toHaveBeenCalledExactlyOnceWith({
      brandId: 'kibon',
      input: { name: 'Pack com 6', quantity: 1.5, price: 21.9 },
    })
    expect(updateSalePackaging).not.toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onSuccess).toHaveBeenCalledOnce()
  })

  it('saves an edited sale packaging with its status', async () => {
    const salePackaging = SalePackagingFaker.fake({
      id: 'pack',
      name: 'Pack com 6',
      quantity: 6,
      price: 21,
    })
    const result = renderDialog({ salePackaging })

    expect(result.current.isEdit).toBe(true)
    expect(result.current.isActive).toBe(true)
    expect(result.current.stockPreview).toBe(
      'Cada Pack com 6 vendido baixa 6 un do estoque.',
    )
    act(() => result.current.handleActiveChange(false))
    expect(result.current.isActive).toBe(false)
    await submit(result)

    expect(updateSalePackaging).toHaveBeenCalledExactlyOnceWith({
      salePackagingId: 'pack',
      input: { name: 'Pack com 6', quantity: 6, price: 21, isActive: false },
    })
    expect(registerSalePackaging).not.toHaveBeenCalled()
  })

  it('rejects invalid values beside each field without a request', async () => {
    const result = renderDialog()
    await type(result, { name: '  ', quantity: '0', price: '1,234' })

    await submit(result)

    expect(result.current.errors.name?.message).toBe('Informe o nome da embalagem.')
    expect(result.current.errors.quantity?.message).toBe(
      'Informe uma quantidade maior que zero, com até três casas decimais.',
    )
    expect(result.current.errors.price?.message).toBe(
      'Informe um preço válido, com até duas casas decimais.',
    )
    expect(registerSalePackaging).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('sets the duplicate name conflict on the name and stays open', async () => {
    const message = 'Já existe uma embalagem com este nome neste produto.'
    registerSalePackaging.mockRejectedValue(new ConflictError(message))
    const result = renderDialog()
    await type(result, { name: 'Unidade', quantity: '1', price: '0,00' })

    await submit(result)

    expect(result.current.errors.name?.message).toBe(message)
    expect(result.current.formError).toBeNull()
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it.each([
    ['the server message', new Error('Produto inválido.'), 'Produto inválido.'],
    [
      'a fallback message',
      'unknown',
      'Não foi possível salvar a embalagem. Tente novamente.',
    ],
  ])('keeps the dialog open with %s on other failures', async (_name, failure, text) => {
    registerSalePackaging.mockRejectedValue(failure)
    const result = renderDialog()
    await type(result, { name: 'Unidade', quantity: '1', price: '4' })

    await submit(result)

    expect(result.current.formError).toBe(text)
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})
