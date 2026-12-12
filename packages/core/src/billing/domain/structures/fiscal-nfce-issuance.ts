export const FiscalNfceIssuance = {
  OtherSystem: 'other-system',
  Manual: 'manual',
  NotYetNeeded: 'not-yet-needed',
  Unsure: 'unsure',
} as const

export type FiscalNfceIssuance =
  (typeof FiscalNfceIssuance)[keyof typeof FiscalNfceIssuance]
