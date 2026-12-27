import { useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Monitor, Play } from 'lucide-react';
import { InventoryItem, getDisponibilidad } from '../../types';
import { toInventoryPresentationItem } from '../../lib/inventoryPresentationAdapter';
import { getCardFacts } from '../../lib/supportCardFacts.ts';
export { getCardFacts, formatImpacts } from '../../lib/supportCardFacts.ts';
export type { SupportCardFact } from '../../lib/supportCardFacts.ts';

export function reservationPeriod(item: InventoryItem) {
  const from = item.reservedFrom || item.technical?.metadata?.reserved_from;
  const until = item.reservedUntil || item.technical?.metadata?.reserved_until;
  if (from && until) return `Disponible desde ${formatDate(String(until))}`;
  if (item.availableFrom) return `Disponible ${item.availableFrom}`;
  return '';
}

function formatDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
}

function thumbnailUrl(url: string, kind: string) {
  if (kind === 'video' || !url.startsWith('/api/media/')) return url;
  return `${url}${url.includes('?') ? '&' : '?'}variant=thumbnail`;
}

export interface SupportMediaSlide { url: string; kind: string; faceKey?: string }

export function mediaSlides(item: InventoryItem): SupportMediaSlide[] {
  const media = (item.media || []).filter((entry) => entry.active !== false && entry.url).slice(0, 3);
  if (media.length) return media.map((entry) => {
    const mimeType = entry.mime_type?.trim().toLowerCase();
    const kind = entry.media_type === 'video' || mimeType?.startsWith('video/') ? 'video' : 'image';
    return { url: thumbnailUrl(entry.url, kind), kind, ...(typeof entry.metadata?.face_key === 'string' ? { faceKey: entry.metadata.face_key } : {}) };
  });
  const coverVideo = item.technical?.metadata?.cover_media_type === 'video';
  return (item.imageUrls || []).filter(Boolean).slice(0, 3).map((url, index) => ({
    url: thumbnailUrl(url, 'image'),
    kind: index === 0 && coverVideo ? 'video' : 'image',
  }));
}

export function StatusBadge({ item, dark = false }: { item: InventoryItem; dark?: boolean }) {
  const status = getDisponibilidad(item);
  const label = status === 'reservado' ? 'Reservado' : status === 'inactivo' ? 'Inactivo' : 'Disponible';
  const tone = status === 'reservado' ? 'bg-amber-50 text-amber-800' : status === 'inactivo' ? 'bg-slate-100 text-slate-800' : 'bg-emerald-50 text-emerald-800';
  const dot = status === 'reservado' ? 'bg-amber-400' : status === 'inactivo' ? 'bg-slate-500' : 'bg-emerald-500';
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${dark ? 'bg-slate-700/90 text-white' : tone}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${dark ? 'bg-white' : dot}`} />{label}
  </span>;
}

export function TypeBadge({ item }: { item: InventoryItem }) {
  const label = toInventoryPresentationItem(item).tipo;
  return <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800"><Monitor className="h-3.5 w-3.5" />{label}</span>;
}

function splitMeasureAndMaterial(value: string) {
  const faceMatch = value.match(/^(.*?),\s*\d+\s*caras?\s*(?:,\s*(.+))?$/i);
  if (faceMatch) return { measure: faceMatch[1].trim(), material: faceMatch[2]?.trim() || null };
  const materialMatch = value.match(/^(.*?),\s*((?:tela mesh|lona front|frontlight|backlight|vinilo|malla|lona)(?:\s+\w+)*)$/i);
  if (materialMatch) return { measure: materialMatch[1].trim(), material: materialMatch[2].trim() };
  return { measure: value, material: null };
}

export function getCardMaterial(item: InventoryItem) {
  const value = item.technical?.measures?.trim();
  return value ? splitMeasureAndMaterial(value).material : null;
}

export function SupportMedia({ slides, index, onPrevious, onNext, onSelect, alt, priority = false }: {
  slides: { url: string; kind: string }[]; index: number; onPrevious: () => void; onNext: () => void; onSelect: (index: number) => void; alt: string; priority?: boolean;
}) {
  const active = slides[index];
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imageFailed = Boolean(active && active.kind !== 'video' && failedUrl === active.url);
  return <div className="relative h-full w-full bg-slate-100">
    {active?.kind === 'video' ? <div className="relative h-full w-full"><video src={active.url} muted playsInline preload="metadata" className="h-full w-full object-cover" /><span className="absolute inset-0 flex items-center justify-center"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white"><Play className="h-4 w-4 fill-current" /></span></span></div>
      : active && !imageFailed ? <img src={active.url} alt={alt} width={640} height={360} decoding="async" onError={() => setFailedUrl(active.url)} className="h-full w-full object-cover" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} />
      : <div role="img" aria-label={active ? 'Imagen del soporte no disponible' : 'Sin imagen del soporte'} className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500"><MapPin className="h-8 w-8 text-slate-400" /><span className="text-xs font-medium">Imagen no disponible</span></div>}
    {slides.length > 1 && <>
      <button type="button" aria-label="Imagen anterior" onClick={onPrevious} className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white shadow-sm hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><ArrowLeft className="h-4 w-4" /></button>
      <button type="button" aria-label="Imagen siguiente" onClick={onNext} className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white shadow-sm hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><ArrowRight className="h-4 w-4" /></button>
      <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 gap-1" role="group" aria-label="Recursos multimedia">
        {slides.map((_, i) => (
          <button key={i} type="button" aria-label={`Ver recurso ${i + 1}`} onClick={() => onSelect(i)} className="flex h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <span aria-hidden="true" className={`h-1.5 rounded-full ${i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/70'}`} />
          </button>
        ))}
      </div>
    </>}
  </div>;
}

export function FactStrip({ item }: { item: InventoryItem }) {
  const facts = getCardFacts(item).map((fact) => fact.label === 'Medidas'
    ? { ...fact, value: splitMeasureAndMaterial(fact.value).measure }
    : fact);
  if (!facts.length) return null;
  return <div className="grid min-w-0 grid-cols-3 divide-x divide-slate-100 border-y border-slate-100 py-3">
    {facts.map((fact, index) => <div key={fact.label} className={`min-w-0 px-3 ${index === 0 ? 'pl-0' : ''} ${index === facts.length - 1 ? 'pr-0' : ''}`}>
      <div className="break-words text-sm font-bold leading-tight text-slate-900">{fact.value}</div>
      <div className="mt-0.5 break-words text-xs font-medium leading-tight text-slate-600">{fact.label}</div>
    </div>)}
  </div>;
}

export function LocationLine({ item }: { item: InventoryItem }) {
  const address = 'address' in item ? item.address : undefined;
  const city = item.ciudad === 'mendoza' ? 'Mendoza' : 'Buenos Aires';
  const location = address
    ? (address.toLowerCase().includes(city.toLowerCase()) ? address : address + ' · ' + city)
    : city;
  return <p className="flex min-w-0 items-start gap-1.5 text-xs leading-snug text-slate-700"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{location}</span></p>;
}
