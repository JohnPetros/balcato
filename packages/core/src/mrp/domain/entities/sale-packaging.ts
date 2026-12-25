import type { Entity } from '#shared/domain/entities/entity.ts'

export type SalePackaging = Entity & {
  establishmentId: string
  productId: string
  brandId?: string
  name: string
  quantity: number
  price: number
  isActive: boolean
  position: number
  createdAt: Date
  updatedAt: Date
}
