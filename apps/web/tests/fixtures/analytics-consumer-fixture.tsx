import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'

export function AnalyticsConsumerFixture() {
  const analytics = useAnalyticsContext()

  function emitValidEvents() {
    const onboarding = analytics.startWorkflow({
      workflow: 'onboarding',
      entryKey: 'fixture-onboarding-entry',
    })
    const onboardingAttempt = analytics.startAttempt({ workflow: onboarding })
    analytics.recordValidationFailure({
      attempt: onboardingAttempt,
      fields: ['email'],
    })
    analytics.recordBlock({
      workflow: onboarding,
      block: {
        phase: 'validation',
        failureCode: 'invalid_input',
        fields: ['password'],
      },
    })
    analytics.recordBlock({ workflow: onboarding, block: null })
    analytics.recordFailure({
      attempt: onboardingAttempt,
      phase: 'submission',
      failureCode: 'network_error',
      statusClass: '5xx',
    })
    analytics.completeWorkflow({
      attempt: onboardingAttempt,
      onboardingExpiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
    analytics.recordEmailConfirmation({
      observationKey: 'fixture-confirmation-request',
      workflow: onboarding,
      outcome: 'success',
    })
    analytics.recordAccountActivationFailure({
      observationKey: 'fixture-activation-request',
      workflow: onboarding,
      failureCode: 'network_error',
      statusClass: '5xx',
    })

    emitProductCreationEvents(analytics)
    emitStockEntryEvents(analytics)
    emitStockWriteOffEvents(analytics)

    const production = analytics.startWorkflow({
      workflow: 'production',
      entryKey: 'fixture-production-entry',
    })
    analytics.recordBlock({
      workflow: production,
      block: {
        phase: 'validation',
        failureCode: 'invalid_input',
        fields: ['batches'],
      },
    })
    analytics.recordBlock({ workflow: production, block: null })
    analytics.recordBlock({
      workflow: production,
      block: {
        phase: 'preview',
        failureCode: 'insufficient_stock',
        fields: ['quantity'],
      },
    })
    analytics.recordFailure({
      workflow: production,
      observationKey: 'fixture-production-preview',
      phase: 'preview',
      failureCode: 'dependency_unavailable',
      statusClass: '5xx',
    })
    const productionAttempt = analytics.startAttempt({ workflow: production })
    analytics.recordFailure({
      attempt: productionAttempt,
      phase: 'submission',
      failureCode: 'unknown',
    })
    analytics.completeWorkflow({ attempt: productionAttempt })
  }

  function emitMalformedEvents() {
    const entry = analytics.startWorkflow({
      workflow: 'stock_entry',
      entryKey: 'fixture-malformed-entry',
    })
    const attempt = analytics.startAttempt({ workflow: entry })

    const recordValidationFailure = analytics.recordValidationFailure as (
      input: unknown,
    ) => void
    recordValidationFailure({
      attempt,
      fields: ['brands'],
      sentinel: 'PRIVATE_SENTINEL',
    })
    recordValidationFailure({ attempt: {}, fields: ['quantity'] })

    const recordBlock = analytics.recordBlock as (input: unknown) => void
    recordBlock({
      workflow: entry,
      block: {
        phase: 'preview',
        failureCode: 'insufficient_stock',
        fields: ['quantity'],
      },
    })

    const production = analytics.startWorkflow({
      workflow: 'production',
      entryKey: 'fixture-malformed-production',
    })
    recordBlock({
      workflow: production,
      block: {
        phase: 'validation',
        failureCode: 'insufficient_stock',
        fields: ['batches'],
      },
    })
  }

  function emitPostCompletionRetry() {
    const workflow = analytics.startWorkflow({
      workflow: 'product_creation',
      entryKey: 'fixture-post-completion-retry',
    })
    const firstAttempt = analytics.startAttempt({ workflow })
    analytics.completeWorkflow({ attempt: firstAttempt })

    const retryAttempt = analytics.startAttempt({ workflow })
    analytics.completeWorkflow({ attempt: retryAttempt })
  }

  return (
    <section aria-label='Analytics test consumer'>
      <button onClick={emitValidEvents} type='button'>
        Emit analytics contract events
      </button>
      <button onClick={emitMalformedEvents} type='button'>
        Emit malformed analytics candidates
      </button>
      <button onClick={emitPostCompletionRetry} type='button'>
        Emit completion retry analytics
      </button>
      <button onClick={() => emitPdvEvents(analytics)} type='button'>
        Emit PDV analytics events
      </button>
      <button onClick={() => emitMalformedPdvEvents(analytics)} type='button'>
        Emit malformed PDV analytics candidates
      </button>
    </section>
  )
}

function emitProductCreationEvents(analytics: ReturnType<typeof useAnalyticsContext>) {
  const handle = analytics.startWorkflow({
    workflow: 'product_creation',
    entryKey: 'fixture-product-creation-entry',
  })
  const attempt = analytics.startAttempt({ workflow: handle })
  analytics.recordValidationFailure({ attempt, fields: ['name'] })
  analytics.recordBlock({
    workflow: handle,
    block: {
      phase: 'validation',
      failureCode: 'invalid_input',
      fields: ['name'],
    },
  })
  analytics.recordBlock({ workflow: handle, block: null })
  analytics.recordFailure({
    attempt,
    phase: 'submission',
    failureCode: 'network_error',
    statusClass: '5xx',
  })
  analytics.completeWorkflow({ attempt })
}

function emitStockEntryEvents(analytics: ReturnType<typeof useAnalyticsContext>) {
  const handle = analytics.startWorkflow({
    workflow: 'stock_entry',
    entryKey: 'fixture-stock-entry',
  })
  const attempt = analytics.startAttempt({ workflow: handle })
  analytics.recordValidationFailure({ attempt, fields: ['quantity'] })
  analytics.recordBlock({
    workflow: handle,
    block: {
      phase: 'validation',
      failureCode: 'invalid_input',
      fields: ['quantity'],
    },
  })
  analytics.recordBlock({ workflow: handle, block: null })
  analytics.recordFailure({
    attempt,
    phase: 'submission',
    failureCode: 'network_error',
    statusClass: '5xx',
  })
  analytics.completeWorkflow({ attempt })
}

function emitStockWriteOffEvents(analytics: ReturnType<typeof useAnalyticsContext>) {
  const handle = analytics.startWorkflow({
    workflow: 'stock_write_off',
    entryKey: 'fixture-stock-write-off-entry',
  })
  const attempt = analytics.startAttempt({ workflow: handle })
  analytics.recordValidationFailure({ attempt, fields: ['quantity'] })
  analytics.recordBlock({
    workflow: handle,
    block: {
      phase: 'validation',
      failureCode: 'invalid_input',
      fields: ['quantity'],
    },
  })
  analytics.recordBlock({ workflow: handle, block: null })
  analytics.recordFailure({
    attempt,
    phase: 'submission',
    failureCode: 'network_error',
    statusClass: '5xx',
  })
  analytics.completeWorkflow({ attempt })
}

const SALE_DETAILS = {
  paymentMethod: 'cash',
  itemsCount: 3,
  hasChannel: false,
  hasCombo: true,
} as const

function emitPdvEvents(analytics: ReturnType<typeof useAnalyticsContext>) {
  const sale = analytics.startWorkflow({
    workflow: 'sale',
    entryKey: 'fixture-sale-entry',
  })
  analytics.recordBlock({
    attempt: analytics.startAttempt({ workflow: sale }),
    reasons: ['order_outdated'],
  })
  analytics.recordFailure({
    attempt: analytics.startAttempt({ workflow: sale }),
    phase: 'submission',
    failureCode: 'conflict',
    statusClass: '4xx',
  })
  analytics.completeWorkflow({
    attempt: analytics.startAttempt({ workflow: sale }),
    ...SALE_DETAILS,
  })

  const cancellation = analytics.startWorkflow({
    workflow: 'order_cancellation',
    entryKey: 'fixture-cancellation-entry',
  })
  analytics.recordValidationFailure({
    attempt: analytics.startAttempt({ workflow: cancellation }),
    fields: ['reason'],
  })
  analytics.completeWorkflow({
    attempt: analytics.startAttempt({ workflow: cancellation }),
    stockOutcome: 'all_loss',
  })
}

/** Only the two starts and the last completion, without its sentinel, may be sent. */
function emitMalformedPdvEvents(analytics: ReturnType<typeof useAnalyticsContext>) {
  const complete = analytics.completeWorkflow as (input: unknown) => void
  const recordBlock = analytics.recordBlock as (input: unknown) => void
  const recordFailure = analytics.recordFailure as (input: unknown) => void
  const recordValidationFailure = analytics.recordValidationFailure as (
    input: unknown,
  ) => void
  const sale = analytics.startWorkflow({
    workflow: 'sale',
    entryKey: 'fixture-malformed-sale',
  })
  const cancellation = analytics.startWorkflow({
    workflow: 'order_cancellation',
    entryKey: 'fixture-malformed-cancellation',
  })
  const saleAttempt = () => analytics.startAttempt({ workflow: sale })
  const cancellationAttempt = () => analytics.startAttempt({ workflow: cancellation })

  complete({
    attempt: saleAttempt(),
    ...SALE_DETAILS,
    paymentMethod: 'PRIVATE_SENTINEL',
  })
  recordBlock({ attempt: saleAttempt(), reasons: ['PRIVATE_SENTINEL'] })
  recordFailure({
    attempt: saleAttempt(),
    phase: 'submission',
    failureCode: 'insufficient_stock',
  })
  complete({ attempt: cancellationAttempt(), stockOutcome: 'PRIVATE_SENTINEL' })
  recordValidationFailure({
    attempt: cancellationAttempt(),
    fields: ['PRIVATE_SENTINEL'],
  })
  complete({
    attempt: saleAttempt(),
    ...SALE_DETAILS,
    productName: 'PRIVATE_SENTINEL',
    total: 'PRIVATE_SENTINEL',
  })
}
