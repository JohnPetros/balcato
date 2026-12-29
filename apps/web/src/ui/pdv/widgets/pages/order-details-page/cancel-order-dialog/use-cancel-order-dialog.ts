import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import type { OrderDetails } from '@balcato/core/pdv/domain/structures'
import { cancelOrderSchema, type CancelOrderInput } from '@balcato/validation'

import { useCancelOrderAction } from '@/ui/pdv/hooks/use-cancel-order-action'

import { useCancelOrderTelemetry } from './use-cancel-order-telemetry'

export type CancelOrderDialogProps = {
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  open: boolean
  order: OrderDetails
}
type CancelOrderAction = ReturnType<typeof useCancelOrderAction>
type CancelOrderDisposition = CancelOrderInput['lineDispositions'][number]

export function useCancelOrderDialog({
  onOpenChange,
  onSuccess,
  open,
  order,
}: CancelOrderDialogProps) {
  const { cancelOrder, cancelOrderError, failureStatusCodeRef, isCancelingOrder } =
    useCancelOrderAction()
  const { recordCompletion, recordFailure, recordInvalidSubmit, startAttempt } =
    useCancelOrderTelemetry(open)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const form = useForm<CancelOrderInput>({
    defaultValues: createCancelOrderDefaults(order),
    resolver: zodResolver(cancelOrderSchema),
  })

  const handleSubmit = createCancelOrderSubmitHandler({
    cancelOrder,
    failureStatusCodeRef,
    onOpenChange,
    onSuccess,
    orderId: order.id,
    reset: form.reset,
    recordCompletion,
    recordFailure,
    setSubmitError,
    startAttempt,
  })

  function handleClose() {
    if (isCancelingOrder) return
    setSubmitError(null)
    form.reset(createCancelOrderDefaults(order))
    onOpenChange(false)
  }

  return {
    cancelOrderError,
    errorMessage: submitError,
    fieldError: form.formState.errors.reason?.message,
    handleClose,
    handleSubmit: form.handleSubmit(handleSubmit, recordInvalidSubmit),
    isCancelingOrder,
    register: form.register,
    watch: form.watch,
  }
}

function createCancelOrderDefaults(order: OrderDetails): CancelOrderInput {
  return {
    reason: '',
    lineDispositions: order.lines.map(
      (_line, linePosition): CancelOrderDisposition => ({
        linePosition,
        disposition: 'return',
      }),
    ),
  }
}

function createCancelOrderSubmitHandler({
  cancelOrder,
  failureStatusCodeRef,
  onOpenChange,
  onSuccess,
  orderId,
  reset,
  recordCompletion,
  recordFailure,
  setSubmitError,
  startAttempt,
}: {
  cancelOrder: CancelOrderAction['cancelOrder']
  failureStatusCodeRef: CancelOrderAction['failureStatusCodeRef']
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  orderId: string
  reset: () => void
  setSubmitError: (error: string | null) => void
} & Pick<
  ReturnType<typeof useCancelOrderTelemetry>,
  'recordCompletion' | 'recordFailure' | 'startAttempt'
>) {
  async function requestCancellation(input: CancelOrderInput) {
    const attempt = startAttempt()
    try {
      await cancelOrder(createCancelOrderRequest(orderId, input))
    } catch (caught) {
      recordFailure(attempt, failureStatusCodeRef.current)
      throw caught
    }
    recordCompletion(attempt, input.lineDispositions)
  }

  return async (input: CancelOrderInput) => {
    setSubmitError(null)
    try {
      await requestCancellation(input)
      completeCancelOrder(onSuccess, onOpenChange, reset)
    } catch (caught) {
      setSubmitError(getCancelOrderErrorMessage(caught))
    }
  }
}

function getCancelOrderErrorMessage(caught: unknown) {
  return caught instanceof Error ? caught.message : 'Não foi possível cancelar o pedido.'
}

function createCancelOrderRequest(orderId: string, input: CancelOrderInput) {
  return {
    orderId,
    reason: input.reason?.trim() || undefined,
    lineDispositions: input.lineDispositions,
  }
}

function completeCancelOrder(
  onSuccess: () => void,
  onOpenChange: (open: boolean) => void,
  reset: () => void,
) {
  onSuccess()
  onOpenChange(false)
  reset()
}
