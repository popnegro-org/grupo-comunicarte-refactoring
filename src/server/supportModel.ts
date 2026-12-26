import crypto from 'crypto';
import { and, eq, inArray, isNotNull } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  supportFaces,
  supportLocations,
  tenants,
  supportMedia,
  supportPricing,
  supports,
  supportRoutes,
  supportTechnical,
} from '../db/schema.ts';
import { isSupportEligibleForPublicCatalog, resolveSupportTenantAssignment } from './tenantAccess.ts';
import { withSupportFaceCount } from '../lib/supportTechnicalFacts.ts';
import { getDocumentedSupportFaces } from '../lib/documentedSupportFaces.ts';
import { normalizeSupportMediaUrl } from './publicMediaPath.ts';
import {
  Disponibilidad,
  InventoryItem,
  LocationRecord,
  MobileRoute,
  Plaza,
  SupportCurrency,
  SupportFamily,
  SupportMediaItem,
  SupportMediaType,
  SupportPricing,
  SupportRouteData,
  SupportTechnicalData,
  TipoSoporte,
} from '../types.ts';

export const ALLOWED_FAMILIES: SupportFamily[] = ['traditional', 'medium_format', 'led', 'led_mobile'];
export const ALLOWED_MEDIA_TYPES: SupportMediaType[] = ['image', 'video', 'document'];
export const ALLOWED_DISPONIBILIDADES: Disponibilidad[] = ['disponible', 'reservado', 'inactivo'];
export const ALLOWED_CIUDADES: Plaza[] = ['mendoza', 'buenos-aires'];

type SupportRow = typeof supports.$inferSelect;
type SupportLocationRow = typeof supportLocations.$inferSelect;
type SupportTechnicalRow = typeof supportTechnical.$inferSelect;
type SupportPricingRow = typeof supportPricing.$inferSelect;
type SupportRouteRow = typeof supportRoutes.$inferSelect;
type SupportMediaRow = typeof supportMedia.$inferSelect;
type SupportFaceRow = typeof supportFaces.$inferSelect;
type SupportExecutor = Pick<typeof db, 'insert' | 'update' | 'delete' | 'select'>;

export interface SupportMediaInput {
  media_type: SupportMediaType;
  url: string;
  title?: string;
  alt?: string;
  mime_type?: string;
  sort_order?: number;
  metadata?: Record<string, unknown>;
  active?: boolean;
}

export interface SupportFaceInput {
  face_key: string;
  label: string;
  side?: string;
  width_meters?: number | null;
  height_meters?: number | null;
  width_pixels?: number | null;
  height_pixels?: number | null;
  substrate?: string;
  notes?: string;
  active?: boolean;
  sort_order?: number;
  metadata?: Record<string, unknown>;
}

export interface SupportWritePayload {
  tenant_id?: string | null;
  tenant_ownership_evidence?: string | null;
  tenant_ownership_assigned_by?: string;
  name?: string;
  ciudad?: Plaza;
  family?: SupportFamily;
  category?: SupportFamily;
  tipo_soporte?: TipoSoporte;
  lat?: number | string | null;
  lng?: number | string | null;
  address?: string;
  description?: string;
  characteristics?: string;
  mapa_url?: string;
  imageUrls?: string[];
  disponibilidad?: Disponibilidad;
  availableFrom?: string | null;
  isFeatured?: boolean;
  active?: boolean;
  technical?: Partial<SupportTechnicalData>;
  pricing?: Partial<SupportPricing> & { currency?: SupportCurrency | string };
  route?: Partial<SupportRouteData>;
  media?: SupportMediaInput[];
  faces?: SupportFaceInput[];
}

