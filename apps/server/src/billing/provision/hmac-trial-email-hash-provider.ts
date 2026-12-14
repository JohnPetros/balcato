import { createHmac } from 'node:crypto'

import { Inject, Injectable } from '@nestjs/common'
import type { TrialEmailHashProvider } from '@balcato/core/billing/interfaces'

import { EnvProvider } from '@/shared/provision/env/env-provider'

@Injectable()
export class HmacTrialEmailHashProvider implements TrialEmailHashProvider {
  private readonly secret: string

  constructor(@Inject(EnvProvider) envProvider: EnvProvider) {
    this.secret = envProvider.get('BALCATO_BILLING_TRIAL_EMAIL_HASH_SECRET')
  }

  hash(normalizedEmail: string): string {
    return createHmac('sha256', this.secret).update(normalizedEmail).digest('hex')
  }
}
