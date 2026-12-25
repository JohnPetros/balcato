import { ROUTES } from '../../../src/constants/routes'
import { expect, test } from '../../playwright'

test.describe.configure({ mode: 'serial' })
test.describe('AppLayout', () => {
  test('redirects anonymous users with a sanitized return path', async ({ page }) => {
    await page.goto(ROUTES.app)

    await expect(page).toHaveURL(/\/login\?returnTo=%2Fdashboard$/)
    await expect(page.getByRole('heading', { name: 'Entre no Balcato' })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'E-mail' })).toBeVisible()
    expect(await page.content()).not.toContain('Bem-vindo,')
  })

  test('redirects a session without an account to login', async ({
    page,
    identityFixture,
  }) => {
    await identityFixture.mockSessionWithoutAccount()

    await page.goto(ROUTES.account)

    await expect(page).toHaveURL(/\/login\?returnTo=%2Faccount$/)
    await expect(page.getByRole('heading', { name: 'Entre no Balcato' })).toBeVisible()
  })

  test('keeps authenticated users in the application shell', async ({
    page,
    identityFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()

    await page.goto(ROUTES.app)

    await expect(page).toHaveURL(ROUTES.app)
    await expect(
      page.getByRole('navigation', { name: 'Navegação principal' }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: /Manager Browser/ })).toBeVisible()
  })

  test('opens and dismisses the mobile navigation drawer', async ({
    page,
    identityFixture,
  }) => {
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await page.setViewportSize({ width: 375, height: 854 })
    await page.goto(ROUTES.app)

    const menuButton = page.getByRole('button', { name: 'Abrir menu' })
    await expect(menuButton).toBeVisible()
    await menuButton.click()

    const mobileNavigation = page.getByRole('dialog', { name: 'Menu principal' })
    await expect(mobileNavigation).toBeVisible()
    await expect(
      mobileNavigation.getByRole('navigation', { name: 'Navegação principal' }),
    ).toBeVisible()
    await expect(mobileNavigation.getByRole('link', { name: 'Dashboard' })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(mobileNavigation).toBeHidden()
  })

  test('lets a manager open support by keyboard and copy the address', async ({
    page,
    context,
    identityFixture,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await identityFixture.mockManagerSession()
    await identityFixture.mockManagerAccount()
    await page.goto(ROUTES.account)

    const menuTrigger = page.getByRole('button', { name: /Manager Browser/ })
    await menuTrigger.focus()
    await page.keyboard.press('Enter')
    const supportItem = page.getByRole('menuitem', { name: 'Falar com o suporte' })
    await expect(supportItem).toBeVisible()
    await supportItem.press('Enter')

    const dialog = page.getByRole('dialog', { name: 'Falar com o suporte' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('link', { name: 'Abrir WhatsApp' })).toHaveAttribute(
      'href',
      /^https:\/\/wa\.me\/5512988815499\?text=.*Manager%20Browser/,
    )
    await dialog.getByRole('button', { name: 'Copiar endereço' }).click()
    await expect(dialog.getByRole('button', { name: 'Endereço copiado' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'balcato.team@gmail.com',
    )

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(menuTrigger).toBeFocused()
  })
})
