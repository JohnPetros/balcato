import { Get, HttpStatus, Inject } from '@nestjs/common'
import { ApiResponse } from '@nestjs/swagger'
import type { BillingProfilesRepository } from '@balcato/core/billing/interfaces'
import { GetBillingProfileUseCase } from '@balcato/core/billing/use-cases'
import type { Account } from '@balcato/core/identity/domain/entities'
import { UserProfile } from '@balcato/core/identity/domain/structures'

import { BILLING_REPOSITORIES } from '@/billing/constants'
import { BillingProfileController } from '@/billing/decorators'
import { BillingProfileResponseDto } from '@/billing/rest/dtos'
import { CurrentAccount, RequiredProfiles } from '@/identity/decorators'
import { ErrorResponseDto } from '@/shared/rest/dtos'

@BillingProfileController()
export class GetBillingProfileController {
  private readonly useCase: GetBillingProfileUseCase

  constructor(
    @Inject(BILLING_REPOSITORIES.profiles)
    billingProfilesRepository: BillingProfilesRepository,
  ) {
    this.useCase = new GetBillingProfileUseCase(billingProfilesRepository)
  }

  @Get()
  @RequiredProfiles([UserProfile.Manager])
  @ApiResponse({
    status: HttpStatus.OK,
    description: "The billing data of the authenticated Manager's shop.",
    type: BillingProfileResponseDto,
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, type: ErrorResponseDto })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'The authenticated account is not a Manager.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'The shop has no billing data yet.',
    type: ErrorResponseDto,
  })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, type: ErrorResponseDto })
  async handle(@CurrentAccount() account: Account): Promise<BillingProfileResponseDto> {
    const profile = await this.useCase.execute({
      establishmentId: account.establishmentId,
    })

    return BillingProfileResponseDto.from(profile)
  }
}
