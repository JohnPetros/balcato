import { Get, HttpStatus, Inject, Param, ParseUUIDPipe } from '@nestjs/common'
import { ApiParam, ApiResponse } from '@nestjs/swagger'
import type { Account } from '@balcato/core/identity/domain/entities'
import { UserProfile } from '@balcato/core/identity/domain/structures'
import type {
  MrpDatabase,
  SalePackagingCombosProvider,
} from '@balcato/core/mrp/interfaces'
import { GetSalePackagingRemovalImpactUseCase } from '@balcato/core/mrp/use-cases'

import { CurrentAccount, RequiredProfiles } from '@/identity/decorators'
import { MRP_PROVIDERS, MRP_REPOSITORIES } from '@/mrp/constants'
import { MrpController } from '@/mrp/decorators'
import { SalePackagingRemovalImpactResponseDto } from '@/mrp/rest/dtos'
import { ErrorResponseDto } from '@/shared/rest/dtos'

@MrpController()
export class GetSalePackagingRemovalImpactController {
  private readonly useCase: GetSalePackagingRemovalImpactUseCase

  constructor(
    @Inject(MRP_REPOSITORIES.database) database: MrpDatabase,
    @Inject(MRP_PROVIDERS.salePackagingCombos)
    combosProvider: SalePackagingCombosProvider,
  ) {
    this.useCase = new GetSalePackagingRemovalImpactUseCase(database, combosProvider)
  }

  @Get(':productId/sale-packagings/:salePackagingId/removal-impact')
  @RequiredProfiles([UserProfile.Manager])
  @ApiParam({ name: 'productId', format: 'uuid', description: 'The resale product.' })
  @ApiParam({
    name: 'salePackagingId',
    format: 'uuid',
    description: 'The sale packaging to inspect.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Sale packaging removal impact returned.',
    type: SalePackagingRemovalImpactResponseDto,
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
    description: 'The authenticated profile cannot inspect sale packaging removal.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'The product or sale packaging was not found.',
    type: ErrorResponseDto,
  })
  async handle(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('salePackagingId', ParseUUIDPipe) salePackagingId: string,
    @CurrentAccount() actor: Account,
  ): Promise<SalePackagingRemovalImpactResponseDto> {
    const impact = await this.useCase.execute({ actor, productId, salePackagingId })
    return SalePackagingRemovalImpactResponseDto.from(impact)
  }
}
