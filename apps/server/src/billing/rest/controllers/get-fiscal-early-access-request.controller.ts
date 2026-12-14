import { Get, HttpStatus, Inject } from '@nestjs/common'
import { ApiResponse } from '@nestjs/swagger'
import type { BillingDatabase } from '@balcato/core/billing/interfaces'
import { GetFiscalEarlyAccessRequestUseCase } from '@balcato/core/billing/use-cases'
import type { Account } from '@balcato/core/identity/domain/entities'
import { UserProfile } from '@balcato/core/identity/domain/structures'

import { BILLING_REPOSITORIES } from '@/billing/constants'
import { SubscriptionsController } from '@/billing/decorators'
import { FiscalEarlyAccessRequestResponseDto } from '@/billing/rest/dtos'
import { CurrentAccount, RequiredProfiles } from '@/identity/decorators'
import { ErrorResponseDto } from '@/shared/rest/dtos'

@SubscriptionsController()
export class GetFiscalEarlyAccessRequestController {
  private readonly useCase: GetFiscalEarlyAccessRequestUseCase

  constructor(@Inject(BILLING_REPOSITORIES.database) database: BillingDatabase) {
    this.useCase = new GetFiscalEarlyAccessRequestUseCase(database)
  }

  @Get('fiscal-early-access-request')
  @RequiredProfiles([UserProfile.Manager])
  @ApiResponse({
    status: HttpStatus.OK,
    description: "The Balcato Fiscal early-access request of the Manager's shop.",
    type: FiscalEarlyAccessRequestResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'There is no authenticated session.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'The authenticated account is not a Manager.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'The shop has no request.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'The server failed to handle the request.',
    type: ErrorResponseDto,
  })
  async handle(
    @CurrentAccount() account: Account,
  ): Promise<FiscalEarlyAccessRequestResponseDto> {
    const request = await this.useCase.execute({
      establishmentId: account.establishmentId,
    })

    return FiscalEarlyAccessRequestResponseDto.from(request)
  }
}
