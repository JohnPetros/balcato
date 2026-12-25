const PT_BR_FIXED_PERCENTAGE_FORMATTER = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export const formatFixedPercentage = (value: number) =>
  `${PT_BR_FIXED_PERCENTAGE_FORMATTER.format(value)}%`

export const useFormatFixedPercentage = () => formatFixedPercentage
