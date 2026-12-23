import { Delete, HttpStatus, Inject, Param, ParseUUIDPipe } from '@nestjs/common'
import { ApiParam, ApiResponse } from '@nestjs/swagger'
import type { Account } from '@balcato/core/identity/domain/entities'
import { UserProfile } from '@balcato/core/identity/domain/structures'
import type { MrpDatabase } from '@balcato/core/mrp/interfaces'
import { RemoveSalePackagingUseCase } from '@balcato/core/mrp/use-cases'

import { CurrentAccount, RequiredProfiles } from '@/identity/decorators'
import { MRP_REPOSITORIES } from '@/mrp/constants'
import { MrpController } from '@/mrp/decorators'
import { ProductPricingResponseDto } from '@/mrp/rest/dtos'
import { ErrorResponseDto } from '@/shared/rest/dtos'

@MrpController()
export class RemoveSalePackagingController {
  private readonly useCase: RemoveSalePackagingUseCase

  constructor(@Inject(MRP_REPOSITORIES.database) database: MrpDatabase) {
    this.useCase = new RemoveSalePackagingUseCase(database)
  }

  @Delete(':productId/sale-packagings/:salePackagingId')
  @RequiredProfiles([UserProfile.Manager])
  @ApiParam({ name: 'productId', format: 'uuid', description: 'The resale product.' })
  @ApiParam({
    name: 'salePackagingId',
    format: 'uuid',
    description: 'The sale packaging to remove.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Sale packaging removed.',
    type: ProductPricingResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'An identifier is malformed.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication is required.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'The authenticated profile cannot remove sale packagings.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'The product or sale packaging was not found.',
    type: ErrorResponseDto,
  })
  handle(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('salePackagingId', ParseUUIDPipe) salePackagingId: string,
    @CurrentAccount() actor: Account,
  ) {
    return this.useCase.execute({ actor, productId, salePackagingId })
  }
}
