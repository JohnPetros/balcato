export type SupportContact = {
  email: string
  /** Digits only, with country and area code. The WhatsApp option is hidden while null. */
  whatsappNumber: string | null
}

export const SUPPORT_CONTACT: SupportContact = {
  email: 'balcato.team@gmail.com',
  whatsappNumber: '5512988815499',
}
