const PT_BR_COVERAGE_FORMATTER = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
})

// Only a complete coverage may read as 100%, and only an absent one as 0%.
export const formatCoverage = (percentage: number) => {
  const isPartial = percentage > 0 && percentage < 100
  const displayed = isPartial
    ? Math.min(99, Math.max(1, Math.round(percentage)))
    : percentage

  return `${PT_BR_COVERAGE_FORMATTER.format(displayed)}%`
}

export const useFormatCoverage = () => formatCoverage
