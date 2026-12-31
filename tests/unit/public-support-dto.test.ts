import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeAdminSupport, sanitizePublicSupport } from '../../src/server/publicSupportDto.ts';

test('public support DTO removes private storage, ownership and pricing metadata recursively', () => {
  const source = {
    canonical_id: 'mza-trad-01',
    tenant_id: 'tenant-default',
    tenant_ownership_evidence: { source: 'source-pdf' },
    tenant_ownership_assigned_by: 'admin@example.invalid',
    pricing: { monthly_price: 12345 },
    media: [{
      metadata: {
        storage_key: 'private-snake-key',
        storageKey: 'private-camel-key',
        'storage-key': 'private-kebab-key',
        r2StorageKey: 'private-r2-key',
        storage_bucket: 'private-bucket',
        sha256: 'private-fingerprint',
        bucketName: 'private-bucket-name',
        tenantId: 'tenant-private',
        approvedPrices: { 'mza-trad-01': 12345 },
        role: 'cover',
        alt: 'Imagen pública',
      },
    }],
    technical: {
      metadata: {
        monthly_price: 12345,
        pricing: { currency: 'ARS' },
        public_note: 'Dato público',
      },
    },
  } as any;

  const publicSupport = sanitizePublicSupport(source) as any;
  assert.equal(publicSupport.tenant_id, undefined);
  assert.equal(publicSupport.tenant_ownership_evidence, undefined);
  assert.equal(publicSupport.tenant_ownership_assigned_by, undefined);
  assert.equal(publicSupport.pricing, undefined);
  assert.deepEqual(publicSupport.media[0].metadata, {
    role: 'cover',
    alt: 'Imagen pública',
  });
  assert.deepEqual(publicSupport.technical.metadata, {
    public_note: 'Dato público',
  });
  assert.equal(JSON.stringify(publicSupport).includes('private-'), false);
});

test('admin inventory can retain ownership while private pricing and storage remain filtered', () => {
  const source = {
    canonical_id: 'mza-trad-01',
    tenant_id: 'tenant-default',
    tenant_ownership_evidence: { source: 'source-pdf' },
    pricing: { monthly_price: 12345 },
    media: [{ metadata: { storage_key: 'private-key', monthly_price: 12345, role: 'cover' } }],
  } as any;

  const adminSupport = sanitizePublicSupport(source, true) as any;
  assert.equal(adminSupport.tenant_id, 'tenant-default');
  assert.deepEqual(adminSupport.tenant_ownership_evidence, { source: 'source-pdf' });
  assert.equal(adminSupport.pricing, undefined);
  assert.deepEqual(adminSupport.media[0].metadata, { role: 'cover' });
});


test('admin support DTO preserves top-level pricing and ownership while removing private storage metadata', () => {
  const source = {
    canonical_id: 'mza-trad-01',
    tenant_id: 'tenant-default',
    tenant_ownership_evidence: { source: 'inventario.pdf', page: 2 },
    pricing: { exhibition_price: '125000', installation_price: '25000', currency: 'ARS' },
    media: [{
      url: '/api/media/1',
      metadata: { storage_key: 'private-key', bucket: 'private-bucket', role: 'cover' },
    }],
  } as any;

  const adminSupport = sanitizeAdminSupport(source) as any;
  assert.equal(adminSupport.tenant_id, 'tenant-default');
  assert.deepEqual(adminSupport.tenant_ownership_evidence, { source: 'inventario.pdf', page: 2 });
  assert.deepEqual(adminSupport.pricing, source.pricing);
  assert.deepEqual(adminSupport.media[0].metadata, { role: 'cover' });
  assert.equal(JSON.stringify(adminSupport).includes('private-key'), false);
});
