import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveSupportIds } from '../../src/lib/supportArchive';

function response(ok: boolean, payload: unknown) {
  return { ok, json: async () => payload };
}

test('counts HTTP failures even when fetch resolves with a JSON success body', async () => {
  const result = await archiveSupportIds(['ok', 'http-fail'], async (id) =>
    id === 'ok'
      ? response(true, { status: 'success' })
      : response(false, { status: 'success' }),
  );

  assert.deepEqual(result, {
    archivedIds: ['ok'],
    failedIds: ['http-fail'],
  });
});

test('counts API-level failures and malformed responses as failed', async () => {
  const result = await archiveSupportIds(['api-fail', 'invalid-json'], async (id) =>
    id === 'api-fail'
      ? response(true, { status: 'error', message: 'Rejected' })
      : { ok: true, json: async () => { throw new Error('invalid JSON'); } },
  );

  assert.deepEqual(result, {
    archivedIds: [],
    failedIds: ['api-fail', 'invalid-json'],
  });
});

test('keeps network failures retryable without losing successful IDs', async () => {
  const result = await archiveSupportIds(['first', 'second', 'third'], async (id) => {
    if (id === 'second') throw new Error('Network unavailable');
    return response(true, { status: 'success' });
  });

  assert.deepEqual(result, {
    archivedIds: ['first', 'third'],
    failedIds: ['second'],
  });
});
