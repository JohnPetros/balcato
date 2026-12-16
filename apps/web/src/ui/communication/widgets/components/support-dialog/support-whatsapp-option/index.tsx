import { buttonVariants } from '@/ui/shadcn/button'
import { cn } from '@/ui/shared/lib/utils'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type SupportWhatsappOptionProps = {
  url: string
}

export const SupportWhatsappOption = ({ url }: SupportWhatsappOptionProps) => (
  <section className='flex flex-col gap-3 rounded-xl border p-4'>
    <div>
      <h3 className='text-sm font-bold'>WhatsApp</h3>
      <p className='mt-1 text-[13px] leading-[1.45] text-muted-foreground'>
        A conversa abre com seu nome e e-mail já preenchidos.
      </p>
    </div>
    {/* The URL carries personal data, so session replay must not record it. */}
    <a
      className={cn(buttonVariants(), 'h-11 gap-2 text-[13px] font-bold sm:h-10')}
      data-sentry-block
      href={url}
      rel='noopener noreferrer'
      target='_blank'
    >
      <Icon className='size-4' name='message-circle' />
      Abrir WhatsApp
    </a>
  </section>
)
