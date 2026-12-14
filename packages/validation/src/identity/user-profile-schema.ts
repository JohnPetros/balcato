import { UserProfile } from '@balcato/core/identity/domain/structures'
import { z } from 'zod'

export const userProfileSchema = z.enum(UserProfile)
