export interface SupportPricingValues {
  exhibition_price?: number | string | null;
  installation_price?: number | string | null;
  printing_price?: number | string | null;
  monthly_price?: number | string | null;
  exclusive_price?: number | string | null;
}

export type LedMobileMode = 'shared' | 'exclusive';

/** Keep LED-mobile detection identical in the builder, workflow and server validation. */
export function isLedMobileSupport(support: { tipo_soporte?: unknown; name?: unknown }): boolean {
  return /led.?m[oó]vil/i.test(`${String(support.tipo_soporte ?? '')} ${String(support.name ?? '')}`);
}

export interface CommercialPricingEntry {
  exhibitionAmount: string;
  installationAmount: string;
  printingAmount: string;
  agencyDiscountEnabled: boolean;
  agencyDiscountPercent: string;
  ledMobileMode: LedMobileMode | null;
}

function toAmount(value: unknown): number {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) && amount >= 0 ? amount : 0;
}

/** Internal/base support total: exhibition + installation + printing. */
export function calculateSupportTotal(pricing?: SupportPricingValues | null): number {
  if (!pricing) return 0;
  return toAmount(pricing.exhibition_price) + toAmount(pricing.installation_price) + toAmount(pricing.printing_price);
}

function parseNonNegativeAmount(value: unknown, field: string): number {
  if (value === '' || value == null) return 0;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error(`${field} debe ser un importe válido mayor o igual a cero.`);
  }
  return amount;
}

export function createCommercialPricingEntry(pricing?: SupportPricingValues | null): CommercialPricingEntry {
  return {
    exhibitionAmount: String(toAmount(pricing?.exhibition_price)),
    installationAmount: String(toAmount(pricing?.installation_price)),
    printingAmount: String(toAmount(pricing?.printing_price)),
    agencyDiscountEnabled: false,
    agencyDiscountPercent: '',
    ledMobileMode: null,
  };
}

/** Agency discount is applied exclusively to exhibition value, never to installation or printing. */
export function calculateCommercialSupportTotal(entry: CommercialPricingEntry): number {
  const exhibition = parseNonNegativeAmount(entry.exhibitionAmount, 'El valor de exhibición');
  const installation = parseNonNegativeAmount(entry.installationAmount, 'La instalación');
  const printing = parseNonNegativeAmount(entry.printingAmount, 'La impresión');
  const rawPercent = entry.agencyDiscountPercent.trim();
  const percent = rawPercent === '' ? 0 : Number(rawPercent);
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new Error('El descuento de agencia debe estar entre 0 y 100 %.');
  }
  if (entry.agencyDiscountEnabled && rawPercent === '') {
    throw new Error('Ingresá el porcentaje del descuento de agencia.');
  }
  const discount = entry.agencyDiscountEnabled ? exhibition * percent / 100 : 0;
  return Math.round((exhibition - discount + installation + printing + Number.EPSILON) * 100) / 100;
}

/** Validate and normalize the internal, versioned commercial breakdown before persistence. */
export function normalizeCommercialPricingBySupport(
  value: unknown,
  supportIds: string[],
): Record<string, CommercialPricingEntry> {
  if (value == null) return {};
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('El desglose comercial debe tener un formato válido.');
  }
  const allowed = new Set(supportIds);
  const normalized: Record<string, CommercialPricingEntry> = {};
  for (const [supportId, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!allowed.has(supportId)) {
      throw new Error(`El desglose comercial referencia un soporte no seleccionado: '${supportId}'.`);
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error(`El desglose comercial de '${supportId}' no es válido.`);
    }
    const item = raw as Record<string, unknown>;
    const exhibition = parseNonNegativeAmount(item.exhibitionAmount, 'El valor de exhibición');
    const installation = parseNonNegativeAmount(item.installationAmount, 'La instalación');
    const printing = parseNonNegativeAmount(item.printingAmount, 'La impresión');
    const percentText = item.agencyDiscountPercent == null ? '' : String(item.agencyDiscountPercent).trim();
    const percent = percentText === '' ? 0 : Number(percentText);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      throw new Error('El descuento de agencia debe estar entre 0 y 100 %.');
    }
    const discountEnabled = item.agencyDiscountEnabled === true;
    if (discountEnabled && percentText === '') {
      throw new Error('Ingresá el porcentaje del descuento de agencia.');
    }
    const mode = item.ledMobileMode == null || item.ledMobileMode === ''
      ? null
      : item.ledMobileMode;
    if (mode !== null && mode !== 'shared' && mode !== 'exclusive') {
      throw new Error('La modalidad de LED móvil debe ser Uso compartido o Uso exclusivo.');
    }
    const entry: CommercialPricingEntry = {
      exhibitionAmount: String(exhibition),
      installationAmount: String(installation),
      printingAmount: String(printing),
      agencyDiscountEnabled: discountEnabled,
      agencyDiscountPercent: percentText,
      ledMobileMode: mode as LedMobileMode | null,
    };
    calculateCommercialSupportTotal(entry);
    normalized[supportId] = entry;
  }
  return normalized;
}

export function formatSupportCurrency(value: number, currency = 'ARS'): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency }).format(toAmount(value));
}
