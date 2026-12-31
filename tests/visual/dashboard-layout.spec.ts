import { test, expect } from './fixtures';

test.describe('Dashboard · estructura responsive', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/admin/stats', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: {
            total: 7,
            available: 5,
            reserved: 2,
            inactive: 0,
            mendozaTotal: 7,
            mendozaAvailable: 5,
            buenosAiresTotal: 0,
            buenosAiresAvailable: 0,
            tradicionalCount: 5,
            ledCount: 1,
            movilCount: 1,
            totalRequests: 3,
            pendingRequests: 1,
            plazaCount: 1,
            totalFaces: 9,
            availableFaces: 7,
            reservedFaces: 2,
          },
        }),
      });
    });
    await page.route('**/api/admin/requests', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', data: [] }),
      });
    });
    await page.goto('/dashboard');
  });

  test('mantiene navegación funcional y jerarquía del shell', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Panel de control' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Grupo Comunicarte' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Nuevo soporte' })).toHaveCSS('background-color', 'rgb(0, 125, 84)');
    await expect(page.getByRole('link', { name: 'Ver inventario' })).toHaveCSS('color', 'rgb(0, 125, 84)');
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Inventario', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Solicitudes Media Kits' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Crear Media Kit' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Inventario público' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Clientes' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Inventario por tipología' })).toBeVisible();
    await expect(page.getByText('Tradicionales', { exact: true })).toBeVisible();
    await expect(page.getByText('Pantallas LED', { exact: true })).toBeVisible();
    await expect(page.getByText('LED móvil', { exact: true })).toBeVisible();
    await expect(page.getByText('Caras disponibles', { exact: true })).toBeVisible();
    await expect(page.getByText('Caras reservadas', { exact: true })).toBeVisible();
    await expect(page.getByText('9 caras configuradas', { exact: true })).toBeVisible();

    const viewportWidth = page.viewportSize()?.width ?? 0;
    const sidebar = page.locator('aside');
    if (viewportWidth >= 768) {
      const sidebarBox = await sidebar.boundingBox();
      expect(sidebarBox?.width).toBeCloseTo(256, 0);
      const topbarBox = await page.locator('header').first().boundingBox();
      expect(topbarBox?.height).toBe(60);
    } else {
      const menuButton = page.getByRole('button', { name: 'Abrir menú' });
      const menuBounds = await menuButton.boundingBox();
      expect(menuBounds?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(menuBounds?.width ?? 0).toBeGreaterThanOrEqual(44);
      await menuButton.click();
      const sidebarBox = await sidebar.boundingBox();
      expect(sidebarBox?.width).toBeCloseTo(256, 0);
      await expect(sidebar.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible();
      const closeButton = sidebar.getByRole('button', { name: 'Cerrar menú' });
      const closeBounds = await closeButton.boundingBox();
      expect(closeBounds?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(closeBounds?.width ?? 0).toBeGreaterThanOrEqual(44);
    }

    const navLinks = sidebar.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link');
    for (let index = 0; index < await navLinks.count(); index += 1) {
      const bounds = await navLinks.nth(index).boundingBox();
      expect(bounds?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    for (const control of [
      sidebar.getByRole('link', { name: 'Inventario público' }),
      sidebar.getByRole('button', { name: 'Cerrar sesión' }),
      page.getByRole('link', { name: '0 solicitudes nuevas' }),
    ]) {
      const bounds = await control.boundingBox();
      expect(bounds?.height ?? 0).toBeGreaterThanOrEqual(44);
    }

    const hasHorizontalOverflow = await page.evaluate(() =>
      document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
  test('el shell no repite la validación de sesión protegida', async ({ page }) => {
    let sessionChecks = 0;
    await page.unroute('**/api/admin/session');
    await page.route('**/api/admin/session', async (route) => {
      sessionChecks += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', data: { authenticated: true } }),
      });
    });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'Panel de control' })).toBeVisible();
    // React StrictMode may perform the protected-route probe twice in development.
    // DashboardShell must not add a third request of its own.
    expect(sessionChecks).toBeLessThanOrEqual(2);
    expect(sessionChecks).toBeGreaterThanOrEqual(1);
  });

  test('captura el panel completo en desktop y mobile', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Panel de control' })).toBeVisible();
    await expect(page.getByText('Inventario total')).toBeVisible();
    await expect(page.getByText('7', { exact: true }).first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => true));

    const isDesktop = (page.viewportSize()?.width ?? 0) >= 768;
    await expect(page).toHaveScreenshot(`dashboard-${isDesktop ? 'desktop' : 'mobile'}.png`, {
      fullPage: true,
    });
  });

});
