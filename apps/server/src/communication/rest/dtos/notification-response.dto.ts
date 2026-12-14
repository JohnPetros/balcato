import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import type { Notification } from '@balcato/core/communication/domain/entities'
import { NotificationKind } from '@balcato/core/communication/domain/structures'

export class NotificationResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string
  @ApiProperty() sourceEventId!: string
  @ApiProperty({ format: 'uuid' }) establishmentId!: string
  @ApiProperty({ format: 'uuid' }) recipientUserId!: string
  @ApiProperty({ enum: Object.values(NotificationKind) }) kind!: NotificationKind
  @ApiProperty() title!: string
  @ApiProperty() message!: string
  @ApiProperty({ format: 'date-time' }) occurredAt!: Date
  @ApiProperty({ format: 'date-time' }) createdAt!: Date
  @ApiPropertyOptional({ format: 'date-time' }) readAt?: Date

  static from(notification: Notification): NotificationResponseDto {
    return Object.assign(new NotificationResponseDto(), notification)
  }
}
