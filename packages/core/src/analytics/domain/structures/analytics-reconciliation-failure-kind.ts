export const AnalyticsReconciliationFailureKind = {
  Summary: 'summary',
  Evolution: 'evolution',
  Channels: 'channels',
} as const

export type AnalyticsReconciliationFailureKind =
  (typeof AnalyticsReconciliationFailureKind)[keyof typeof AnalyticsReconciliationFailureKind]