function hasOwn<T extends object>(obj: T, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function normalizeText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toSnakeCase(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolveFamily(payload: SupportWritePayload, currentTipo?: TipoSoporte | null): SupportFamily {
  const raw = (payload.family || payload.category || currentTipo || 'traditional').toString();
  if (raw === 'tradicional' || raw === 'traditional') return 'traditional';
  if (raw === 'medio_formato' || raw === 'medium_format' || raw === 'medium-format') return 'medium_format';
  if (raw === 'led_movil' || raw === 'led_mobile' || raw === 'mobile_led') return 'led_mobile';
  if (raw === 'led') return 'led';
  if (ALLOWED_FAMILIES.includes(raw as SupportFamily)) return raw as SupportFamily;
  return 'traditional';
}

export function familyToTipoSoporte(family: SupportFamily): TipoSoporte {
  if (family === 'led') return 'led';
  if (family === 'led_mobile') return 'led_movil';
  return 'tradicional';
}

export function validateFamily(family: string): asserts family is SupportFamily {
  if (!ALLOWED_FAMILIES.includes(family as SupportFamily)) {
    throw new Error(`Categoría desconocida: ${family}`);
  }
}

export function validateMediaType(mediaType: string): asserts mediaType is SupportMediaType {
  if (!ALLOWED_MEDIA_TYPES.includes(mediaType as SupportMediaType)) {
    throw new Error(`media_type inválido: ${mediaType}`);
  }
}

export function validateAvailability(value: unknown): asserts value is Disponibilidad {
  if (!ALLOWED_DISPONIBILIDADES.includes(value as Disponibilidad)) {
    throw new Error(`Disponibilidad inválida: ${String(value)}`);
  }
}

export function validateCoordinates(lat: unknown, lng: unknown) {
  const latValue = toNullableNumber(lat);
  const lngValue = toNullableNumber(lng);
  if ((lat !== null && lat !== undefined && lat !== '') !== (lng !== null && lng !== undefined && lng !== '')) {
    throw new Error('Coordenadas inválidas: lat y lng deben enviarse juntas o ambas omitirse.');
  }
  const latProvided = lat !== null && lat !== undefined && lat !== '';
  const lngProvided = lng !== null && lng !== undefined && lng !== '';
  if ((latProvided && latValue === null) || (lngProvided && lngValue === null)) {
    throw new Error('Coordenadas inválidas: lat/lng deben ser valores numéricos válidos.');
  }
  if (latValue !== null && (latValue < -90 || latValue > 90)) {
    throw new Error(`Coordenadas inválidas: lat fuera de rango (${latValue}).`);
  }
  if (lngValue !== null && (lngValue < -180 || lngValue > 180)) {
    throw new Error(`Coordenadas inválidas: lng fuera de rango (${lngValue}).`);
  }
  return { lat: latValue, lng: lngValue };
}

export function validatePricingInput(pricing?: Partial<SupportPricing> & { currency?: SupportCurrency | string }) {
  if (!pricing) return;
  const fields = ['exhibition_price', 'installation_price', 'printing_price', 'monthly_price', 'exclusive_price'] as const;
  for (const field of fields) {
    const value = (pricing as Record<string, unknown>)[field];
    if (value === undefined || value === null || value === '') continue;
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue < 0) {
      throw new Error(`Precio negativo o inválido en ${field}`);
    }
  }
  if (pricing.currency && !['ARS', 'USD'].includes(String(pricing.currency))) {
    throw new Error(`Moneda inválida: ${pricing.currency}`);
  }
}

export function validateSupportPayload(payload: SupportWritePayload) {
  const name = normalizeText(payload.name);
  if (!name) {
    throw new Error('name vacío');
  }

  const city = normalizeText(payload.ciudad);
  if (city && !ALLOWED_CIUDADES.includes(city as Plaza)) {
    throw new Error(`ciudad inválida: ${city}`);
  }

  const family = resolveFamily(payload);
  validateFamily(family);

  if (payload.disponibilidad !== undefined) {
    validateAvailability(payload.disponibilidad);
  }

  const { lat, lng } = validateCoordinates(payload.lat, payload.lng);
  validatePricingInput(payload.pricing);

  return {
    name,
    ciudad: (city || 'mendoza') as Plaza,
    family,
    tipo_soporte: familyToTipoSoporte(family),
    lat,
    lng,
    address: normalizeText(payload.address),
    description: normalizeText(payload.description),
    characteristics: normalizeText(payload.characteristics),
    mapa_url: normalizeText(payload.mapa_url),
    imageUrls: Array.isArray(payload.imageUrls) ? payload.imageUrls.filter((item) => typeof item === 'string' && item.trim()) : [],
    disponibilidad: payload.disponibilidad ?? 'disponible',
    availableFrom: payload.availableFrom === undefined ? undefined : payload.availableFrom === null ? null : normalizeText(payload.availableFrom),
    isFeatured: payload.isFeatured ?? false,
    active: payload.active ?? true,
    tenant_id: typeof payload.tenant_id === 'string' && payload.tenant_id.trim() ? payload.tenant_id.trim() : null,
    tenant_ownership_evidence: typeof payload.tenant_ownership_evidence === 'string' && payload.tenant_ownership_evidence.trim()
      ? payload.tenant_ownership_evidence.trim()
      : null,
  };
}

function mapPricingRow(row: SupportPricingRow | null | undefined): SupportPricing | null {
  if (!row) return null;
  return {
    exhibition_price: row.exhibitionPrice === null || row.exhibitionPrice === undefined ? 0 : Number(row.exhibitionPrice),
    installation_price: row.installationPrice === null || row.installationPrice === undefined ? 0 : Number(row.installationPrice),
    printing_price: row.printingPrice === null || row.printingPrice === undefined ? 0 : Number(row.printingPrice),
    monthly_price: row.monthlyPrice === null || row.monthlyPrice === undefined ? 0 : Number(row.monthlyPrice),
    exclusive_price: row.exclusivePrice === null || row.exclusivePrice === undefined ? 0 : Number(row.exclusivePrice),
    currency: (row.currency as SupportCurrency) || 'ARS',
    tax_included: row.taxIncluded ?? false,
    price_public: row.pricePublic ?? false,
  };
}

function mapMediaRows(rows: SupportMediaRow[], includePrivateStorageKey = false): SupportMediaItem[] {
  return rows
    .slice()
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.id - b.id)
    .map((row) => {
      const metadata = (row.metadata as Record<string, unknown> | null) || undefined;
      const publicMetadata = metadata && !includePrivateStorageKey
        ? Object.fromEntries(Object.entries(metadata).filter(([key]) => key !== 'storage_key'))
        : metadata;
      return {
        id: row.id,
        media_type: row.mediaType as SupportMediaType,
        url: normalizeSupportMediaUrl(row.url, row.id, typeof metadata?.storage_key === 'string'),
        title: row.title || undefined,
        alt: row.alt || undefined,
        mime_type: row.mimeType || undefined,
        sort_order: row.sortOrder,
        metadata: publicMetadata,
        active: row.active ?? true,
      };
    });
}

function mapTechnicalRow(row: SupportTechnicalRow | null | undefined): SupportTechnicalData | null {
  if (!row) return null;
  return {
    summary: row.summary || undefined,
    caras: Number((row.metadata as any)?.caras) || null,
    metadata: (row.metadata as Record<string, unknown>) || undefined,
    measures: row.measures || undefined,
    monthly_impacts: row.monthlyImpacts === null || row.monthlyImpacts === undefined ? null : Number(row.monthlyImpacts),
    resolution: row.resolution || undefined,
    turn_on_schedule: row.turnOnSchedule || undefined,
    daily_frequency: row.dailyFrequency || undefined,
    requirements: row.requirements || undefined,
    spot_duration_seconds: row.spotDurationSeconds ?? null,
    minimum_daily_outings: row.minimumDailyOutings ?? null,
    max_advertisers: row.maxAdvertisers ?? null,
    route_duration_hours: row.routeDurationHours === null || row.routeDurationHours === undefined ? null : Number(row.routeDurationHours),
    operation_days: row.operationDays || undefined,
    video_mode: row.videoMode || undefined,
  };
}

function mapRouteRow(row: SupportRouteRow | null | undefined): SupportRouteData | null {
  if (!row) return null;
  return {
    route_name: row.routeName || undefined,
    route_mode: row.routeMode || undefined,
    routePath: (row.routePath as [number, number][]) || [],
    waypoints: (row.waypoints as { name: string; lat: number | null; lng: number | null }[]) || [],
    default_route: row.defaultRoute ?? false,
    schedule: row.schedule || undefined,
    duration: row.duration || undefined,
    hours: row.hours || undefined,
    weekdays: row.weekdays || undefined,
    max_advertisers: row.maxAdvertisers ?? null,
    spot_duration_seconds: row.spotDurationSeconds ?? null,
    minimum_daily_outings: row.minimumDailyOutings ?? null,
    metadata: (row.metadata as Record<string, unknown>) || undefined,
  };
}

