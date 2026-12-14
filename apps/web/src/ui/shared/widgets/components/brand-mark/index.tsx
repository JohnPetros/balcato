import { cn } from '@/ui/shared/lib/utils'

export type BrandMarkProps = {
  className?: string
}

/** The Balcato "b" mark. Draws in the current text color; the caller supplies the tile. */
export const BrandMark = ({ className }: BrandMarkProps) => (
  <svg
    aria-hidden='true'
    className={cn('size-full', className)}
    fill='currentColor'
    focusable='false'
    viewBox='0 0 64 64'
  >
    <path
      clipRule='evenodd'
      d='M16.8 11.3H20.8A1.7 1.7 0 0 1 22.5 13V28.1H44.9A4 4 0 0 1 48.9 32.1V37.5A15 15 0 0 1 33.9 52.5H16.8A1.7 1.7 0 0 1 15.1 50.8V13A1.7 1.7 0 0 1 16.8 11.3ZM22.5 35.7H40A1.3 1.3 0 0 1 41.3 37V37.6A7.4 7.4 0 0 1 33.9 45H22.5Z'
      fillRule='evenodd'
    />
    <path d='M31.4 25.9A1.3 1.3 0 0 1 30.1 24.6V23.9A5.6 5.6 0 0 1 41.3 23.9V24.6A1.3 1.3 0 0 1 40 25.9Z' />
  </svg>
)
