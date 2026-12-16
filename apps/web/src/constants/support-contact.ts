export type SupportContact = {
  email: string
  /** Digits only, with country and area code. The WhatsApp option is hidden while null. */
  whatsappNumber: string | null
}

export const SUPPORT_CONTACT: SupportContact = {
  email: 'balcato.team@gmail.com',
  // TODO: mock number. Replace it with the real support number before the production release.
  whatsappNumber: '5511900000000',
}
