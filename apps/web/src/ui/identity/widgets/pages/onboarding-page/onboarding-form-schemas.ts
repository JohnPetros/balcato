export {
  onboardingEmailCorrectionFormSchema,
  onboardingRegistrationFormSchema,
} from '@balcato/validation'

import type { z } from 'zod'

import type {
  onboardingEmailCorrectionFormSchema,
  onboardingRegistrationFormSchema,
} from '@balcato/validation'

export type OnboardingRegistrationFormValues = z.infer<
  typeof onboardingRegistrationFormSchema
>
export type OnboardingEmailCorrectionFormValues = z.infer<
  typeof onboardingEmailCorrectionFormSchema
>
