import { useEstablishmentSettingsQuery } from '@/ui/identity/hooks/use-establishment-settings-query'
import { useFormatUpdateMoment } from '@/ui/shared/hooks/use-format-update-moment'

export type UseOutdatedDataWarningProps = {
  updatedAt: Date
  timeZone: string | undefined
}

export function useOutdatedDataWarning({
  updatedAt,
  timeZone,
}: UseOutdatedDataWarningProps) {
  const { settings } = useEstablishmentSettingsQuery({ isEnabled: !timeZone })
  const formatUpdateMoment = useFormatUpdateMoment()
  const establishmentTimeZone = timeZone ?? settings?.establishment.timeZone

  return {
    lastUpdate: establishmentTimeZone
      ? formatUpdateMoment(updatedAt, establishmentTimeZone)
      : undefined,
  }
}
