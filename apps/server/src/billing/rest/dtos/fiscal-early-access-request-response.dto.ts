import { ApiProperty } from '@nestjs/swagger'
import type { FiscalEarlyAccessRequestSummary } from '@balcato/core/billing/domain/structures'

export class FiscalEarlyAccessRequestResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty({ format: 'date-time' }) requestedAt!: Date
  @ApiProperty() requestedByName!: string

  // Only these fields leave the server: never the phone or the comment.
  static from(
    request: FiscalEarlyAccessRequestSummary,
  ): FiscalEarlyAccessRequestResponseDto {
    return Object.assign(new FiscalEarlyAccessRequestResponseDto(), {
      id: request.id,
      requestedAt: request.requestedAt,
      requestedByName: request.requestedByName,
    })
  }
}
