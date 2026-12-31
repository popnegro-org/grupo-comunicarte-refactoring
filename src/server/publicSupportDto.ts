import type { InventoryItem } from '../types.ts';

const PRIVATE_METADATA_KEYS = new Set([
  'storagekey',
  'r2storagekey',
  'r2storagebucket',
  'storagebucket',
  'bucket',
  'bucketname',
  'objectkey',
  'sha256',
  'r2bucket',
  'tenantid',
  'tenantownershipevidence',
  'tenantownershipassignedby',
  'tenantownershipassignedat',
  'pricing',
]);

function isPrivateMetadataKey(key: string): boolean {
  const normalized = key.replace(/[-_\s]/g, '').toLowerCase();
  return PRIVATE_METADATA_KEYS.has(normalized) || normalized.includes('price');
}

function sanitizeMetadata(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeMetadata);
  if (!value || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !isPrivateMetadataKey(key))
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

/** Protected admin DTO: retain top-level pricing and ownership, but never expose storage keys. */
export function sanitizeAdminSupport(item: InventoryItem): InventoryItem {
  const source = item as InventoryItem & {
    pricing?: unknown;
    tenant_id?: unknown;
    tenant_ownership_evidence?: unknown;
  };
  const { pricing, tenant_id, tenant_ownership_evidence, ...safeItem } = source;
  const sanitizedItem = sanitizeMetadata(safeItem) as InventoryItem;
  return {
    ...sanitizedItem,
    pricing: pricing as InventoryItem['pricing'],
    tenant_id: (tenant_id ?? null) as InventoryItem['tenant_id'],
    tenant_ownership_evidence: tenant_ownership_evidence ?? null,
  } as InventoryItem;
}
