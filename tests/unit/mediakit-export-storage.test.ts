import test from 'node:test';
import assert from 'node:assert/strict';
import { createMediaKitPdf, createMediaKitPpt } from '../../src/lib/adminMediaKitExport.ts';
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_DOCUMENT_UPLOAD_BYTES,
  createMediaKitAssetKey,
  getMediaKitExportStorageAdapter,
  isValidMediaKitExportPayload,
} from '../../src/server/r2StorageAdapter.ts';

test('Media Kit export keys are isolated by kit and format', () => {
  assert.equal(createMediaKitAssetKey('KIT-REQ-001', 'pdf'), 'mediakit/KIT-REQ-001/exports/pdf.pdf');
  assert.equal(createMediaKitAssetKey('KIT-REQ-001', 'pptx'), 'mediakit/KIT-REQ-001/exports/pptx.pptx');
  const hostile = createMediaKitAssetKey('../../KIT/REQ', 'pdf');
  assert.ok(hostile.startsWith('mediakit/'));
  assert.equal(hostile.includes('..'), false);
  assert.equal(hostile.includes('\\\\'), false);
});

test('document MIME types are allowed only by the dedicated Media Kit export path', () => {
  assert.equal(ALLOWED_DOCUMENT_MIME_TYPES.has('application/pdf'), true);
  assert.equal(ALLOWED_DOCUMENT_MIME_TYPES.has('application/vnd.openxmlformats-officedocument.presentationml.presentation'), true);
  assert.equal(ALLOWED_MEDIA_MIME_TYPES.has('application/pdf'), false);
  assert.equal(ALLOWED_MEDIA_MIME_TYPES.has('application/vnd.openxmlformats-officedocument.presentationml.presentation'), false);
  assert.equal(MAX_DOCUMENT_UPLOAD_BYTES, 4 * 1024 * 1024);
});

test('Media Kit upload rejects signature-only placeholder documents', () => {
  const placeholderPdf = Buffer.from('%PDF-1.4\n% placeholder');
  const placeholderPptx = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00, 0x00, 0x00]);

  assert.equal(isValidMediaKitExportPayload('pdf', placeholderPdf), false);
  assert.equal(isValidMediaKitExportPayload('pptx', placeholderPptx), false);
  assert.equal(isValidMediaKitExportPayload('pdf', placeholderPptx), false);
  assert.equal(isValidMediaKitExportPayload('pptx', placeholderPdf), false);
});

test('Media Kit upload accepts structurally complete files from the canonical export generators', async () => {
  const lead = {
    name: 'Cliente de prueba',
    email: 'qa@example.test',
    company: 'Marca de prueba',
    phone: '2610000000',
    proposalPeriod: '4 semanas',
    proposalAmount: 'ARS 1.200.000',
  };
  const supports = [
    { canonical_id: 'qa-1', name: 'Cartel Centro', ciudad: 'Mendoza', tipo_soporte: 'Cartel tradicional' },
  ];

  const pdfBlob = await createMediaKitPdf(lead, supports, 'QA-STORAGE');
  const pptxBlob = await createMediaKitPpt(lead, supports, 'QA-STORAGE');
  const pdf = Buffer.from(await pdfBlob.arrayBuffer());
  const pptx = Buffer.from(await pptxBlob.arrayBuffer());

  assert.ok(pdf.length > 1000);
  assert.ok(pptx.length > 1000);
  assert.equal(isValidMediaKitExportPayload('pdf', pdf), true);
  assert.equal(isValidMediaKitExportPayload('pptx', pptx), true);
});

test('Media Kit exports fail closed without a dedicated export bucket', () => {
  const keys = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME', 'R2_EXPORTS_BUCKET_NAME'] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    process.env.R2_ACCOUNT_ID = 'test-account';
    process.env.R2_ACCESS_KEY_ID = 'test-access-key';
    process.env.R2_SECRET_ACCESS_KEY = 'test-secret-key';
    process.env.R2_BUCKET_NAME = 'shared-catalogue-bucket';
    delete process.env.R2_EXPORTS_BUCKET_NAME;
    assert.throws(() => getMediaKitExportStorageAdapter(), /R2_EXPORTS_BUCKET_NAME/);
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key]!;
    }
  }
});
