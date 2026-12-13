export const FiscalMonthlySalesRange = {
  UpTo500: 'up-to-500',
  From501To1000: '501-to-1000',
  From1001To3000: '1001-to-3000',
  Over3000: 'over-3000',
} as const

export type FiscalMonthlySalesRange =
  (typeof FiscalMonthlySalesRange)[keyof typeof FiscalMonthlySalesRange]
