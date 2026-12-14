import { Body, HttpStatus, Inject, Param, ParseUUIDPipe, Patch } from '@nestjs/common'
import { ApiParam, ApiResponse } from '@nestjs/swagger'
import {
  InactivateUserUseCase,
  ReactivateUserUseCase,
} from '@balcato/core/identity/use-cases'
import type { Account } from '@balcato/core/identity/domain/entities'
import type { IdentityDatabase } from '@balcato/core/identity/interfaces'
import { UserProfile, UserStatus } from '@balcato/core/identity/domain/structures'

import { IDENTITY_REPOSITORIES } from '@/identity/constants'
import { CurrentAccount, RequiredProfiles, UsersController } from '@/identity/decorators'
import { UserDetailsResponseDto } from '@/identity/rest/dtos'
import { changeUserStatusSchema } from '@/identity/rest/schemas/user-management-schemas'
import { ErrorResponseDto } from '@/shared/rest/dtos'
import { ZodValidationPipe } from '@/shared/rest/pipes'
import { DatetimeProvider } from '@/shared/provision/datetime/datetime-provider'

type RequestBody = { status: Extract<UserStatus, 'active' | 'inactive'> }

@UsersController()
export class ChangeUserStatusController {
  // Status changes and session revocation commit through one Identity transaction.
  private readonly inactivateUser: InactivateUserUseCase
  private readonly reactivateUser: ReactivateUserUseCase

  constructor(
    @Inject(IDENTITY_REPOSITORIES.database) database: IdentityDatabase,
    @Inject(DatetimeProvider) datetimeProvider: DatetimeProvider,
  ) {
    this.inactivateUser = new InactivateUserUseCase(database, datetimeProvider)
    this.reactivateUser = new ReactivateUserUseCase(database, datetimeProvider)
  }

  @Patch(':userId/status')
  @RequiredProfiles([UserProfile.Manager])
  @ApiParam({ name: 'userId', format: 'uuid' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User status changed.',
    type: UserDetailsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'The user was not found.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'The status change is not allowed.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'The request is invalid.',
    type: ErrorResponseDto,
  })
  handle(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body(new ZodValidationPipe(changeUserStatusSchema)) body: RequestBody,
    @CurrentAccount() actor: Account,
  ) {
    return body.status === UserStatus.Inactive
      ? this.inactivateUser.execute({ actor, userId })
      : this.reactivateUser.execute({ actor, userId })
  }
}
