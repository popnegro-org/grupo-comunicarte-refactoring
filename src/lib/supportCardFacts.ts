import { isMobileRoute } from '../types';
import type { InventoryItem, MobileRoute } from '../types';

export interface SupportCardFact {
  label: string;
  value: string;
  priority: number;
}

export function formatImpacts(value?: number | string | null): string | null {
  if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return null;
  const numeric = Number(String(value).trim().replace(/\./g, '').replace(',', '.'));
  if (!Number.isFinite(numeric)) return String(value);
  if (numeric === 0) return '0';
  if (numeric >= 1_000_000) return `+${(numeric / 1_000_000).toFixed(1).replace('.', ',')} M`;
  if (numeric >= 1_000) return `+${Math.round(numeric / 1_000)} K`;
  return `+${Math.round(numeric).toLocaleString('es-AR')}`;
}

/**
 * Show only source-backed facts. Missing editorial data is omitted, never invented.
 */
export function getCardFacts(item: InventoryItem): SupportCardFact[] {
  const technical = item.technical;
  const impactsValue = formatImpacts(technical?.monthly_impacts);
  const impacts: SupportCardFact | null = impactsValue ? {
    label: 'Impactos / mes',
    value: impactsValue,
    priority: 4,
  } : null;

  if (item.family === 'led_mobile' || item.tipo_soporte === 'led_movil') {
    const route = isMobileRoute(item) ? item as MobileRoute : null;
    const spotSeconds = technical?.spot_duration_seconds;
    return [
      ...(route?.duration?.trim() ? [{ label: 'Duración', value: route.duration.trim(), priority: 1 }] : []),
      {
        label: 'Spot',
        value: spotSeconds !== null && spotSeconds !== undefined && Number(spotSeconds) > 0 ? `${spotSeconds}s` : '',
        priority: 3,
      },
      ...(impacts ? [impacts] : []),
    ].filter((fact) => fact.value);
  }

  if (item.family === 'led' || item.tipo_soporte === 'led' || (item.tipo_soporte as string) === 'pantallas_led') {
    return [
      ...(technical?.measures?.trim() ? [{ label: 'Medidas', value: technical.measures.trim(), priority: 1 }] : []),
      ...(technical?.resolution?.trim() ? [{ label: 'Resolución', value: technical.resolution.trim(), priority: 2 }] : []),
      ...(impacts ? [impacts] : []),
    ];
  }

  const faces = technical?.caras;
  return [
    ...(technical?.measures?.trim() ? [{ label: 'Medidas', value: technical.measures.trim(), priority: 1 }] : []),
    {
      label: 'Caras',
      value: faces !== null && faces !== undefined && Number(faces) > 0 ? String(faces) : '',
      priority: 3,
    },
    ...(impacts ? [impacts] : []),
  ].filter((fact) => fact.value);
}
