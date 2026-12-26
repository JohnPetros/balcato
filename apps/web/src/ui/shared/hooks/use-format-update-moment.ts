import { useFormatDate } from '@/ui/shared/hooks/use-format-date'

export function useFormatUpdateMoment() {
  const formatDate = useFormatDate()

  function formatUpdateMoment(updatedAt: Date, timeZone: string) {
    const calendarDayOptions = {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone,
    } as const
    const isToday =
      formatDate(updatedAt, calendarDayOptions) ===
      formatDate(new Date(), calendarDayOptions)
    const day = isToday
      ? 'hoje'
      : `em ${formatDate(updatedAt, { day: '2-digit', month: 'short', timeZone })}`
    const time = formatDate(updatedAt, { hour: '2-digit', minute: '2-digit', timeZone })

    return `${day} às ${time}`
  }

  return formatUpdateMoment
}
