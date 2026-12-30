import { expect, test } from '@playwright/test';

const fixture = {
  status: 'success',
  data: [{
    canonical_id: 'qa-inventory-selection',
    name: 'Soporte de selección QA',
    ciudad: 'mendoza',
    tipo_soporte: 'tradicional',
    family: 'traditional',
    address: 'Centro · Mendoza',
    lat: -32.89,
    lng: -68.84,
    disponibilidad: 'disponible',
    technical: { measures: '12 × 5 m', caras: 2, monthly_impacts: 125000 },
  }],
};

test.describe('Inventario público · selección persistente', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/supports', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(fixture),
    }));
    await page.goto('/inventario?vista=catalogo');
    await expect(page.getByRole('article')).toHaveCount(1);
  });

  test('con selección vacía muestra una sola acción para explorar el inventario', async ({ page }) => {
    await page.getByRole('button', { name: 'Abrir Media Kit' }).click();
    const dialog = page.getByRole('dialog', { name: 'Tu Media Kit' });
    await expect(dialog.getByRole('link', { name: 'Explorar inventario' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Seguir seleccionando' })).toHaveCount(0);
    await expect(dialog.getByRole('link')).toHaveCount(1);
  });

  test('mantiene el acceso al Media Kit en el encabezado sin una barra negra fija', async ({ page }) => {
    await page.getByRole('button', { name: /Añadir caras disponibles|Añadir cara disponible|Añadir al Media Kit/ }).click();
    await expect(page.locator('div.fixed.inset-x-0.bottom-0')).toHaveCount(0);
    const access = page.getByRole('button', { name: 'Abrir Media Kit, 1 soporte seleccionado' });
    await expect(access).toBeVisible();
    await access.click();
    await expect(page.getByRole('dialog', { name: 'Tu Media Kit' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Tu Media Kit' }).getByText('Soporte de selección QA')).toBeVisible();
  });

  test('conserva la selección y el acceso al Media Kit al cambiar a mapa', async ({ page }) => {
    await page.getByRole('button', { name: /Añadir caras disponibles|Añadir cara disponible|Añadir al Media Kit/ }).click();
    const access = page.getByRole('button', { name: 'Abrir Media Kit, 1 soporte seleccionado' });
    await expect(access).toBeVisible();
    if ((page.viewportSize()?.width ?? 1024) < 768) await page.locator('[data-inventory-toolbar] button[aria-controls="mobile-inventory-filters"]').click();
    await page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }).click();
    await expect(access).toBeVisible();
    await expect(page.locator('.leaflet-container')).toBeVisible();
  });
});
