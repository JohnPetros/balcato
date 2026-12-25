import type { ReactNode } from 'react'

import { Icon } from '@/ui/shared/widgets/components/icon'

export type PackagingsNoteProps = {
  children: ReactNode
}

export const PackagingsNote = ({ children }: PackagingsNoteProps) => (
  <p className='flex items-start gap-3 rounded-xl bg-muted/70 p-4 text-sm text-muted-foreground'>
    <Icon className='mt-0.5 size-4 shrink-0' name='info' />
    <span>{children}</span>
  </p>
)
