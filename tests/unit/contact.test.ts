import test from 'node:test';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { handleContactSubmission } from '../../src/server/contact.ts';

let requestSequence = 0;

function createRequest(body: Record<string, unknown>): Request {
  requestSequence += 1;
  return {
    method: 'POST',
    body,
    // Simulate untrusted forwarding headers; Express's resolved req.ip is authoritative.
    headers: { 'x-real-ip': '198.51.100.200', 'x-forwarded-for': '198.51.100.200' },
    socket: { remoteAddress: '127.0.0.1' },
    ip: '203.0.113.20',
  } as unknown as Request;
}

function createResponse() {
  const result: { statusCode: number; body?: unknown } = { statusCode: 200 };
  const response = {
    status(code: number) {
      result.statusCode = code;
      return response;
    },
    json(body: unknown) {
      result.body = body;
      return response;
    },
  } as unknown as Response;
  return { response, result };
}

test('contact rejects missing required fields', async () => {
  const { response, result } = createResponse();
  await handleContactSubmission(createRequest({ name: 'María' }), response);
  assert.equal(result.statusCode, 400);
  assert.match(String((result.body as { message: string }).message), /nombre, email y mensaje/i);
});

test('contact acknowledges honeypot submissions without sending email', async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = (async () => {
    called = true;
    return new Response(null, { status: 200 });
  }) as typeof fetch;
  try {
    const { response, result } = createResponse();
    await handleContactSubmission(createRequest({ website: 'bot-filled-field' }), response);
    assert.equal(result.statusCode, 200);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('contact validates email before calling Resend', async () => {
  const { response, result } = createResponse();
  await handleContactSubmission(createRequest({
    name: 'María Pérez',
    email: 'not-an-email',
    message: 'Consulta comercial de prueba',
  }), response);
  assert.equal(result.statusCode, 400);
  assert.match(String((result.body as { message: string }).message), /email válido/i);
});

test('contact rate limiting uses Express-resolved req.ip, not spoofable forwarding headers', async () => {
  let receivedIp = '';
  const { response, result } = createResponse();
  await handleContactSubmission(createRequest({
    name: 'María Pérez',
    email: 'maria@example.com',
    message: 'Consulta comercial de prueba para validar la IP.',
  }), response, {
    allowRateLimit: async (ip) => { receivedIp = ip; return false; },
  });
  assert.equal(receivedIp, '203.0.113.20');
  assert.equal(result.statusCode, 429);
});

test('contact sends escaped content to the configured commercial recipient', async () => {
  const previousApiKey = process.env.RESEND_API_KEY;
  const previousFrom = process.env.CONTACT_FROM;
  const originalFetch = globalThis.fetch;
  let sentPayload: Record<string, unknown> | undefined;
  let persistedLead: Record<string, string> | undefined;

  process.env.RESEND_API_KEY = 'test-resend-key';
  process.env.CONTACT_FROM = 'Grupo Comunicarte <contacto@example.com>';
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    sentPayload = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return new Response(JSON.stringify({ id: 'test-email-id' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const { response, result } = createResponse();
    await handleContactSubmission(createRequest({
      name: '<script>alert(1)</script>',
      company: 'Agencia Ejemplo',
      email: 'CLIENTE@EXAMPLE.COM',
      phone: '+54 261 555 0101',
      message: 'Quiero una campaña de publicidad exterior.',
    }), response, {
      saveLead: async (lead) => { persistedLead = lead; return 'CONTACT-test-001'; },
      allowRateLimit: async () => true,
    });

    assert.equal(result.statusCode, 200);
    assert.equal((result.body as { status: string }).status, 'success');
    assert.equal((result.body as { requestId: string }).requestId, 'CONTACT-test-001');
    assert.deepEqual(persistedLead, {
      name: '<script>alert(1)</script>', company: 'Agencia Ejemplo', email: 'cliente@example.com',
      phone: '+54 261 555 0101', message: 'Quiero una campaña de publicidad exterior.',
    });
    assert.ok(sentPayload);
    assert.deepEqual(sentPayload.to, ['comercial@grupocomunicarte.com.ar']);
    assert.equal(sentPayload.reply_to, 'cliente@example.com');
    assert.match(String(sentPayload.html), /&lt;script&gt;/);
    assert.doesNotMatch(String(sentPayload.html), /<script>/);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousApiKey;
    if (previousFrom === undefined) delete process.env.CONTACT_FROM;
    else process.env.CONTACT_FROM = previousFrom;
  }
});


test('contact remains accepted when Resend is unavailable because the lead is persisted first', async () => {
  const previousApiKey = process.env.RESEND_API_KEY;
  const previousFrom = process.env.CONTACT_FROM;
  const originalFetch = globalThis.fetch;
  let persisted = false;
  let emailCalled = false;
  delete process.env.RESEND_API_KEY;
  delete process.env.CONTACT_FROM;
  globalThis.fetch = (async () => {
    emailCalled = true;
    return new Response(null, { status: 200 });
  }) as typeof fetch;

  try {
    const { response, result } = createResponse();
    await handleContactSubmission(createRequest({
      name: 'María Pérez', email: 'maria@example.com', message: 'Necesito una propuesta comercial.',
    }), response, { saveLead: async () => { persisted = true; return 'CONTACT-persisted-001'; }, allowRateLimit: async () => true });
    assert.equal(persisted, true);
    assert.equal(emailCalled, false);
    assert.equal(result.statusCode, 202);
    assert.equal((result.body as { requestId: string }).requestId, 'CONTACT-persisted-001');
  } finally {
    globalThis.fetch = originalFetch;
    if (previousApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousApiKey;
    if (previousFrom === undefined) delete process.env.CONTACT_FROM;
    else process.env.CONTACT_FROM = previousFrom;
  }
});

test('contact fails closed when the lead cannot be persisted', async () => {
  const previousApiKey = process.env.RESEND_API_KEY;
  const previousFrom = process.env.CONTACT_FROM;
  const originalFetch = globalThis.fetch;
  let emailCalled = false;
  process.env.RESEND_API_KEY = 'test-resend-key';
  process.env.CONTACT_FROM = 'Grupo Comunicarte <contacto@example.com>';
  globalThis.fetch = (async () => {
    emailCalled = true;
    return new Response(null, { status: 200 });
  }) as typeof fetch;

  try {
    const { response, result } = createResponse();
    await handleContactSubmission(createRequest({
      name: 'María Pérez', email: 'maria@example.com', message: 'Necesito una propuesta comercial.',
    }), response, { saveLead: async () => { throw new Error('database unavailable'); }, allowRateLimit: async () => true });
    assert.equal(result.statusCode, 503);
    assert.equal(emailCalled, false);
  } finally {
    globalThis.fetch = originalFetch;
    if (previousApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousApiKey;
    if (previousFrom === undefined) delete process.env.CONTACT_FROM;
    else process.env.CONTACT_FROM = previousFrom;
  }
});


test('contact enforces the distributed submission limit before persisting the lead', async () => {
  let saveCalled = false;
  const { response, result } = createResponse();
  await handleContactSubmission(createRequest({
    name: 'María Pérez', email: 'maria@example.com', message: 'Necesito una propuesta comercial.',
  }), response, {
    allowRateLimit: async () => false,
    saveLead: async () => { saveCalled = true; return 'CONTACT-not-used'; },
  });
  assert.equal(result.statusCode, 429);
  assert.equal(saveCalled, false);
});

test('contact fails closed when the distributed rate-limit store is unavailable', async () => {
  let saveCalled = false;
  const { response, result } = createResponse();
  await handleContactSubmission(createRequest({
    name: 'María Pérez', email: 'maria@example.com', message: 'Necesito una propuesta comercial.',
  }), response, {
    allowRateLimit: async () => { throw new Error('database unavailable'); },
    saveLead: async () => { saveCalled = true; return 'CONTACT-not-used'; },
  });
  assert.equal(result.statusCode, 503);
  assert.equal(saveCalled, false);
});
