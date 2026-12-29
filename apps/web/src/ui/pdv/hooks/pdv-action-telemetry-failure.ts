import { HTTP_STATUS_CODE } from '@balcato/core/shared/constants'
import type {
  ProductTelemetryFailureCode,
  ProductTelemetryStatusClass,
} from '@balcato/core/shared/interfaces'

type PdvFailureCode = Exclude<ProductTelemetryFailureCode, 'insufficient_stock'>

export type PdvActionTelemetryFailure = {
  failureCode: PdvFailureCode
  statusClass?: ProductTelemetryStatusClass
}

const KNOWN_FAILURE_CODES: Partial<Record<number, PdvFailureCode>> = {
  0: 'network_error',
  [HTTP_STATUS_CODE.badRequest]: 'invalid_input',
  [HTTP_STATUS_CODE.unauthorized]: 'unauthorized',
  [HTTP_STATUS_CODE.forbidden]: 'forbidden',
  [HTTP_STATUS_CODE.conflict]: 'conflict',
  [HTTP_STATUS_CODE.unprocessableEntity]: 'invalid_input',
  [HTTP_STATUS_CODE.tooManyRequests]: 'rate_limited',
}

function getStatusClass(statusCode: number): ProductTelemetryStatusClass | undefined {
  if (statusCode > HTTP_STATUS_CODE.networkAuthenticationRequired) return undefined
  if (statusCode >= HTTP_STATUS_CODE.internalServerError) return '5xx'
  return statusCode >= HTTP_STATUS_CODE.badRequest ? '4xx' : undefined
}

export function getPdvActionTelemetryFailure(
  statusCode: number,
): PdvActionTelemetryFailure {
  const statusClass = getStatusClass(statusCode)
  const fallbackCode = statusClass === '5xx' ? 'server_error' : 'unknown'

  return {
    failureCode: KNOWN_FAILURE_CODES[statusCode] ?? fallbackCode,
    ...(statusClass ? { statusClass } : {}),
  }
}
