import type { RestClient } from '@balcato/core/shared/interfaces'
import type { IdentityService } from '@balcato/core/identity/interfaces'
import type { MrpService } from '@balcato/core/mrp/interfaces'
import type { CommunicationService } from '@balcato/core/communication/interfaces'
import type { AnalyticsService } from '@balcato/core/analytics/interfaces'
import type { BillingService, PostalCodeService } from '@balcato/core/billing/interfaces'

import type { PdvService } from '@/rest/services/pdv-service'

export type RestContextValue = {
  restClient: RestClient
  identityService: IdentityService
  mrpService: MrpService
  pdvService: ReturnType<typeof PdvService>
  communicationService: CommunicationService
  analyticsService: AnalyticsService
  billingService: BillingService
  postalCodeService: PostalCodeService
}
