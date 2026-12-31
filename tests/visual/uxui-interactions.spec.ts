import { test, expect } from './fixtures';
import AxeBuilder from '@axe-core/playwright';

const supportFixture = {
  status: 'success',
  data: [
    {
      canonical_id: 'qa-tradicional-01',
      name: 'Pórtico Acceso Norte',
      ciudad: 'mendoza',
      tipo_soporte: 'tradicional',
      family: 'traditional',
      address: 'Acceso Norte · Mendoza',
      lat: -32.86,
      lng: -68.83,
      description: 'Soporte tradicional de prueba para interacción.',
      characteristics: 'Formato premium',
      disponibilidad: 'disponible',
      imageUrls: ['data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%2290%22%3E%3Crect width=%22160%22 height=%2290%22 fill=%22%23cbd5e1%22/%3E%3C/svg%3E'],
      faces: [
        { face_key: 'face-sur', label: 'Cara Sur', availability: 'disponible' },
        { face_key: 'face-norte', label: 'Cara Norte', availability: 'disponible' }
      ],
      technical: { measures: '12 × 5 m', caras: 2, monthly_impacts: 125000 }
    },
    {
      canonical_id: 'qa-led-01',
      name: 'Pantalla LED Centro',
      ciudad: 'mendoza',
      tipo_soporte: 'led',
      family: 'led',
      address: 'Centro · Mendoza',
      lat: -32.89,
      lng: -68.84,
      description: 'Pantalla LED de prueba para filtros.',
      characteristics: 'Alta resolución',
      disponibilidad: 'disponible',
      imageUrls: ['data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%2290%22%3E%3Crect width=%22160%22 height=%2290%22 fill=%22%23cbd5e1%22/%3E%3C/svg%3E'],
      technical: { measures: '8 × 4 m', resolution: 'P6', monthly_impacts: 240000 }
    }
  ]
};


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
    await page.getByRole('button', { name: /Añadir caras disponibles|Añadir cara disponible|Añadir al Media Kit/ })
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


test('las rutas desconocidas muestran una página 404 accesible con salidas útiles', async ({ page }) => {
  await page.goto('/ruta-que-no-existe');
  await expect(page.getByRole('heading', { name: 'No encontramos esta página.' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Volver al inicio/ })).toHaveAttribute('href', '/');
  await expect(page.getByRole('link', { name: /Explorar inventario/ })).toHaveAttribute('href', '/inventario');
});


test('Novedades es accesible desde la navegación de escritorio y móvil', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Novedades' })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  const mobileNavigation = page.locator('#mobile-navigation').getByRole('navigation', { name: 'Navegación principal' });
  await expect(mobileNavigation.getByRole('link', { name: 'Novedades' })).toBeVisible();
});
