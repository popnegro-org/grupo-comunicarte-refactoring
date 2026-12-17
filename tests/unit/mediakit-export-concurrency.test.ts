import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createMediaKitExportUploadKey,
  isValidMediaKitExportStorageKey,
} from '../../src/server/r2StorageAdapter.ts';

test('Media Kit export upload keys are unique per concurrent replacement', () => {
  const keys = Array.from({ length: 32 }, () => createMediaKitExportUploadKey('KIT-2026-1234-5678', 'pdf'));
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(keys.every((key) => isValidMediaKitExportStorageKey('KIT-2026-1234-5678', 'pdf', key)));
});

test('Media Kit export storage keys are scoped to kit and format', () => {
  const key = createMediaKitExportUploadKey('KIT-2026-1234-5678', 'pptx');
  assert.equal(isValidMediaKitExportStorageKey('KIT-2026-1234-5678', 'pptx', key), true);
  assert.equal(isValidMediaKitExportStorageKey('KIT-2026-1234-9999', 'pptx', key), false);
  assert.equal(isValidMediaKitExportStorageKey('KIT-2026-1234-5678', 'pdf', key), false);
  assert.equal(isValidMediaKitExportStorageKey('KIT-2026-1234-5678', 'pptx', key.replace(/-[a-f0-9]{32}/, '-../')), false);
});

test('Media Kit export storage keys preserve legacy deterministic exports and reject traversal', () => {
  assert.equal(isValidMediaKitExportStorageKey(
    'KIT-2026-1234-5678',
    'pdf',
    'mediakit/KIT-2026-1234-5678/exports/pdf.pdf',
  ), true);
  assert.equal(isValidMediaKitExportStorageKey(
    'KIT-2026-1234-5678',
    'pdf',
    'mediakit/KIT-2026-1234-5678/exports/pdf-../evil.pdf',
  ), false);
});
