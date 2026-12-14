import { UserStatus } from '@balcato/core/identity/domain/structures'
import { z } from 'zod'

export const changeUserStatusSchema = z
  .object({ status: z.enum([UserStatus.Active, UserStatus.Inactive]) })
  .strict()
