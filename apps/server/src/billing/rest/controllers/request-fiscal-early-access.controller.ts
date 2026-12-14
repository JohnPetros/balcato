import { Body, HttpStatus, Inject, Post, Res } from '@nestjs/common'
import { ApiResponse } from '@nestjs/swagger'
import type { BillingDatabase } from '@balcato/core/billing/interfaces'
import { RequestFiscalEarlyAccessUseCase } from '@balcato/core/billing/use-cases'
import type { Account } from '@balcato/core/identity/domain/entities'
import { UserProfile } from '@balcato/core/identity/domain/structures'
import { requestFiscalEarlyAccessSchema } from '@balcato/validation'
import type { Response } from 'express'

import { BILLING_REPOSITORIES } from '@/billing/constants'
import { SubscriptionsController } from '@/billing/decorators'
import { FiscalEarlyAccessRequestResponseDto } from '@/billing/rest/dtos'
import { CurrentAccount, RequiredProfiles } from '@/identity/decorators'
import { DatetimeProvider } from '@/shared/provision/datetime/datetime-provider'
import { ErrorResponseDto } from '@/shared/rest/dtos'
import { ZodValidationPipe } from '@/shared/rest/pipes'

type RequestBody = Pick<
  Parameters<RequestFiscalEarlyAccessUseCase['execute']>[0],
  'nfceIssuance' | 'monthlySalesRange' | 'whatsapp' | 'comment'
>

@SubscriptionsController()
export class RequestFiscalEarlyAccessController {
  private readonly useCase: RequestFiscalEarlyAccessUseCase

  constructor(
    @Inject(BILLING_REPOSITORIES.database) database: BillingDatabase,
    @Inject(DatetimeProvider) datetimeProvider: DatetimeProvider,
  ) {
    this.useCase = new RequestFiscalEarlyAccessUseCase(database, datetimeProvider)
  }

  @Post('fiscal-early-access-request')
  @RequiredProfiles([UserProfile.Manager])
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'The early-access request was recorded.',
    type: FiscalEarlyAccessRequestResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'The shop already had a request, which is returned unchanged.',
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
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'The request is invalid.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'The server failed to handle the request.',
    type: ErrorResponseDto,
  })
  async handle(
    @Body(new ZodValidationPipe(requestFiscalEarlyAccessSchema)) body: RequestBody,
    @CurrentAccount() account: Account,
    @Res({ passthrough: true }) response: Response,
  ): Promise<FiscalEarlyAccessRequestResponseDto> {
    const { request, created } = await this.useCase.execute({
      ...body,
      establishmentId: account.establishmentId,
      establishmentName: account.establishmentName,
      userId: account.id,
      userName: account.name,
      userEmail: account.email,
    })
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK)

    return FiscalEarlyAccessRequestResponseDto.from(request)
  }
}
