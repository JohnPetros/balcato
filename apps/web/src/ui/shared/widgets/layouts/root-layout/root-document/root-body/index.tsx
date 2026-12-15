import type { PropsWithChildren } from 'react'

import { Scripts } from '@tanstack/react-router'
import { Toaster } from 'sonner'

import { RouteTransitionStatus } from '@/ui/shared/widgets/components/route-transition-status'
import { useRootBody } from './use-root-body'

const TOASTER_PROPS = {
  containerAriaLabel: 'Notificações do Balcato',
  expand: true,
  position: 'top-right',
  richColors: true,
  visibleToasts: 3,
} as const

export type RootBodyProps = PropsWithChildren

export const RootBody = ({ children }: RootBodyProps) => {
  const { isContentVisible } = useRootBody()

  return (
    <body className='antialiased [overflow-wrap:anywhere]'>
      {isContentVisible && (
        <>
          {children}
          <RouteTransitionStatus />
        </>
      )}
      <Toaster {...TOASTER_PROPS} />
      <Scripts />
    </body>
  )
}
