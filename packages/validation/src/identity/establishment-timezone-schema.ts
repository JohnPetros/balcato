import { EstablishmentTimezone } from '@balcato/core/identity/domain/structures'
import { z } from 'zod'

export const establishmentTimezoneSchema = z.enum(EstablishmentTimezone)