async function loadRelatedRecords(canonicalIds: string[]) {
  if (canonicalIds.length === 0) {
    return {
      locations: new Map<string, SupportLocationRow>(),
      technical: new Map<string, SupportTechnicalRow>(),
      pricing: new Map<string, SupportPricingRow>(),
      routes: new Map<string, SupportRouteRow>(),
      media: new Map<string, SupportMediaRow[]>(),
      faces: new Map<string, SupportFaceRow[]>(),
    };
  }

  const [locationsRows, technicalRows, pricingRows, routeRows, mediaRows, faceRows] = await Promise.all([
    db.select().from(supportLocations).where(inArray(supportLocations.supportCanonicalId, canonicalIds)),
    db.select().from(supportTechnical).where(inArray(supportTechnical.supportCanonicalId, canonicalIds)),
    db.select().from(supportPricing).where(inArray(supportPricing.supportCanonicalId, canonicalIds)),
    db.select().from(supportRoutes).where(inArray(supportRoutes.supportCanonicalId, canonicalIds)),
    db.select().from(supportMedia).where(inArray(supportMedia.supportCanonicalId, canonicalIds)),
    db.select().from(supportFaces).where(inArray(supportFaces.supportCanonicalId, canonicalIds)),
  ]);

  const locations = new Map<string, SupportLocationRow>();
  const technical = new Map<string, SupportTechnicalRow>();
  const pricing = new Map<string, SupportPricingRow>();
  const routes = new Map<string, SupportRouteRow>();
  const media = new Map<string, SupportMediaRow[]>();
  const faces = new Map<string, SupportFaceRow[]>();

  for (const row of locationsRows) locations.set(row.supportCanonicalId, row);
  for (const row of technicalRows) technical.set(row.supportCanonicalId, row);
  for (const row of pricingRows) pricing.set(row.supportCanonicalId, row);
  for (const row of routeRows) routes.set(row.supportCanonicalId, row);
  for (const row of mediaRows) {
    const current = media.get(row.supportCanonicalId) || [];
    current.push(row);
    media.set(row.supportCanonicalId, current);
  }
  for (const row of faceRows) {
    const current = faces.get(row.supportCanonicalId) || [];
    current.push(row);
    faces.set(row.supportCanonicalId, current);
  }

  return { locations, technical, pricing, routes, media, faces };
}

