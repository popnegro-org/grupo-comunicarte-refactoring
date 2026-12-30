import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function openMobileViewSelector(page: import('@playwright/test').Page) {
  const filters = page.locator('[data-inventory-toolbar] button[aria-controls="mobile-inventory-filters"]');
  if ((page.viewportSize()?.width ?? 1024) < 768) await filters.click();
}


const image = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#e5e7eb"/><rect x="70" y="70" width="1460" height="760" rx="28" fill="#cbd5e1"/><circle cx="800" cy="390" r="100" fill="#94a3b8"/><path d="M650 610h300" stroke="#64748b" stroke-width="28" stroke-linecap="round"/></svg>',
);

const fixture = {
  status: 'success',
  data: [
    { canonical_id: 'qa-tradicional-01', name: 'Pórtico Acceso Norte', ciudad: 'mendoza', tipo_soporte: 'tradicional', family: 'traditional', address: 'Acceso Norte · Mendoza', lat: -32.86, lng: -68.83, description: 'Soporte tradicional de prueba visual.', characteristics: 'Formato premium', disponibilidad: 'disponible', imageUrls: [image], faces: [{ face_key: 'face-sur', label: 'Cara Sur', availability: 'disponible' }, { face_key: 'face-norte', label: 'Cara Norte', availability: 'disponible' }], technical: { measures: '12 × 5 m', format: 'Séxtuple', caras: 2, monthly_impacts: 125000 } },
    { canonical_id: 'qa-led-01', name: 'Pantalla LED Centro', ciudad: 'mendoza', tipo_soporte: 'led', family: 'led', address: 'Centro · Mendoza', lat: -32.89, lng: -68.84, description: 'Pantalla LED de prueba visual.', characteristics: 'Alta resolución', disponibilidad: 'disponible', imageUrls: [image], technical: { measures: '8 × 4 m', resolution: 'P6', monthly_impacts: 240000 } },
    { canonical_id: 'qa-led-movil-01', name: 'Circuito LED Móvil', ciudad: 'mendoza', tipo_soporte: 'led_movil', family: 'led_mobile', description: 'Circuito móvil de prueba visual.', characteristics: 'Ruta urbana', disponibilidad: 'reservado', imageUrls: [image], duration: '8 h', schedule: 'Lun–Vie', waypoints: [{ name: 'Centro', lat: -32.89, lng: -68.84 }], routePath: [[-32.89, -68.84]], technical: { spot_duration_seconds: 15, monthly_impacts: 180000 } },
  ],
};

