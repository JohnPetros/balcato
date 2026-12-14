import { UserStatus } from '@balcato/core/identity/domain/structures'
import { z } from 'zod'

export const userStatusSchema = z.enum(UserStatus)