function rowToInventoryItem(
  row: SupportRow,
  related: Awaited<ReturnType<typeof loadRelatedRecords>>
): InventoryItem {
  const location = related.locations.get(row.canonicalId);
  const technical = related.technical.get(row.canonicalId);
  const pricing = related.pricing.get(row.canonicalId);
  const route = related.routes.get(row.canonicalId);
  const media = mapMediaRows(related.media.get(row.canonicalId) || []);
  const storedFaces = (related.faces.get(row.canonicalId) || [])
    .filter((face) => face.active !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const documentedFaces = getDocumentedSupportFaces(row.canonicalId);
  const legacyDefaultRows = storedFaces.filter((face) => face.faceKey === 'front' && face.label === 'Cara principal');
  const documentedKeys = new Set((documentedFaces || []).map((face) => face.face_key));
  const hasFaceLevelAvailability = storedFaces.some((face) => {
    const metadata = (face.metadata || {}) as Record<string, unknown>;
    return metadata.availability === 'disponible' || metadata.availability === 'reservado';
  });
  const fallbackAvailability = !hasFaceLevelAvailability && row.disponibilidad === 'reservado' ? 'reservado' as const : 'disponible' as const;
  const legacyPeriod = typeof row.availableFrom === 'string' ? row.availableFrom.split('|') : [];
  const fallbackReservedFrom = fallbackAvailability === 'reservado' ? legacyPeriod[0] || null : null;
  const fallbackReservedUntil = fallbackAvailability === 'reservado' ? legacyPeriod[1] || null : null;
  const canUseDocumentedOrientations = Boolean(documentedFaces)
    && storedFaces.every((face) => documentedKeys.has(face.faceKey) || (face.faceKey === 'front' && face.label === 'Cara principal'));
  const faces = canUseDocumentedOrientations && documentedFaces
    ? documentedFaces.map((documentedFace) => {
        const stored = storedFaces.find((face) => face.faceKey === documentedFace.face_key);
        const metadata = (stored?.metadata || {}) as Record<string, unknown>;
        return {
          ...documentedFace,
          availability: metadata.availability === 'reservado' ? 'reservado' as const : metadata.availability === 'disponible' ? 'disponible' as const : fallbackAvailability,
          reserved_from: typeof metadata.reserved_from === 'string' ? metadata.reserved_from : fallbackReservedFrom,
          reserved_until: typeof metadata.reserved_until === 'string' ? metadata.reserved_until : fallbackReservedUntil,
        };
      })
    : storedFaces.map((face) => {
        const metadata = (face.metadata || {}) as Record<string, unknown>;
        return {
          face_key: face.faceKey,
          label: face.label,
          side: face.side,
          availability: metadata.availability === 'reservado' ? 'reservado' as const : metadata.availability === 'disponible' ? 'disponible' as const : fallbackAvailability,
          reserved_from: typeof metadata.reserved_from === 'string' ? metadata.reserved_from : fallbackReservedFrom,
          reserved_until: typeof metadata.reserved_until === 'string' ? metadata.reserved_until : fallbackReservedUntil,
        };
      });
  const declaredFaceCount = Math.max(
    faces.length,
    storedFaces.length - legacyDefaultRows.length,
    Math.min(12, Number(technical?.metadata && (technical.metadata as any).caras) || 1),
  );
  for (let index = faces.length; index < declaredFaceCount; index += 1) {
    const suffix = String.fromCharCode(65 + index);
    faces.push({
      face_key: index === 0 ? 'front' : 'face-' + suffix,
      label: declaredFaceCount === 1 ? 'Cara principal' : 'Cara ' + suffix,
      side: index === 0 ? 'front' : 'side-' + suffix,
      availability: fallbackAvailability,
      reserved_from: fallbackReservedFrom,
      reserved_until: fallbackReservedUntil,
    });
  }
  const technicalData = withSupportFaceCount(
    mapTechnicalRow(technical),
    faces.map(() => ({ active: true })),
  );
  const family = (row.family as SupportFamily) || resolveFamily({ tipo_soporte: row.tipoSoporte as TipoSoporte });
  const isMobile = family === 'led_mobile' || row.tipoSoporte === 'led_movil';
  const imageUrls = media.filter((entry) => entry.media_type === 'image' && entry.active !== false).map((entry) => entry.url);
  const fallbackImages = (row.imageUrls as string[]) || [];

  const base = {
    canonical_id: row.canonicalId,
    tenant_id: row.tenantId ?? null,
    tenant_ownership_evidence: row.tenantOwnershipEvidence ?? null,
    name: row.name,
    ciudad: row.ciudad as Plaza,
    tipo_soporte: familyToTipoSoporte(family),
    family,
    active: row.active ?? true,
    description: row.description || '',
    characteristics: row.characteristics || '',
    mapa_url: row.mapaUrl || '',
    imageUrls: imageUrls.length > 0 ? imageUrls : fallbackImages,
    disponibilidad: (row.disponibilidad as Disponibilidad) || 'disponible',
    availableFrom: row.availableFrom || undefined,
    isFeatured: row.isFeatured ?? false,
    pricing: mapPricingRow(pricing) ?? undefined,
    media,
    faces,
    technical: technicalData ?? undefined,
  };

  if (isMobile) {
    const routeData = mapRouteRow(route);
    return {
      ...base,
      schedule: routeData?.schedule || row.schedule || '',
      duration: routeData?.duration || row.duration || '',
      waypoints: routeData?.waypoints || ((row.waypoints as any[]) || []),
      routePath: routeData?.routePath || ((row.routePath as [number, number][]) || []),
      ...(routeData ? { route: routeData } : {}),
    } as MobileRoute;
  }

  const locationLat = location?.lat ?? row.lat;
  const locationLng = location?.lng ?? row.lng;
  const locationAddress = location?.address ?? row.address ?? '';

  return {
    ...base,
    lat: locationLat !== null && locationLat !== undefined ? Number(locationLat) : null,
    lng: locationLng !== null && locationLng !== undefined ? Number(locationLng) : null,
    address: locationAddress || '',
  } as LocationRecord;
}

export async function getSupportCatalog(options?: { includeInactive?: boolean; includeUnassigned?: boolean }): Promise<InventoryItem[]> {
  const rows = options?.includeUnassigned
    ? await db.select().from(supports)
    : await db.select().from(supports).where(isNotNull(supports.tenantId));
  const filtered = rows.filter((row) => {
    const isComplete = Boolean(row.canonicalId && row.name && row.ciudad && row.tipoSoporte);
    const isActive = options?.includeInactive ? true : row.active !== false;
    const hasTenant = options?.includeUnassigned ? true : isSupportEligibleForPublicCatalog(row.tenantId, row.active !== false);
    return isComplete && isActive && hasTenant;
  });
  const canonicalIds = filtered.map((row) => row.canonicalId);
  const related = await loadRelatedRecords(canonicalIds);
  return filtered.map((row) => rowToInventoryItem(row, related));
}

export async function getSupportDetail(canonicalId: string, options?: { includeInactive?: boolean; includeUnassigned?: boolean }): Promise<InventoryItem | null> {
  const rows = await db.select().from(supports).where(eq(supports.canonicalId, canonicalId));
  if (rows.length === 0) return null;
  const row = rows[0];
  if (!(row.canonicalId && row.name && row.ciudad && row.tipoSoporte)) return null;
  if (!options?.includeUnassigned && !isSupportEligibleForPublicCatalog(row.tenantId, row.active !== false)) return null;
  if (!options?.includeInactive && row.active === false) return null;
  const related = await loadRelatedRecords([canonicalId]);
  return rowToInventoryItem(row, related);
}

export function generateCanonicalId(name: string, ciudad: Plaza, family: SupportFamily) {
  const base = toSnakeCase(`${ciudad}-${family}-${name}`);
  const hash = crypto.createHash('sha1').update(base).digest('hex').slice(0, 6);
  return `${base.slice(0, 42)}-${hash}`.replace(/-+/g, '-');
}

export async function ensureUniqueCanonicalId(candidate: string) {
  let canonicalId = candidate;
  let suffix = 1;
  while (true) {
    const existing = await db.select({ id: supports.id }).from(supports).where(eq(supports.canonicalId, canonicalId));
    if (existing.length === 0) return canonicalId;
    canonicalId = `${candidate}-${suffix}`;
    suffix += 1;
  }
}

function buildSupportCoreValues(canonicalId: string, payload: SupportWritePayload) {
  const normalized = validateSupportPayload(payload);
  return {
    canonicalId,
    tenantId: normalized.tenant_id,
    tenantOwnershipEvidence: normalized.tenant_ownership_evidence,
    tenantOwnershipAssignedBy: (payload as any).tenant_ownership_assigned_by || null,
    tenantOwnershipAssignedAt: normalized.tenant_id ? new Date() : null,
    name: normalized.name,
    ciudad: normalized.ciudad,
    tipoSoporte: normalized.tipo_soporte,
    family: normalized.family,
    active: normalized.active ?? true,
    lat: normalized.lat === null ? null : String(normalized.lat),
    lng: normalized.lng === null ? null : String(normalized.lng),
    address: normalized.address || null,
    description: normalized.description || null,
    characteristics: normalized.characteristics || null,
    mapaUrl: normalized.mapa_url || null,
    imageUrls: normalized.imageUrls || [],
    disponibilidad: normalized.disponibilidad,
    availableFrom: normalized.availableFrom || null,
    isFeatured: normalized.isFeatured ?? false,
    schedule: payload.route?.schedule || null,
    duration: payload.route?.duration || null,
    waypoints: payload.route?.waypoints || null,
    routePath: payload.route?.routePath || null,
  };
}

async function syncSupportLocation(executor: SupportExecutor, canonicalId: string, payload: SupportWritePayload, core: ReturnType<typeof buildSupportCoreValues>) {
  await executor
    .insert(supportLocations)
    .values({
      supportCanonicalId: canonicalId,
      name: core.name,
      ciudad: core.ciudad,
      family: core.family,
      category: payload.category || core.family,
      lat: core.lat === null ? null : String(core.lat),
      lng: core.lng === null ? null : String(core.lng),
      address: core.address,
      mapaUrl: core.mapaUrl,
      availability: core.disponibilidad,
      availableFrom: core.availableFrom,
      active: core.active,
      isFeatured: core.isFeatured,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: supportLocations.supportCanonicalId,
      set: {
        name: core.name,
        ciudad: core.ciudad,
        family: core.family,
        category: payload.category || core.family,
        lat: core.lat,
        lng: core.lng,
        address: core.address,
        mapaUrl: core.mapaUrl,
        availability: core.disponibilidad,
        availableFrom: core.availableFrom,
        active: core.active,
        isFeatured: core.isFeatured,
        updatedAt: new Date(),
      },
    });
}

async function syncSupportTechnical(executor: SupportExecutor, canonicalId: string, payload: SupportWritePayload) {
  const technical = payload.technical || {};
  await executor
    .insert(supportTechnical)
    .values({
      supportCanonicalId: canonicalId,
      summary: technical.summary || null,
      measures: technical.measures || null,
      monthlyImpacts: technical.monthly_impacts === undefined || technical.monthly_impacts === null || technical.monthly_impacts === '' ? null : String(technical.monthly_impacts),
      resolution: technical.resolution || null,
      turnOnSchedule: technical.turn_on_schedule || null,
      dailyFrequency: technical.daily_frequency || null,
      requirements: technical.requirements || null,
      spotDurationSeconds: technical.spot_duration_seconds ?? null,
      minimumDailyOutings: technical.minimum_daily_outings ?? null,
      maxAdvertisers: technical.max_advertisers ?? null,
      routeDurationHours: technical.route_duration_hours === undefined || technical.route_duration_hours === null ? null : String(technical.route_duration_hours),
      operationDays: technical.operation_days || null,
      videoMode: technical.video_mode || null,
      metadata: { ...(technical.metadata || {}), ...(technical.caras !== undefined ? { caras: Number(technical.caras) } : {}) },
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: supportTechnical.supportCanonicalId,
      set: {
        summary: technical.summary || null,
        measures: technical.measures || null,
        monthlyImpacts: technical.monthly_impacts === undefined || technical.monthly_impacts === null || technical.monthly_impacts === '' ? null : String(technical.monthly_impacts),
        resolution: technical.resolution || null,
        turnOnSchedule: technical.turn_on_schedule || null,
        dailyFrequency: technical.daily_frequency || null,
        requirements: technical.requirements || null,
        spotDurationSeconds: technical.spot_duration_seconds ?? null,
        minimumDailyOutings: technical.minimum_daily_outings ?? null,
        maxAdvertisers: technical.max_advertisers ?? null,
        routeDurationHours: technical.route_duration_hours === undefined || technical.route_duration_hours === null ? null : String(technical.route_duration_hours),
        operationDays: technical.operation_days || null,
        videoMode: technical.video_mode || null,
        metadata: { ...(technical.metadata || {}), ...(technical.caras !== undefined ? { caras: Number(technical.caras) } : {}) },
        updatedAt: new Date(),
      },
    });
}

async function syncSupportPricing(executor: SupportExecutor, canonicalId: string, payload: SupportWritePayload) {
  const pricing = payload.pricing || {};
  await executor
    .insert(supportPricing)
    .values({
      supportCanonicalId: canonicalId,
      exhibitionPrice: pricing.exhibition_price === undefined || pricing.exhibition_price === null ? '0' : String(pricing.exhibition_price),
      installationPrice: pricing.installation_price === undefined || pricing.installation_price === null ? '0' : String(pricing.installation_price),
      printingPrice: pricing.printing_price === undefined || pricing.printing_price === null ? '0' : String(pricing.printing_price),
      monthlyPrice: pricing.monthly_price === undefined || pricing.monthly_price === null ? '0' : String(pricing.monthly_price),
      exclusivePrice: pricing.exclusive_price === undefined || pricing.exclusive_price === null ? '0' : String(pricing.exclusive_price),
      currency: (pricing.currency as SupportCurrency) || 'ARS',
      taxIncluded: pricing.tax_included ?? false,
      pricePublic: pricing.price_public ?? false,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: supportPricing.supportCanonicalId,
      set: {
        exhibitionPrice: pricing.exhibition_price === undefined || pricing.exhibition_price === null ? '0' : String(pricing.exhibition_price),
        installationPrice: pricing.installation_price === undefined || pricing.installation_price === null ? '0' : String(pricing.installation_price),
        printingPrice: pricing.printing_price === undefined || pricing.printing_price === null ? '0' : String(pricing.printing_price),
        monthlyPrice: pricing.monthly_price === undefined || pricing.monthly_price === null ? '0' : String(pricing.monthly_price),
        exclusivePrice: pricing.exclusive_price === undefined || pricing.exclusive_price === null ? '0' : String(pricing.exclusive_price),
        currency: (pricing.currency as SupportCurrency) || 'ARS',
        taxIncluded: pricing.tax_included ?? false,
        pricePublic: pricing.price_public ?? false,
        updatedAt: new Date(),
      },
    });
}

async function syncSupportRoute(executor: SupportExecutor, canonicalId: string, payload: SupportWritePayload, core: ReturnType<typeof buildSupportCoreValues>) {
  const route = payload.route || {};
  await executor
    .insert(supportRoutes)
    .values({
      supportCanonicalId: canonicalId,
      routeName: route.route_name || core.name,
      routeMode: route.route_mode || core.family,
      routePath: (route.routePath as [number, number][]) || core.routePath || [],
      waypoints: (route.waypoints as { name: string; lat: number | null; lng: number | null }[]) || core.waypoints || [],
      defaultRoute: route.default_route ?? false,
      schedule: route.schedule || core.schedule || null,
      duration: route.duration || core.duration || null,
      hours: route.hours || null,
      weekdays: route.weekdays || null,
      maxAdvertisers: route.max_advertisers ?? null,
      spotDurationSeconds: route.spot_duration_seconds ?? null,
      minimumDailyOutings: route.minimum_daily_outings ?? null,
      metadata: route.metadata || null,
      active: true,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: supportRoutes.supportCanonicalId,
      set: {
        routeName: route.route_name || core.name,
        routeMode: route.route_mode || core.family,
        routePath: (route.routePath as [number, number][]) || core.routePath || [],
        waypoints: (route.waypoints as { name: string; lat: number | null; lng: number | null }[]) || core.waypoints || [],
        defaultRoute: route.default_route ?? false,
        schedule: route.schedule || core.schedule || null,
        duration: route.duration || core.duration || null,
        hours: route.hours || null,
        weekdays: route.weekdays || null,
        maxAdvertisers: route.max_advertisers ?? null,
        spotDurationSeconds: route.spot_duration_seconds ?? null,
        minimumDailyOutings: route.minimum_daily_outings ?? null,
        metadata: route.metadata || null,
        active: true,
        updatedAt: new Date(),
      },
    });
}

async function syncSupportFaces(executor: SupportExecutor, canonicalId: string, payload: SupportWritePayload, family: SupportFamily) {
  const existingRows = await executor.select().from(supportFaces).where(eq(supportFaces.supportCanonicalId, canonicalId));
  const preservedReservations = new Map(existingRows.map((row) => [row.faceKey, row.metadata || null]));
  const declaredFaceCount = Math.max(1, Math.min(12, Number(payload.technical?.caras) || 1));
  const traditionalFaces: SupportFaceInput[] = Array.from({ length: declaredFaceCount }, (_, index) => ({
    face_key: index === 0 ? 'front' : `face-${String.fromCharCode(65 + index)}`,
    label: declaredFaceCount === 1 ? 'Cara principal' : `Cara ${String.fromCharCode(65 + index)}`,
    side: index === 0 ? 'front' : `side-${String.fromCharCode(65 + index)}`,
    width_meters: null, height_meters: null, width_pixels: null, height_pixels: null,
    substrate: payload.characteristics || 'Frontlight', sort_order: index + 1,
  }));
  const documentedFaces = getDocumentedSupportFaces(canonicalId);
  const faces = payload.faces && payload.faces.length > 0
    ? payload.faces
    : family === 'led_mobile'
      ? [
          {
            face_key: 'left',
            label: 'Cara lateral izquierda',
            side: 'left',
            width_meters: 4,
            height_meters: 2,
            width_pixels: 1024,
            height_pixels: 512,
            substrate: 'LED P3',
            sort_order: 1,
          },
          {
            face_key: 'right',
            label: 'Cara lateral derecha',
            side: 'right',
            width_meters: 4,
            height_meters: 2,
            width_pixels: 1024,
            height_pixels: 512,
            substrate: 'LED P3',
            sort_order: 2,
          },
          {
            face_key: 'rear',
            label: 'Cara posterior',
            side: 'rear',
            width_meters: 2,
            height_meters: 2,
            width_pixels: 512,
            height_pixels: 512,
            substrate: 'LED P3',
            sort_order: 3,
          },
        ]
      : documentedFaces || traditionalFaces;

  await executor.delete(supportFaces).where(eq(supportFaces.supportCanonicalId, canonicalId));
  for (const face of faces) {
    await executor.insert(supportFaces).values({
      supportCanonicalId: canonicalId,
      faceKey: face.face_key,
      label: face.label,
      side: face.side || null,
      widthMeters: face.width_meters === undefined || face.width_meters === null ? null : String(face.width_meters),
      heightMeters: face.height_meters === undefined || face.height_meters === null ? null : String(face.height_meters),
      widthPixels: face.width_pixels ?? null,
      heightPixels: face.height_pixels ?? null,
      substrate: face.substrate || null,
      notes: face.notes || null,
      active: face.active ?? true,
      sortOrder: face.sort_order ?? 0,
      metadata: {
        ...((preservedReservations.get(face.face_key) || {}) as Record<string, unknown>),
        ...((face.metadata || {}) as Record<string, unknown>),
      },
      updatedAt: new Date(),
    });
  }
}

async function syncSupportMedia(executor: SupportExecutor, canonicalId: string, payload: SupportWritePayload, cleanupStorageKeys: string[]) {
  if (!payload.media) return;
  const existing = await executor.select().from(supportMedia).where(eq(supportMedia.supportCanonicalId, canonicalId));

  const incomingUrls = new Set(payload.media.map(m => m.url));

  // 1. Delete rows from database that are no longer present in incomingUrls
  for (const row of existing) {
    if (!incomingUrls.has(row.url)) {
      await executor.delete(supportMedia).where(eq(supportMedia.id, row.id));

      const storageKey = (row.metadata as any)?.storage_key;
      if (typeof storageKey === 'string' && storageKey.trim()) cleanupStorageKeys.push(storageKey);
    }
  }

  // 2. Insert or update the incoming media
  for (const [index, media] of payload.media.entries()) {
    validateMediaType(media.media_type);
    const existingRow = existing.find(row => row.url === media.url);

    if (existingRow) {
      // Merge metadata, prioritizing existing R2 metadata
      const mergedMetadata = {
        ...(media.metadata || {}),
        ...(existingRow.metadata || {}),
      };

      await executor
        .update(supportMedia)
        .set({
          mediaType: media.media_type,
          title: media.title || existingRow.title,
          alt: media.alt || existingRow.alt,
          mimeType: media.mime_type || existingRow.mimeType,
          sortOrder: media.sort_order ?? index,
          metadata: mergedMetadata,
          active: media.active ?? existingRow.active,
          updatedAt: new Date(),
        })
        .where(eq(supportMedia.id, existingRow.id));
    } else {
      await executor.insert(supportMedia).values({
        supportCanonicalId: canonicalId,
        mediaType: media.media_type,
        url: media.url,
        title: media.title || null,
        alt: media.alt || null,
        mimeType: media.mime_type || null,
        sortOrder: media.sort_order ?? index,
        metadata: media.metadata || null,
        active: media.active ?? true,
        updatedAt: new Date(),
      });
    }
  }
}

export async function upsertSupportRecord(canonicalId: string, payload: SupportWritePayload) {
  const cleanupStorageKeys: string[] = [];

  await db.transaction(async (tx) => {
    const existing = await tx.select({
      canonicalId: supports.canonicalId,
      tenantId: supports.tenantId,
      tenantOwnershipEvidence: supports.tenantOwnershipEvidence,
      tenantOwnershipAssignedBy: supports.tenantOwnershipAssignedBy,
      tenantOwnershipAssignedAt: supports.tenantOwnershipAssignedAt,
    }).from(supports).where(eq(supports.canonicalId, canonicalId)).for('update');
    const assignment = resolveSupportTenantAssignment(existing[0]?.tenantId, payload.tenant_id);
    if (!assignment.allowed) {
      throw new Error('El ownership asignado no puede cambiarse desde CRUD; requiere una corrección documental auditada.');
    }
    const requestedTenantId = assignment.tenantId;
    const requestedEvidence = typeof payload.tenant_ownership_evidence === 'string' ? payload.tenant_ownership_evidence.trim() : '';
    const existingEvidence = existing[0]?.tenantOwnershipEvidence ?? null;
    if (requestedTenantId && !existing[0]?.tenantId && !requestedEvidence) {
      throw new Error('evidencia de ownership requerida: indicá el PDF y la posición que acreditan la asignación.');
    }
    if (existing[0]?.tenantId && requestedEvidence && existingEvidence && requestedEvidence !== existingEvidence) {
      throw new Error('La evidencia de ownership asignada no puede modificarse desde CRUD; requiere una corrección auditada.');
    }
    if (existing[0]?.tenantId && !existingEvidence) {
      throw new Error('El soporte tiene ownership sin evidencia registrada; requiere conciliación auditada antes de editarse.');
    }
    if (existing.length === 0 && !requestedTenantId) {
      throw new Error('tenant_id requerido: seleccioná explícitamente la unidad de negocio del soporte.');
    }
    if (requestedTenantId) {
      const tenant = await tx.select({ id: tenants.id }).from(tenants).where(eq(tenants.id, requestedTenantId));
      if (tenant.length === 0) throw new Error('tenant_id inválido: el tenant indicado no existe.');
    }
    const effectiveEvidence = existing[0]?.tenantId ? existingEvidence : requestedTenantId ? requestedEvidence : existingEvidence;
    const effectiveActor = existing[0]?.tenantId
      ? existing[0].tenantOwnershipAssignedBy
      : requestedTenantId
        ? payload.tenant_ownership_assigned_by || 'shared-admin'
        : null;
    const effectiveAssignedAt = existing[0]?.tenantId
      ? existing[0].tenantOwnershipAssignedAt
      : requestedTenantId ? new Date() : null;
    const core = buildSupportCoreValues(canonicalId, {
      ...payload,
      tenant_id: requestedTenantId,
      tenant_ownership_evidence: effectiveEvidence,
      tenant_ownership_assigned_by: effectiveActor || undefined,
    });
    core.tenantOwnershipAssignedAt = effectiveAssignedAt;
    if (existing.length === 0) {
      await tx.insert(supports).values(core);
    } else {
      await tx.update(supports).set({ ...core, updatedAt: new Date() }).where(eq(supports.canonicalId, canonicalId));
    }

    await syncSupportLocation(tx, canonicalId, payload, core);
    if (payload.technical !== undefined) await syncSupportTechnical(tx, canonicalId, payload);
    if (payload.pricing !== undefined) await syncSupportPricing(tx, canonicalId, payload);
    if (payload.route !== undefined) await syncSupportRoute(tx, canonicalId, payload, core);
    const faceRows = await tx.select({ id: supportFaces.id }).from(supportFaces).where(eq(supportFaces.supportCanonicalId, canonicalId));
    if (payload.faces !== undefined || faceRows.length === 0 || (payload.technical?.caras !== undefined && Number(payload.technical.caras) !== faceRows.length)) {
      await syncSupportFaces(tx, canonicalId, payload, core.family);
    }
    if (payload.media !== undefined) {
      await syncSupportMedia(tx, canonicalId, payload, cleanupStorageKeys);
    }
  });

  // R2 deletion is an external side effect: run it only after the SQL transaction commits.
  if (cleanupStorageKeys.length > 0) {
    const isR2Configured = Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_BUCKET_NAME && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);
    if (isR2Configured) {
      const { getStorageAdapter } = await import('./r2StorageAdapter.ts');
      for (const storageKey of cleanupStorageKeys) {
        try {
          await getStorageAdapter().delete(storageKey);
        } catch (cleanupError) {
          console.error('R2 deletion of orphaned media failed:', cleanupError);
        }
      }
    }
  }

  const item = await getSupportDetail(canonicalId, { includeInactive: true, includeUnassigned: true });
  if (!item) throw new Error(`No se pudo reconstruir el soporte '${canonicalId}'.`);
  return item;
}