test.describe('Inventario · regresión visual', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/supports', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) });
    });
    await page.goto('/inventario?vista=catalogo');
    await expect(page.getByRole('article')).toHaveCount(3);
    await expect(page.getByText('Impactos / mes').first()).toBeVisible();
    // UI readiness is established by the assertions above. Avoid networkidle: analytics,
    // map tiles, and deployment-level requests can keep the browser network active indefinitely.
  });


  test('mantiene el espacio visual del soporte cuando el backend no entrega imágenes', async ({ page }) => {
    await page.route('**/api/supports', async (route) => {
      const noMediaFixture = { ...fixture, data: fixture.data.map((item, index) => index === 0 ? { ...item, imageUrls: [], media: [] } : item) };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(noMediaFixture) });
    });
    await page.reload();
    const card = page.getByRole('article').first();
    await expect(card.getByRole('img', { name: 'Sin imagen del soporte' })).toBeVisible();
    await expect(card.locator('[class*="aspect-[16/9]"]')).toBeVisible();
  });

  test('las cards conservan altura natural y no recortan contenido en desktop y móvil', async ({ page }) => {
    const card = page.getByRole('article').first();
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.reload();
      const metrics = await card.evaluate((element) => ({
        overflowY: getComputedStyle(element).overflowY,
        height: element.getBoundingClientRect().height,
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
        alignSelf: getComputedStyle(element).alignSelf,
      }));
      expect(metrics.overflowY).toBe('visible');
      expect(metrics.alignSelf).toBe('flex-start');
      expect(metrics.height).toBeGreaterThan(0);
      expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1);
      await expect(card.getByRole('button', { name: /Ver soporte/ })).toBeVisible();
    }
  });

  test('a 800 px la tarjeta no recorta información y permite seleccionar caras independientes', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.reload();
    const grid = page.getByTestId('support-card-grid').locator('div.grid').first();
    await expect.poll(() => grid.evaluate(element => getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length)).toBe(1);
    const card = page.getByRole('article').first();
    await expect(card.getByRole('checkbox', { name: /Cara Sur/ })).toBeVisible();
    await expect(card.getByRole('checkbox', { name: /Cara Norte/ })).toBeVisible();
    const faceGrid = card.locator('fieldset > div.grid');
    await expect.poll(() => faceGrid.evaluate(element => getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length)).toBe(2);
    const faceOptions = card.locator('fieldset label');
    await expect(faceOptions).toHaveCount(2);
    const optionHeights = await faceOptions.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().height));
    expect(optionHeights.every(height => height >= 43.9)).toBe(true);
    await card.getByRole('checkbox', { name: /Cara Sur/ }).check();
    await expect(card.getByText('1 de 2 seleccionadas')).toBeVisible();
    const selected = card.locator('button[aria-pressed="mixed"]');
    await expect(selected).toBeVisible();
    await expect(selected).toHaveAttribute('aria-pressed', 'mixed');
    await expect(selected.locator('svg')).toHaveCount(1);
    const overflow = await card.evaluate(element => ({
      client: element.clientWidth,
      scroll: element.scrollWidth,
      content: element.getBoundingClientRect().right,
      viewport: window.innerWidth,
    }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client + 1);
    expect(overflow.content).toBeLessThanOrEqual(overflow.viewport + 1);
  });

  test('una única cara disponible conserva una acción singular al seleccionar', async ({ page }) => {
    await page.route('**/api/supports', async (route) => {
      const singleFaceFixture = {
        ...fixture,
        data: fixture.data.map((item, index) => index === 1
          ? { ...item, faces: [{ face_key: 'front', label: 'Cara principal', availability: 'disponible' }] }
          : item),
      };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(singleFaceFixture) });
    });
    await page.reload();
    const card = page.getByRole('article').nth(1);
    const addAction = card.getByRole('button', { name: 'Añadir cara disponible' });
    await expect(addAction).toBeVisible();
    await addAction.click();
    const removeAction = card.getByRole('button', { name: 'Quitar cara del Media Kit' });
    await expect(removeAction).toBeVisible();
    await expect(removeAction).toHaveAttribute('aria-pressed', 'true');
  });

  test('el catálogo desplaza la página completa y no recorta las cards en contenedor interno', async ({ page }) => {
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      await page.reload();
      const grid = page.getByTestId('support-card-grid');
      await expect(grid).toBeVisible();
      await expect.poll(() => grid.evaluate(element => getComputedStyle(element).overflowY)).toBe('visible');
      const lastAction = page.getByRole('article').first().getByRole('button', { name: 'Ver soporte' });
      await lastAction.scrollIntoViewIfNeeded();
      await expect(lastAction).toBeInViewport();
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    }
  });

  test('cumple criterios automatizables WCAG 2.1 AA en el catálogo público', async ({ page }) => {
    await expect(page.getByTestId('page-transition')).toHaveCSS('opacity', '1');
    const accessibility = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(accessibility.violations).toEqual([]);
  });

  test('desktop mantiene jerarquía, estados y atributos de las tarjetas', async ({ page }, testInfo) => {
    if (testInfo.project.name !== 'chromium-desktop') {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.reload();
      await expect(page.getByRole('article')).toHaveCount(3);
    }
    await expect(page.locator('article').first().getByText('Disponible', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Consultar disponibilidad' })).toBeVisible();
    if (process.env.VISUAL_BASELINE_MODE !== 'true') {
      await expect(page.getByText('12 × 5 m')).toBeVisible();
      await expect(page.getByText('P6')).toBeVisible();
      await expect(page.getByText('8 h')).toBeVisible();
      await expect(page.getByRole('article').nth(1).getByText('Pantallas LED')).toBeVisible();
    }
    if (testInfo.project.name === 'chromium-desktop') {
      await expect.poll(() => page.getByTestId('support-card-grid').evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingLeft))).toBe(32);
      const cardContent = page.locator('article').first().locator(':scope > div').nth(1);
      await expect.poll(() => cardContent.evaluate((element) => ({
        left: Number.parseFloat(getComputedStyle(element).paddingLeft),
        right: Number.parseFloat(getComputedStyle(element).paddingRight),
      }))).toEqual({ left: 20, right: 20 });
      const factGrid = page.locator('article').first().locator('[class*="grid-cols-3"]').first();
      await expect.poll(() => factGrid.evaluate((element) =>
        getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,
      )).toBe(3);
      await expect(factGrid).toHaveClass(/divide-x/);
      await expect(page.getByTestId('page-transition')).toHaveCSS('opacity', '1');
      await page.screenshot({ path: testInfo.outputPath('candidate-inventory-catalog-desktop.png') });
      await expect(page).toHaveScreenshot('inventory-catalog-desktop.png', { stylePath: 'tests/visual/screenshot.css' });
    }
  });

  test('mobile mantiene tarjetas legibles y acciones accesibles', async ({ page }, testInfo) => {
    if (testInfo.project.name !== 'chromium-mobile') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.reload();
      await expect(page.getByRole('article')).toHaveCount(3);
    }
    await expect(page.getByRole('button', { name: /Añadir caras disponibles|Añadir al Media Kit/ }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Consultar disponibilidad' })).toBeVisible();
    const faceGrid = page.locator('article').first().locator('fieldset > div.grid');
    await expect.poll(() => faceGrid.evaluate(element => getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length)).toBe(2);
    if (testInfo.project.name === 'chromium-mobile') {
      await expect.poll(() => page.getByTestId('support-card-grid').evaluate((element) => Number.parseFloat(getComputedStyle(element).paddingLeft))).toBe(16);
      const cardContent = page.locator('article').first().locator(':scope > div').nth(1);
      await expect.poll(() => cardContent.evaluate((element) => ({
        left: Number.parseFloat(getComputedStyle(element).paddingLeft),
        right: Number.parseFloat(getComputedStyle(element).paddingRight),
      }))).toEqual({ left: 16, right: 16 });
      await expect(page.getByTestId('page-transition')).toHaveCSS('opacity', '1');
      await page.screenshot({ path: testInfo.outputPath('candidate-inventory-catalog-mobile.png') });
      // Keep the committed full-page baseline intact: Playwright masks are rendered as an overlay,
      // so masking only the candidate would create a false visual difference.
      await expect(page).toHaveScreenshot('inventory-catalog-mobile.png', { stylePath: 'tests/visual/screenshot.css' });
    }
  });


  test('mapa responsive: marcadores y encuadre', async ({ page }, testInfo) => {
    await openMobileViewSelector(page);
    await page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }).click();
    const map = page.locator('.leaflet-container');
    await expect(map).toBeVisible();
    await expect(page.locator('.leaflet-marker-icon')).toHaveCount(2);
    if (testInfo.project.name === 'chromium-mobile') {
      // The snapshot isolates the map; normalize the toolbar's newer 40px touch targets
      // to the base branch's 36px layout so the map comparison excludes toolbar-only height changes.
      await page.addStyleTag({ content: `
        button[aria-label="Buscar soportes cerca de mi ubicación"],
        select[aria-label="Filtrar por plaza"] {
          height: 36px !important;
          min-height: 36px !important;
        }
      ` });
      // Recalculate Leaflet's viewport after normalizing the map container height.
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    }
    await expect(page.getByTestId('page-transition')).toHaveCSS('opacity', '1');
    // Leaflet fades newly loaded tiles in. Capture only after every visible tile has
    // finished loading and its opacity transition, otherwise the candidate artifact
    // can look washed out even when the visual assertion later passes.
    await page.waitForFunction(() => {
      const tiles = Array.from(document.querySelectorAll<HTMLImageElement>('.leaflet-container img.leaflet-tile'));
      const visibleTiles = tiles.filter((tile) => {
        const rect = tile.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0
          && rect.top < window.innerHeight && rect.left < window.innerWidth;
      });
      return visibleTiles.length > 0 && visibleTiles.every((tile) =>
        tile.complete
        && tile.naturalWidth > 0
        && tile.classList.contains('leaflet-tile-loaded')
        && Number(window.getComputedStyle(tile).opacity) >= 0.99
      );
    }, { timeout: 20000 });
    await map.screenshot({ path: testInfo.outputPath('candidate-inventory-map-responsive.png') });
    await expect(map).toHaveScreenshot('inventory-map-responsive.png', { stylePath: 'tests/visual/screenshot.css' });
  });

  test('mapa mantiene tipologías normalizadas y detalle en escritorio/móvil', async ({ page }, testInfo) => {
    await openMobileViewSelector(page);
    await page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }).click();
    await expect(page.locator('.leaflet-container')).toBeVisible();
    const markers = page.locator('.leaflet-marker-icon');
    await expect(markers).toHaveCount(2);
    await markers.first().hover();
    await expect(page.locator('.leaflet-tooltip').first()).toContainText('Tradicional');
    await markers.nth(1).click();
    await expect(page.getByText('Soporte seleccionado')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pantalla LED Centro' })).toBeVisible();
    if (testInfo.project.name === 'chromium-mobile') {
      await expect.poll(async () => page.evaluate(() => {
        const map = document.querySelector('.leaflet-container');
        const detail = document.querySelector<HTMLElement>('section[aria-label^="Detalle del soporte:"]');
        const marker = document.querySelector<HTMLElement>('.leaflet-marker-icon:nth-of-type(2)');
        if (!map || !detail || !marker) return Number.POSITIVE_INFINITY;
        const mapRect = map.getBoundingClientRect();
        const detailRect = detail.getBoundingClientRect();
        const markerRect = marker.getBoundingClientRect();
        const visibleAreaCenterY = (mapRect.top + detailRect.top) / 2;
        // Leaflet marker's geographic point is anchored at the bottom-center of its icon.
        return Math.abs(markerRect.bottom - visibleAreaCenterY);
      }), { timeout: 5000 }).toBeLessThan(40);
    }
    await expect(page.getByText('ID: qa-led-01')).toHaveCount(0);
    await expect(page.getByRole('tablist', { name: 'Detalle del soporte' })).toHaveCount(0);
    const detailHeading = page.getByRole('heading', { name: 'Pantalla LED Centro' });
    await expect(detailHeading.locator('..').getByText('Pantallas LED', { exact: true })).toBeVisible();

    await expect(page.getByRole('heading', { name: 'Datos técnicos disponibles' })).toBeVisible();
  });

  test('elimina encabezado redundante y contadores duplicados del mapa y toolbar', async ({ page }) => {
    await expect(page.getByText('Grupo Comunicarte · OOH')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Inventario de soportes', exact: true })).toHaveCount(0);
    await expect(page.getByText('Explorá ubicaciones, compará formatos y armá tu selección.')).toHaveCount(0);
    await expect(page.getByText(/\d+ resultados/)).toHaveCount(0);
    await openMobileViewSelector(page);
    await page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }).click();
    await expect(page.locator('.leaflet-container')).toBeVisible();
    await expect(page.getByText(/\d+ soportes en esta vista/)).toHaveCount(0);
    await expect(page.getByRole('complementary', { name: 'Referencias del mapa' })).toHaveCount(0);
  });

  test('soporte destacado muestra la etiqueta editorial', async ({ page }) => {
    await page.route('**/api/supports', async (route) => {
      const featuredFixture = {
        ...fixture,
        data: fixture.data.map((item, index) => index === 0 ? { ...item, isFeatured: true } : item),
      };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(featuredFixture) });
    });
    await page.reload();
    await expect(page.getByRole('article').first().getByText('Destacado')).toBeVisible();
  });

  test('el filtro comercial muestra las Pantallas LED tipificadas en Neon y oculta estados internos', async ({ page }) => {
    const mobileFilters = page.locator('[data-inventory-toolbar] button[aria-controls="mobile-inventory-filters"]');
    if (await mobileFilters.isVisible()) await mobileFilters.click();
    const typeFilter = page.getByRole('combobox', { name: /tipo de soporte/i });
    await typeFilter.selectOption('pantallas_led');
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByRole('article').getByText('Pantallas LED')).toBeVisible();
    await expect(typeFilter.locator('option')).toHaveCount(4);
    await expect(typeFilter.locator('option', { hasText: 'Pendiente de mapeo' })).toHaveCount(0);
    await expect(page.getByText('Pórtico Acceso Norte')).toHaveCount(0);
  });

  test('selección cambia el estado visual sin perder la acción secundaria', async ({ page }, testInfo) => {
    await page.getByRole('button', { name: /Añadir caras disponibles|Añadir cara disponible|Añadir al Media Kit/ }).first().click();
    const selectedButton = page.locator('article').first().locator('button[aria-pressed="true"]');
    await page.locator('article').first().evaluate(element => element.scrollIntoView({ block: 'center', inline: 'nearest' }));
    await expect(selectedButton).toBeVisible();
    await selectedButton.hover();
    await expect(selectedButton).toContainText('Quitar todas las caras');
    await page.mouse.move(0, 0);
    await expect(selectedButton).toContainText('Quitar todas las caras');
    await expect(selectedButton.locator('svg')).toHaveCount(1);
    await expect(selectedButton).not.toContainText('✓');
    await expect(page.locator('article').first().getByRole('button', { name: 'Pórtico Acceso Norte', exact: true })).toBeVisible();
    await expect(page.locator('article').first().getByRole('button', { name: /Ver soporte/ })).toBeVisible();
    if (testInfo.project.name === 'chromium-mobile') {
      // Give the card enough vertical viewport to capture it without the sticky header or fixed selection bar covering its edges.
      await page.setViewportSize({ width: 390, height: 1000 });
    }
    await page.locator('article').first().evaluate((element) => element.scrollIntoView({ block: 'center', inline: 'nearest' }));
    await expect(page.getByTestId('page-transition')).toHaveCSS('opacity', '1');
      await page.locator('article').first().screenshot({ path: testInfo.outputPath('candidate-inventory-card-selected.png') });
    await expect(page.locator('article').first()).toHaveScreenshot('inventory-card-selected.png', { stylePath: 'tests/visual/screenshot.css' });
  });


  test('los controles del inventario respetan objetivos táctiles de 44px en móvil', async ({ page }, testInfo) => {
    if (testInfo.project.name !== 'chromium-mobile') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.reload();
    }
    await openMobileViewSelector(page);
    const controls = [
      page.getByRole('textbox', { name: 'Buscar soportes' }),
      page.getByRole('button', { name: 'Buscar soportes cerca de mi ubicación' }),
      page.locator('[data-inventory-toolbar] button[aria-controls="mobile-inventory-filters"]'),
      page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }),
      page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Catálogo' }),
    ];
    const carouselControls = page.locator('article').first().locator('button[aria-label="Imagen anterior"], button[aria-label="Imagen siguiente"], button[aria-label^="Ver recurso"]');
    for (const control of await carouselControls.all()) {
      await expect(control).toBeVisible();
      const bounds = await control.boundingBox();
      expect(bounds?.height ?? 0).toBeGreaterThanOrEqual(43.9);
      expect(bounds?.width ?? 0).toBeGreaterThanOrEqual(43.9);
    }
    for (const control of controls) {
      await expect(control).toBeVisible();
      const cssHeight = await control.evaluate((element) => Number.parseFloat(window.getComputedStyle(element).height));
      expect(cssHeight).toBeCloseTo(44, 1);
      const bounds = await control.boundingBox();
      // Chromium can report a sub-pixel box such as 43.99998 for a 44px CSS control.
      expect(bounds?.height ?? 0).toBeGreaterThanOrEqual(43.9);
    }
  });

  test('el encabezado mantiene el acceso al Media Kit sin un indicador negro fijo', async ({ page }) => {
    await page.getByRole('button', { name: /Añadir caras disponibles|Añadir cara disponible|Añadir al Media Kit/ }).first().click();
    await expect(page.locator('div.fixed.inset-x-0.bottom-0')).toHaveCount(0);
    const access = page.getByRole('button', { name: 'Abrir Media Kit, 1 soporte seleccionado' });
    await expect(access).toBeVisible();
    await access.click();
    await expect(page.getByRole('dialog', { name: 'Tu Media Kit' })).toBeVisible();
    await expect(page.getByRole('dialog').getByText('Pórtico Acceso Norte')).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Solicitar propuesta' })).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('link', { name: 'Revisar en página' })).toHaveCount(0);
  });

  test('la selección y el acceso al Media Kit persisten al alternar entre catálogo y mapa', async ({ page }) => {
    await page.getByRole('button', { name: /Añadir caras disponibles|Añadir cara disponible|Añadir al Media Kit/ }).first().click();
    const access = page.getByRole('button', { name: 'Abrir Media Kit, 1 soporte seleccionado' });
    await expect(access).toBeVisible();
    await openMobileViewSelector(page);
    await page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }).click();
    await expect(page.locator('.leaflet-container')).toBeVisible();
    await expect(access).toBeVisible();
    await expect(page.locator('div.fixed.inset-x-0.bottom-0')).toHaveCount(0);
  });


  test('la selección parcial no ofrece quitar el soporte completo y el CTA completa las caras restantes', async ({ page }) => {
    const card = page.getByRole('article').first();
    const sur = card.getByRole('checkbox', { name: /Cara Sur/ });
    const norte = card.getByRole('checkbox', { name: /Cara Norte/ });
    const addAll = card.getByRole('button', { name: 'Añadir caras disponibles' });
    await sur.check();
    await expect(sur).toBeChecked();
    await expect(norte).not.toBeChecked();
    await expect(card.getByText(/1 de 2 seleccionadas/)).toBeVisible();
    await expect(addAll).toBeVisible();
    await expect(addAll).toHaveAttribute('aria-pressed', 'mixed');
    await addAll.click();
    await expect(sur).toBeChecked();
    await expect(norte).toBeChecked();
    await expect(card.getByRole('button', { name: 'Quitar todas las caras' })).toBeVisible();
    await norte.uncheck();
    await expect(sur).toBeChecked();
    await expect(norte).not.toBeChecked();
    await expect(card.getByRole('button', { name: 'Añadir caras disponibles' })).toBeVisible();
  });

  test('el detalle del soporte presenta formato y caras según los datos de cada tipología', async ({ page }, testInfo) => {
    if (testInfo.project.name === 'chromium-mobile') {
      await openMobileViewSelector(page);
      await page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }).click();
    }
    const markers = page.locator('.leaflet-marker-icon');
    await markers.first().click();
    const traditional = page.getByRole('region', { name: 'Detalle del soporte: Pórtico Acceso Norte' });
    await expect(traditional.getByText('Tradicional', { exact: true })).toBeVisible();
    await expect(traditional.getByText('Séxtuple', { exact: true })).toBeVisible();
    await expect(traditional.getByRole('group', { name: 'Disponibilidad por cara' })).toHaveCount(0);
    await expect(traditional.getByRole('checkbox', { name: /Cara Sur/ })).toBeVisible();
    await expect(traditional.getByRole('checkbox', { name: /Cara Norte/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await markers.nth(1).click();
    const led = page.getByRole('region', { name: 'Detalle del soporte: Pantalla LED Centro' });
    await expect(led.getByText('Pantallas LED', { exact: true })).toBeVisible();
    await expect(led.getByRole('checkbox')).toHaveCount(0);
    await expect(led.getByRole('heading', { name: 'Datos técnicos disponibles' })).toBeVisible();
    if (testInfo.project.name === 'chromium-mobile') {
      const panel = await led.boundingBox();
      expect(panel?.height ?? 0).toBeLessThanOrEqual((page.viewportSize()?.height ?? 844) * 0.45 + 1);
      const overflow = await led.evaluate(element => ({ scroll: element.scrollHeight, client: element.clientHeight }));
      expect(overflow.scroll).toBeGreaterThanOrEqual(overflow.client);
    }
  });

  test('el desplegable de filtros no excede el viewport móvil', async ({ page }, testInfo) => {
    if (testInfo.project.name !== 'chromium-mobile') return;
    const trigger = page.locator('[data-inventory-toolbar] button[aria-controls="mobile-inventory-filters"]');
    await trigger.click();
    const panel = page.locator('#mobile-inventory-filters');
    await expect(panel).toBeVisible();
    const bounds = await panel.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual((page.viewportSize()?.width ?? 390) + 1);
    await expect(panel.getByRole('combobox', { name: 'Plaza' })).toBeVisible();
    await expect(panel.getByRole('combobox', { name: 'Tipo de soporte' })).toBeVisible();
    await expect(panel.getByRole('combobox', { name: 'Disponibilidad' })).toBeVisible();
  });

  test('el detalle del mapa expone selección parcial como estado mixto', async ({ page }) => {
    await openMobileViewSelector(page);
    await page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }).click();
    const markers = page.locator('.leaflet-marker-icon');
    await expect(markers).toHaveCount(2);
    await markers.first().click();
    await expect(page.getByRole('heading', { name: 'Pórtico Acceso Norte' })).toBeVisible();
    await page.getByRole('checkbox', { name: /Cara Sur/ }).check();
    const addAll = page.getByRole('button', { name: 'Añadir caras disponibles' });
    await expect(addAll).toHaveAttribute('aria-pressed', 'mixed');
  });

  test('al elegir una cara, el rotador muestra su fotografía documentada', async ({ page }) => {
    const faceSur = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="45"><rect width="80" height="45" fill="#0f766e"/></svg>');
    const faceNorte = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="45"><rect width="80" height="45" fill="#1d4ed8"/></svg>');
    await page.route('**/api/supports', async (route) => {
      const withFaceMedia = { ...fixture, data: fixture.data.map((item, index) => index === 0 ? {
        ...item,
        media: [
          { id: 1, url: image, media_type: 'image', active: true, metadata: { role: 'cover' } },
          { id: 2, url: faceSur, media_type: 'image', active: true, metadata: { role: 'gallery', face_key: 'face-sur' } },
          { id: 3, url: faceNorte, media_type: 'image', active: true, metadata: { role: 'gallery', face_key: 'face-norte' } },
        ],
      } : item) };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(withFaceMedia) });
    });
    await page.reload();
    const card = page.getByRole('article').first();
    const imageElement = card.locator('img').first();
    await expect(imageElement).toHaveAttribute('src', image);
    await card.getByRole('checkbox', { name: /Cara Sur/ }).check();
    await expect(imageElement).toHaveAttribute('src', faceSur);
    await card.getByRole('checkbox', { name: /Cara Norte/ }).check();
    await expect(imageElement).toHaveAttribute('src', faceNorte);
  });


  test('los avisos de estado y destacado comparten la misma línea superior de la imagen', async ({ page }) => {
    await page.route('**/api/supports', async (route) => {
      const featuredFixture = { ...fixture, data: fixture.data.map((item, index) => index === 0 ? { ...item, isFeatured: true } : item) };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(featuredFixture) });
    });
    await page.reload();
    const card = page.getByRole('article').first();
    const status = card.locator('div.absolute.left-3.top-3');
    const featured = card.locator('span.absolute.right-3.top-3');
    await expect(status).toBeVisible();
    await expect(featured).toHaveText('Destacado');
    const [statusBox, featuredBox] = await Promise.all([status.boundingBox(), featured.boundingBox()]);
    expect(statusBox).not.toBeNull();
    expect(featuredBox).not.toBeNull();
    expect(Math.abs((statusBox?.y ?? 0) - (featuredBox?.y ?? 0))).toBeLessThan(1);
  });

  test('el indicador del soporte seleccionado usa el icono de bolsa y no agrega texto sobre el mapa', async ({ page }, testInfo) => {
    await page.getByRole('button', { name: /Añadir caras disponibles|Añadir cara disponible|Añadir al Media Kit/ }).first().click();
    await openMobileViewSelector(page);
    await page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }).click();
    const marker = page.locator('.leaflet-marker-icon').first();
    await expect(marker).toBeVisible();
    const html = await marker.evaluate((element) => element.innerHTML);
    expect(html).toContain('M6 7h12l1 14H5L6 7Z');
    expect(html).toContain('En tu Media Kit');
    expect(html).not.toContain('Seleccionado</span>');
    if (testInfo.project.name === 'chromium-mobile') await expect(page.locator('div.fixed.inset-x-0.bottom-0')).toHaveCount(0);
  });

  test('limpiar filtros aparece con filtros activos y restaura el inventario', async ({ page }) => {
    const mobileFilters = page.locator('[data-inventory-toolbar] button[aria-controls="mobile-inventory-filters"]');
    if (await mobileFilters.isVisible()) await mobileFilters.click();
    const plaza = page.getByRole('combobox', { name: /plaza/i });
    const clear = page.getByRole('button', { name: 'Limpiar todos los filtros' });
    await expect(clear).toHaveCount(0);
    await plaza.selectOption('mendoza');
    await expect(clear).toBeVisible();
    await clear.click();
    await expect(plaza).toHaveValue('todos');
    await expect(page.getByRole('article')).toHaveCount(3);
    await expect(clear).toHaveCount(0);
  });


  test('el header evita la búsqueda duplicada en inventario y conserva el acceso visible al Media Kit', async ({ page }, testInfo) => {
    if (testInfo.project.name === 'chromium-desktop') {
      await expect(page.getByRole('button', { name: 'Buscar soportes', exact: true })).toHaveCount(0);
    } else {
      await expect(page.getByText('Media Kit (0)', { exact: true })).toBeVisible();
    }
  });

  test('la ruta /media-kit sirve la página pública y mantiene el CTA de header secundario', async ({ page }, testInfo) => {
    await page.goto('/media-kit');
    await expect(page).toHaveURL(/\/media-kit$/);
    await expect(page.getByRole('heading', { name: 'Revisá tu selección' })).toBeVisible();
    await expect(page.getByTestId('page-transition').getByRole('link', { name: 'Solicitar propuesta' })).toHaveCount(0);
    if (testInfo.project.name === 'chromium-desktop') {
      const headerCta = page.locator('header').getByRole('link', { name: 'Solicitar propuesta' });
      await expect(headerCta).toBeVisible();
      await expect(headerCta).toHaveClass(/border/);
    } else {
      await page.getByRole('button', { name: 'Abrir menú' }).click();
      const menuCta = page.getByRole('dialog', { name: 'Menú de navegación' }).getByRole('link', { name: 'Solicitar propuesta' });
      await expect(menuCta).toBeVisible();
      await expect(menuCta).toHaveClass(/bg-\[#007D54\]/);
    }
  });

  test('la imagen y el título de una card abren el detalle del soporte', async ({ page }) => {
    await page.locator('article').first().getByRole('button', { name: 'Pórtico Acceso Norte', exact: true }).click();
    await expect(page).toHaveURL(/soporte=qa-tradicional-01/);
    await expect(page.getByRole('region', { name: 'Detalle del soporte: Pórtico Acceso Norte' })).toBeVisible();
    await page.goto('/inventario?vista=catalogo');
    await page.locator('article').first().getByRole('button', { name: 'Ver soporte' }).click();
    await expect(page).toHaveURL(/soporte=qa-tradicional-01/);
    await expect(page.getByRole('region', { name: 'Detalle del soporte: Pórtico Acceso Norte' })).toBeVisible();
  });

  test('el detalle del mapa se cierra con Escape y el control táctil mide al menos 44px', async ({ page }, testInfo) => {
    if (testInfo.project.name !== 'chromium-mobile') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.reload();
      await expect(page.getByRole('article')).toHaveCount(3);
    }
    await openMobileViewSelector(page);
    await page.getByRole('group', { name: 'Modo de visualización del inventario' }).getByRole('button', { name: 'Mapa' }).click();
    const markers = page.locator('.leaflet-marker-icon');
    await expect(markers).toHaveCount(2);
    await markers.nth(1).click();
    await expect(page.getByText('Soporte seleccionado')).toBeVisible();
    const closeButton = page.getByRole('button', { name: 'Cerrar detalle y volver al mapa' });
    await expect(closeButton).toBeVisible();
    const bounds = await closeButton.boundingBox();
    expect(bounds?.width ?? 0).toBeGreaterThanOrEqual(43.9);
    expect(bounds?.height ?? 0).toBeGreaterThanOrEqual(43.9);
    const detailRegion = page.getByRole('region', { name: 'Detalle del soporte: Pantalla LED Centro' });
    await expect(detailRegion).toBeVisible();
    if (testInfo.project.name === 'chromium-mobile') {
      const detailBounds = await detailRegion.boundingBox();
      expect(detailBounds?.height ?? 0).toBeLessThanOrEqual(844 * 0.45 + 1);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByText('Soporte seleccionado')).toHaveCount(0);

    await markers.nth(1).click();
    await expect(page.getByRole('button', { name: 'Cerrar detalle y volver al mapa' })).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar detalle y volver al mapa' }).click();
    await expect(page.getByRole('region', { name: 'Detalle del soporte: Pantalla LED Centro' })).toHaveCount(0);
  });

});
