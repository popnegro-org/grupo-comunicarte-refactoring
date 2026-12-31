import { test, expect } from './fixtures';

test('formulario general registra una consulta por el endpoint de contacto y muestra su referencia', async ({ page }) => {
  let payload: Record<string, unknown> | undefined;
  let mediaKitEndpointCalled = false;

  await page.route('**/api/contact', async (route) => {
    payload = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'success',
        requestId: 'CONTACT-test-001',
        message: 'Tu consulta quedó registrada. Nos pondremos en contacto a la brevedad.',
      }),
    });
  });
  await page.route('**/api/mediakit/request', async (route) => {
    mediaKitEndpointCalled = true;
    await route.abort();
  });

  await page.goto('/contacto');
  await page.getByLabel(/Nombre completo/).fill('María Pérez');
  await page.getByLabel('Empresa').fill('Agencia Demo');
  await page.getByLabel('Email *').fill('maria@example.com');
  await page.getByLabel('Teléfono').fill('+54 261 555 0100');
  await page.getByLabel(/Mensaje/).fill('Necesito una propuesta de publicidad exterior.');
  await page.getByRole('button', { name: 'Enviar consulta' }).click();

  await expect(page.getByRole('heading', { name: 'Consulta registrada' })).toBeVisible();
  await expect(page.getByText('Tu consulta quedó registrada. Nos pondremos en contacto a la brevedad.')).toBeVisible();
  await expect(page.getByText('Referencia CONTACT-test-001')).toBeVisible();
  expect(payload).toEqual({
    name: 'María Pérez',
    company: 'Agencia Demo',
    email: 'maria@example.com',
    phone: '+54 261 555 0100',
    message: 'Necesito una propuesta de publicidad exterior.',
  });
  expect(mediaKitEndpointCalled).toBe(false);
});

test('formulario general exige un mensaje antes de registrar la consulta', async ({ page }) => {
  let contactEndpointCalled = false;
  await page.route('**/api/contact', async (route) => {
    contactEndpointCalled = true;
    await route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ status: 'success' }) });
  });

  await page.goto('/contacto');
  await page.getByLabel(/Nombre completo/).fill('María Pérez');
  await page.getByLabel('Email *').fill('maria@example.com');
  await page.getByRole('button', { name: 'Enviar consulta' }).click();

  await expect(page.getByLabel(/Mensaje/)).toHaveAttribute('required', '');
  expect(contactEndpointCalled).toBe(false);
});