export async function patchSupportRecord(canonicalId: string, payload: SupportWritePayload) {
  const existing = await getSupportDetail(canonicalId, { includeInactive: true, includeUnassigned: true });
  if (!existing) {
    throw new Error(`Soporte con ID '${canonicalId}' no encontrado.`);
  }
  const coreSource = existing as any;
  return upsertSupportRecord(canonicalId, {
    name: payload.name ?? coreSource.name,
    ciudad: payload.ciudad ?? coreSource.ciudad,
    family: payload.family ?? coreSource.family,
    category: payload.category ?? coreSource.family,
    tipo_soporte: payload.tipo_soporte ?? coreSource.tipo_soporte,
    lat: hasOwn(payload, 'lat') ? payload.lat : coreSource.lat,
    lng: hasOwn(payload, 'lng') ? payload.lng : coreSource.lng,
    address: hasOwn(payload, 'address') ? payload.address : coreSource.address,
    description: hasOwn(payload, 'description') ? payload.description : coreSource.description,
    characteristics: hasOwn(payload, 'characteristics')
      ? payload.characteristics
      : coreSource.characteristics,
    mapa_url: hasOwn(payload, 'mapa_url') ? payload.mapa_url : coreSource.mapa_url,
    imageUrls: hasOwn(payload, 'imageUrls') ? payload.imageUrls : coreSource.imageUrls,
    disponibilidad: hasOwn(payload, 'disponibilidad')
      ? payload.disponibilidad
      : coreSource.disponibilidad,
    availableFrom: hasOwn(payload, 'availableFrom')
      ? payload.availableFrom
      : coreSource.availableFrom,
    isFeatured: hasOwn(payload, 'isFeatured')
      ? payload.isFeatured
      : coreSource.isFeatured,
    active: hasOwn(payload, 'active') ? payload.active : coreSource.active,
    tenant_id: hasOwn(payload, 'tenant_id') ? payload.tenant_id : coreSource.tenant_id,
    tenant_ownership_evidence: hasOwn(payload, 'tenant_ownership_evidence') ? payload.tenant_ownership_evidence : coreSource.tenant_ownership_evidence,
    tenant_ownership_assigned_by: payload.tenant_ownership_assigned_by,
    technical: payload.technical,
    pricing: payload.pricing,
    ...(payload.route !== undefined ? { route: payload.route } : {}),
    media: payload.media,
    faces: payload.faces,
  });
}

