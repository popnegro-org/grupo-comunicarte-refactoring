import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Login mantiene jerarquía visual, formularios accesibles y layout responsive', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1, name: 'Grupo Comunicarte' })).toBeVisible();
  await expect(page.getByLabel('Usuario / Correo Electrónico')).toBeVisible();
  await expect(page.locator('#password')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();

  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(accessibility.violations, JSON.stringify(accessibility.violations, null, 2)).toEqual([]);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
  expect(pageErrors).toEqual([]);
});
