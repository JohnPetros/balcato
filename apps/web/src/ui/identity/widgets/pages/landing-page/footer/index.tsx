import { Anchor } from '@/ui/shared/widgets/components/anchor'
import { BrandMark } from '@/ui/shared/widgets/components/brand-mark'
import './footer.css'

export const LandingFooter = () => (
  <footer className='landing-footer'>
    <div className='landing-footer-brand'>
      <Anchor route='root' aria-label='Balcato — início' className='landing-footer-logo'>
        <span className='grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground'>
          <BrandMark />
        </span>
        <span>Balcato</span>
      </Anchor>
      <p>Do estoque à venda, sua sorveteria conectada.</p>
    </div>
    <nav aria-label='Navegação do rodapé' className='landing-footer-links'>
      <a href='#landing-pricing-title'>Preço</a>
      <Anchor route='login'>Entrar</Anchor>
      <Anchor route='termsOfUse'>Termos de uso</Anchor>
      <Anchor route='privacyPolicy'>Privacidade</Anchor>
    </nav>
  </footer>
)