export async function deleteSupportRecord(canonicalId: string) {
  const existing = await getSupportDetail(canonicalId, { includeInactive: true, includeUnassigned: true });
  if (!existing) {
    throw new Error(`Soporte con ID '${canonicalId}' no encontrado.`);
  }
  await db.update(supports).set({ active: false, updatedAt: new Date() }).where(eq(supports.canonicalId, canonicalId));
  await db.update(supportLocations).set({ active: false, updatedAt: new Date() }).where(eq(supportLocations.supportCanonicalId, canonicalId));
  await db.update(supportTechnical).set({ updatedAt: new Date() }).where(eq(supportTechnical.supportCanonicalId, canonicalId));
  await db.update(supportPricing).set({ updatedAt: new Date() }).where(eq(supportPricing.supportCanonicalId, canonicalId));
  await db.update(supportRoutes).set({ active: false, updatedAt: new Date() }).where(eq(supportRoutes.supportCanonicalId, canonicalId));
  await db.update(supportFaces).set({ active: false, updatedAt: new Date() }).where(eq(supportFaces.supportCanonicalId, canonicalId));
  await db.update(supportMedia).set({ active: false, updatedAt: new Date() }).where(eq(supportMedia.supportCanonicalId, canonicalId));
  return { ...existing, active: false };
}

