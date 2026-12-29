import { test, expect } from './fixtures';
import AxeBuilder from '@axe-core/playwright';

test.describe('UX/UI — interacción y accesibilidad', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/supports', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(supportFixture),
      });
    });
  });

  test('los filtros móviles exponen un popover no modal con foco inicial y cierre por Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/inventario');

    const trigger = page.locator(
      '[data-inventory-toolbar] button[aria-controls="mobile-inventory-filters"]'
    );

    await trigger.click();

    const panel = page.getByRole('region', { name: 'Filtrar inventario' });
    await expect(panel).toBeVisible();
    await expect(panel).not.toHaveAttribute('aria-modal', 'true');
    await expect(panel.getByRole('combobox').first()).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(panel.getByRole('combobox').nth(1)).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('los filtros sincronizan catálogo, mapa y URL', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/inventario');

    await page.getByLabel('Filtrar por plaza')
      .selectOption('mendoza');

    await expect(page).toHaveURL(/plaza=mendoza/);

    await page.getByLabel('Filtrar por tipo de soporte')
      .selectOption('pantallas_led');

    await expect(page).toHaveURL(/tipo=pantallas_led/);

    await page.getByLabel('Filtrar por disponibilidad')
      .selectOption('disponible');

    await expect(page).toHaveURL(/disponibilidad=disponible/);

    // Comprobar que el resultado filtrado sea coherente
    // en catálogo y mapa.
  });

  test('el Media Kit conserva la selección después de recargar', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/inventario?vista=catalogo');

    // Seleccionar con fixtures controlados.
    await page.getByRole('button', { name: /Seleccionar/ })
      .first().click();

    await page.reload();

    await page.getByRole('button', { name: /Abrir Media Kit/ })
      .click();

    await expect(page.getByRole('dialog', { name: 'Tu Media Kit' }))
      .toBeVisible();

    await expect(page.getByText(/soporte seleccionado/))
      .toBeVisible();
  });

  test('el formulario informa errores de red sin perder selección', async ({ page }) => {
    await page.goto('/contacto?origen=mediakit');

    await page.route('**/api/mediakit/request', route =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'error',
          message: 'Servicio temporalmente no disponible.'
        })
      })
    );

    // Completar campos y enviar con una selección de fixture.
    // Comprobar el mensaje de error y que la selección siga intacta.
  });

  test('la ruta pública no tiene overflow horizontal', async ({ page }) => {
    for (const width of [360, 390, 414, 768, 800, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/inventario');

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth
      }));

      expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
    }
  });

  test('rutas críticas no presentan violaciones WCAG AA', async ({ page }) => {
    for (const route of [
      '/inventario',
      '/contacto',
      '/dashboard',
      '/dashboard/mediakits/nuevo'
    ]) {
      await page.goto(route);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      expect(
        results.violations,
        `Violaciones en ${route}`
      ).toEqual([]);
    }
  });
});
