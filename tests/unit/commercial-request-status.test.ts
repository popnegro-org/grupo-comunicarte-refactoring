import test from 'node:test';
import assert from 'node:assert/strict';
import { requiresSupportOwnershipForRequestStatus } from '../../src/server/commercialRequestStatus.ts';

test('commercial Media Kit transitions require verified support ownership', () => {
  assert.equal(requiresSupportOwnershipForRequestStatus('REQ-001', 'quoted'), true);
  assert.equal(requiresSupportOwnershipForRequestStatus('REQ-001', 'closed'), true);
  assert.equal(requiresSupportOwnershipForRequestStatus('REQ-001', 'contactado'), false);
});

test('general contact leads can close as inquiries but cannot bypass ownership for quoting or sending', () => {
  assert.equal(requiresSupportOwnershipForRequestStatus('CONTACT-abc', 'closed'), false);
  assert.equal(requiresSupportOwnershipForRequestStatus('CONTACT-abc', 'cerrado'), false);
  assert.equal(requiresSupportOwnershipForRequestStatus('CONTACT-abc', 'quoted'), true);
  assert.equal(requiresSupportOwnershipForRequestStatus('CONTACT-abc', 'enviado'), true);
});