export async function getSupportPricingRecord(canonicalId: string) {
  const rows = await db.select().from(supportPricing).where(eq(supportPricing.supportCanonicalId, canonicalId));
  return mapPricingRow(rows[0]);
}

export async function updateSupportPricingRecord(canonicalId: string, pricing: Partial<SupportPricing> & { currency?: SupportCurrency | string }) {
  const support = await getSupportDetail(canonicalId, { includeInactive: true });
  if (!support) {
    throw new Error(`Soporte con ID '${canonicalId}' no encontrado.`);
  }
  validatePricingInput(pricing);
  const existing = await db.select().from(supportPricing).where(eq(supportPricing.supportCanonicalId, canonicalId));
  const row = existing[0];
  const values = {
    supportCanonicalId: canonicalId,
    exhibitionPrice: pricing.exhibition_price === undefined ? (row?.exhibitionPrice ?? '0') : String(pricing.exhibition_price),
    installationPrice: pricing.installation_price === undefined ? (row?.installationPrice ?? '0') : String(pricing.installation_price),
    printingPrice: pricing.printing_price === undefined ? (row?.printingPrice ?? '0') : String(pricing.printing_price),
    monthlyPrice: pricing.monthly_price === undefined ? (row?.monthlyPrice ?? '0') : String(pricing.monthly_price),
    exclusivePrice: pricing.exclusive_price === undefined ? (row?.exclusivePrice ?? '0') : String(pricing.exclusive_price),
    currency: (pricing.currency as SupportCurrency) || (row?.currency as SupportCurrency) || 'ARS',
    taxIncluded: pricing.tax_included ?? row?.taxIncluded ?? false,
    pricePublic: pricing.price_public ?? row?.pricePublic ?? false,
    updatedAt: new Date(),
  };
  await db
    .insert(supportPricing)
    .values(values)
    .onConflictDoUpdate({
      target: supportPricing.supportCanonicalId,
      set: values,
    });
  return getSupportPricingRecord(canonicalId);
}

