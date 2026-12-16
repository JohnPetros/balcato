import { SUPPORT_CONTACT } from '@/constants/support-contact'

export const LEGAL_PROVIDER: {
  legalName: string | null
  registration: string | null
  supportEmail: string | null
  privacyEmail: string | null
} = {
  legalName: null,
  registration: 'CNPJ 66.779.955/0001-05',
  supportEmail: SUPPORT_CONTACT.email,
  privacyEmail: 'balcato.team@gmail.com',
}
