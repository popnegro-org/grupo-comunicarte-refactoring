import { test, expect } from '@playwright/test';

test('el buscador mantiene el foco dentro del diálogo y lo restaura al cerrarse', async ({ page }) => {
  await page.route('**/api/supports', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'success',
        data: [{ canonical_id: 'qa-search-01', name: 'Soporte QA', ciudad: 'mendoza', tipo_soporte: 'tradicional' }],
      }),
    });
  });
  await page.goto('/');

  const trigger = page.locator('header a').first();
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await page.keyboard.press('Control+k');

  const dialog = page.getByRole('dialog', { name: 'Buscar soporte' });
  const input = dialog.getByRole('textbox', { name: 'Buscar soportes' });
  const closeButton = dialog.getByRole('button', { name: 'Cerrar' });
  const lastResult = dialog.getByRole('button').filter({ hasText: 'Soporte QA' });

  await expect(dialog).toBeVisible();
  await expect(input).toBeFocused();
  await expect(lastResult).toBeVisible();

  // A script or browser extension can move focus outside the modal; Tab must re-enter it.
  await trigger.focus();
  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();

  // Shift+Tab wraps to the last result; Tab from that result wraps back to the input.
  await page.keyboard.press('Shift+Tab');
  await expect(lastResult).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();

  // The close control remains in the normal keyboard sequence.
  await page.keyboard.press('Tab');
  await expect(closeButton).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(input).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