export async function getSupportRouteRecord(canonicalId: string) {
  const rows = await db.select().from(supportRoutes).where(eq(supportRoutes.supportCanonicalId, canonicalId));
  return mapRouteRow(rows[0]);
}

export async function updateSupportRouteRecord(canonicalId: string, route: Partial<SupportRouteData>) {
  const support = await getSupportDetail(canonicalId, { includeInactive: true });
  if (!support) {
    throw new Error(`Soporte con ID '${canonicalId}' no encontrado.`);
  }
  const existing = await db.select().from(supportRoutes).where(eq(supportRoutes.supportCanonicalId, canonicalId));
  const row = existing[0];
  const values = {
    supportCanonicalId: canonicalId,
    routeName: route.route_name ?? row?.routeName ?? null,
    routeMode: route.route_mode ?? row?.routeMode ?? null,
    routePath: route.routePath ?? row?.routePath ?? [],
    waypoints: route.waypoints ?? row?.waypoints ?? [],
    defaultRoute: route.default_route ?? row?.defaultRoute ?? false,
    schedule: route.schedule ?? row?.schedule ?? null,
    duration: route.duration ?? row?.duration ?? null,
    hours: route.hours ?? row?.hours ?? null,
    weekdays: route.weekdays ?? row?.weekdays ?? null,
    maxAdvertisers: route.max_advertisers ?? row?.maxAdvertisers ?? null,
    spotDurationSeconds: route.spot_duration_seconds ?? row?.spotDurationSeconds ?? null,
    minimumDailyOutings: route.minimum_daily_outings ?? row?.minimumDailyOutings ?? null,
    metadata: route.metadata ?? row?.metadata ?? null,
    active: true,
    updatedAt: new Date(),
  };
  await db
    .insert(supportRoutes)
    .values(values)
    .onConflictDoUpdate({
      target: supportRoutes.supportCanonicalId,
      set: values,
    });
  return getSupportRouteRecord(canonicalId);
}

export async function listSupportMediaRecords(canonicalId: string) {
  const rows = await db.select().from(supportMedia).where(eq(supportMedia.supportCanonicalId, canonicalId));
  return mapMediaRows(rows, true);
}

export async function createSupportMediaRecord(canonicalId: string, media: SupportMediaInput) {
  const support = await getSupportDetail(canonicalId, { includeInactive: true });
  if (!support) {
    throw new Error(`Soporte con ID '${canonicalId}' no encontrado.`);
  }
  validateMediaType(media.media_type);
  const [created] = await db
    .insert(supportMedia)
    .values({
      supportCanonicalId: canonicalId,
      mediaType: media.media_type,
      url: media.url,
      title: media.title || null,
      alt: media.alt || null,
      mimeType: media.mime_type || null,
      sortOrder: media.sort_order ?? 0,
      metadata: media.metadata || null,
      active: media.active ?? true,
      updatedAt: new Date(),
    })
    .returning();
  return created;
}

export async function updateSupportMediaRecord(canonicalId: string, mediaId: number, media: Partial<SupportMediaInput>) {
  const support = await getSupportDetail(canonicalId, { includeInactive: true });
  if (!support) {
    throw new Error(`Soporte con ID '${canonicalId}' no encontrado.`);
  }
  if (media.media_type) validateMediaType(media.media_type);
  const result = await db
    .update(supportMedia)
    .set({
      mediaType: media.media_type,
      url: media.url,
      title: media.title,
      alt: media.alt,
      mimeType: media.mime_type,
      sortOrder: media.sort_order,
      metadata: media.metadata,
      active: media.active,
      updatedAt: new Date(),
    })
    .where(and(eq(supportMedia.supportCanonicalId, canonicalId), eq(supportMedia.id, mediaId)))
    .returning();
  if (result.length === 0) {
    throw new Error(`Media '${mediaId}' no encontrada para el soporte '${canonicalId}'.`);
  }
  return result[0];
}

export async function deleteSupportMediaRecord(canonicalId: string, mediaId: number) {
  const support = await getSupportDetail(canonicalId, { includeInactive: true });
  if (!support) {
    throw new Error(`Soporte con ID '${canonicalId}' no encontrado.`);
  }
  const result = await db
    .update(supportMedia)
    .set({ active: false, updatedAt: new Date() })
    .where(and(eq(supportMedia.supportCanonicalId, canonicalId), eq(supportMedia.id, mediaId)))
    .returning();
  if (result.length === 0) {
    throw new Error(`Media '${mediaId}' no encontrada para el soporte '${canonicalId}'.`);
  }
  return result[0];
}

export function toPublicSupportList(items: InventoryItem[]) {
  return items.map((item) => ({
    ...item,
    imageUrls: item.imageUrls || [],
  }));
}
