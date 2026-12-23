import { Button, buttonVariants } from '@/ui/shadcn/button'
import { cn } from '@/ui/shared/lib/utils'
import { Icon } from '@/ui/shared/widgets/components/icon'

import type { CopyStatus } from '../use-support-dialog'

export type SupportEmailOptionProps = {
  copyStatus: CopyStatus
  email: string
  onCopy: () => void
}

const ACTION_CLASS_NAME = 'h-11 gap-2 bg-card text-[13px] font-bold sm:h-10 sm:flex-1'

export const SupportEmailOption = ({
  copyStatus,
  email,
  onCopy,
}: SupportEmailOptionProps) => {
  const isCopied = copyStatus === 'copied'

  return (
    <section className='flex flex-col gap-3 rounded-xl border p-4'>
      <div>
        <h3 className='text-sm font-bold'>E-mail</h3>
        <p className='mt-1 text-[13px] leading-[1.45] break-words text-muted-foreground select-all'>
          {email}
        </p>
      </div>
      <div className='flex flex-col gap-3 sm:flex-row'>
        <Button
          className={cn(ACTION_CLASS_NAME, isCopied && 'text-success hover:text-success')}
          onClick={onCopy}
          type='button'
          variant='outline'
        >
          <Icon className='size-4' name={isCopied ? 'check' : 'copy'} />
          {isCopied ? 'Endereço copiado' : 'Copiar endereço'}
        </Button>
        <a
          className={cn(buttonVariants({ variant: 'outline' }), ACTION_CLASS_NAME)}
          href={`mailto:${email}`}
        >
          <Icon className='size-4' name='mail' />
          Escrever e-mail
        </a>
      </div>
      <span className='sr-only' role='status'>
        {isCopied ? 'Endereço copiado' : ''}
      </span>
      {copyStatus === 'failed' ? (
        <p className='text-[13px] leading-[1.45] text-danger' role='alert'>
          Não foi possível copiar. Selecione o endereço acima.
        </p>
      ) : null}
    </section>
  )
}
