import {
  Body,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common'
import { ApiBody, ApiParam, ApiResponse } from '@nestjs/swagger'
import type { Account } from '@balcato/core/identity/domain/entities'
import { UserProfile } from '@balcato/core/identity/domain/structures'
import type { MrpDatabase } from '@balcato/core/mrp/interfaces'
import { LinkProductAccompanimentUseCase } from '@balcato/core/mrp/use-cases'

import { CurrentAccount, RequiredProfiles } from '@/identity/decorators'
import { MRP_REPOSITORIES } from '@/mrp/constants'
import { MrpController } from '@/mrp/decorators'
import { ProductAccompanimentDetailsResponseDto } from '@/mrp/rest/dtos'
import { linkProductAccompanimentSchema } from '@/mrp/rest/schemas/product-schemas'
import { ErrorResponseDto } from '@/shared/rest/dtos'
import { ZodValidationPipe } from '@/shared/rest/pipes'

type RequestBody = Parameters<LinkProductAccompanimentUseCase['execute']>[0]['input']

@MrpController()
export class LinkProductAccompanimentController {
  private readonly useCase: LinkProductAccompanimentUseCase

  constructor(@Inject(MRP_REPOSITORIES.database) database: MrpDatabase) {
    this.useCase = new LinkProductAccompanimentUseCase(database)
  }

  @Post(':productId/accompaniments')
  @HttpCode(HttpStatus.CREATED)
  @RequiredProfiles([UserProfile.Manager])
  @ApiParam({ name: 'productId', format: 'uuid', description: 'The Portion product.' })
  @ApiBody({
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['accompanimentProductId', 'accompanimentTypeId', 'quantityPerPortion'],
      properties: {
        accompanimentProductId: { type: 'string', format: 'uuid' },
        accompanimentTypeId: { type: 'string', format: 'uuid' },
        quantityPerPortion: {
          type: 'number',
          minimum: 0,
          exclusiveMinimum: true,
          multipleOf: 0.001,
        },
        accompanimentPrice: {
          type: 'number',
          minimum: 0,
          maximum: 9_999_999_999_999_998,
          multipleOf: 0.01,
          description:
            'Optional saved product-wide sale price. Required the first time an unpriced target is linked; zero is allowed.',
        },
        isGlobal: {
          type: 'boolean',
          description:
            'Make the accompaniment available to every Portion of the establishment. Omitted means false; required to link a product that is already global.',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Product accompaniment linked.',
    type: ProductAccompanimentDetailsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'The link body is malformed.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'The product, target, quantity, or accompaniment sale price is invalid.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication is required.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'The authenticated profile cannot link accompaniments.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'The product, target, or type was not found.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description:
      'The accompaniment is already present on the Portion, is global and was linked without isGlobal, or the link conflicted.',
    type: ErrorResponseDto,
  })
  handle(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body(new ZodValidationPipe(linkProductAccompanimentSchema)) body: RequestBody,
    @CurrentAccount() actor: Account,
  ) {
    return this.useCase.execute({ actor, productId, input: body })
  }
}
