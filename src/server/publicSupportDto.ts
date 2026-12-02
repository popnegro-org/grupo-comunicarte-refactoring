import type { InventoryItem } from '../types.ts';

const PRIVATE_METADATA_KEYS = new Set([
  'storage_key',
  'storage_bucket',
  'storagebucket',
  'bucket',
  'bucket_name',
  'bucketname',
  'object_key',
  'objectkey',
  'r2_bucket',
  'r2bucket',
  'tenant_id',
  'tenantid',
  'tenant_ownership_evidence',
  'tenantownershipevidence',
  'tenant_ownership_assigned_by',
  'tenant_ownership_assigned_at',
  'pricing',
]);

function sanitizeMetadata(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeMetadata);
  if (!value || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !PRIVATE_METADATA_KEYS.has(key.replace(/[-\s]/g, '').toLowerCase()))
      .map(([key, nested]) => [key, sanitizeMetadata(nested)]),
  );
}

/**
 * Public inventory DTO boundary: internal pricing, ownership and storage details are never public.
 * Admin inventory may retain top-level tenant ownership for explicit operational assignment,
 * but pricing and private storage metadata remain available only through protected endpoints.
 */
export function sanitizePublicSupport(item: InventoryItem, includeOwnership = false): InventoryItem {
  const {
    pricing: _pricing,
    tenant_id: _tenantId,
    tenant_ownership_evidence: _ownershipEvidence,
    ...safeItem
  } = item as InventoryItem & {
    pricing?: unknown;
    tenant_id?: unknown;
    tenant_ownership_evidence?: unknown;
  };

  const sanitizedItem = sanitizeMetadata(safeItem) as InventoryItem;
  return (includeOwnership
    ? {
        ...sanitizedItem,
        tenant_id: (item as any).tenant_id ?? null,
        tenant_ownership_evidence: (item as any).tenant_ownership_evidence ?? null,
      }
    : sanitizedItem) as InventoryItem;
}
