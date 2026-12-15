import { useState } from 'react';
import { ArrowRight, Check, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { InventoryItem, getDisponibilidad } from '../../types';
import { toInventoryPresentationItem } from '../../lib/inventoryPresentationAdapter';
import { useSelection } from '../../context/SelectionContext';
import { cn } from '../../lib/utils';
import {
  FactStrip,
  LocationLine,
  StatusBadge,
  SupportMedia,
  TypeBadge,
  getCardMaterial,
  mediaSlides,
  reservationPeriod,
} from './SupportCardPrimitives';

interface SupportCardProps {
  item: InventoryItem;
  variant?: 'showcase' | 'catalog' | 'selectable' | 'dashboard' | 'map';
  selectable?: boolean;
  onRemove?: (item: InventoryItem) => void;
  imagePriority?: boolean;
}

const cardBase = '@container flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md';
const cardContentPadding = 'p-4';
const cardFocusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2';

export function SupportCard({ item, variant = 'catalog', selectable = false, onRemove, imagePriority = false }: SupportCardProps) {
  const navigate = useNavigate();
  const { isSelected, toggleSelect } = useSelection();
  const status = getDisponibilidad(item);
  const selected = isSelected(item.canonical_id);
  const slides = mediaSlides(item);
  const [slide, setSlide] = useState(0);
  const index = slides.length ? Math.min(slide, slides.length - 1) : 0;
  const period = reservationPeriod(item);
  const locationUrl = `/inventario?plaza=${item.ciudad}&tipo=${item.tipo_soporte}&vista=mapa&soporte=${encodeURIComponent(item.canonical_id)}`;
  const detailUrl = locationUrl;
  const contactUrl = `/contacto?soporte=${encodeURIComponent(item.canonical_id)}`;
  const alt = `Soporte publicitario ${item.name}`;

  if (status === 'inactivo' && variant !== 'dashboard') return null;


  const openDetail = () => navigate(detailUrl);

  const media = (
    <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
      <button type="button" onClick={openDetail} aria-label={`Ver detalle de ${item.name}`} className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-brand-interaction" />
      <SupportMedia
        slides={slides}
        index={index}
        onPrevious={() => setSlide((index - 1 + slides.length) % slides.length)}
        onNext={() => setSlide((index + 1) % slides.length)}
        onSelect={setSlide}
        alt={alt}
        priority={imagePriority}
      />
      <div className="pointer-events-none absolute left-3 top-3 z-20"><StatusBadge item={item} /></div>
      {item.isFeatured && (
        <span className={`pointer-events-none absolute right-3 z-20 ${variant === 'selectable' ? 'top-12' : 'top-3'} rounded-full bg-amber-300 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-slate-950 shadow-sm`}>
          Destacado
        </span>
      )}
    </div>
  );

  const titleBlock = (
    <div className="min-w-0">
      <h3 className="line-clamp-2 min-h-11 break-words text-base font-semibold leading-snug text-slate-950">
        <button type="button" onClick={openDetail} className="text-left hover:text-brand-green focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction">{item.name}</button>
      </h3>
      <div className="mt-1.5"><LocationLine item={item} /></div>
    </div>
  );

  if (variant === 'showcase') {
    return (
      <article className={cn(cardBase, 'h-full rounded-3xl')}>
        {media}
        <div className={`flex min-w-0 flex-1 flex-col ${cardContentPadding}`}>
          {titleBlock}
          <div className="mt-3"><FactStrip item={item} /></div>
          {period && status === 'reservado' && <p className="mt-2 text-[11px] font-medium leading-snug text-slate-700">{period}</p>}
          <button type="button" onClick={openDetail} className={`mt-auto flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-bold text-white transition-colors hover:bg-slate-800 ${cardFocusRing}`}>
            Ver soporte <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </article>
    );
  }

  if (variant === 'map') {
    const canSelectMap = status === 'disponible';
    return (
      <article className={cn(cardBase, 'h-full rounded-2xl border-slate-200')}>
        {media}
        <div className={`flex min-w-0 flex-1 flex-col ${cardContentPadding}`}>
          {titleBlock}
          <div className="mt-4"><FactStrip item={item} /></div>
          {period && status === 'reservado' && <p className="mt-3 text-xs font-medium text-slate-800">{period}</p>}
          <div className="mt-auto flex flex-col gap-2 pt-4">
            {canSelectMap ? (
              <button type="button" onClick={() => toggleSelect(item)} aria-pressed={selected} className={`group flex min-h-11 w-full min-w-0 flex-1 items-center justify-center gap-2 whitespace-normal break-words rounded-xl px-3 py-2 text-center text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2 ${selected ? 'border border-emerald-600 bg-emerald-50 text-emerald-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                {selected ? <><Check className="h-4 w-4" /><span className="group-hover:hidden">✓ En el Media Kit</span><span className="hidden group-hover:inline">Quitar</span></> : <><Plus className="h-4 w-4" />Añadir al Media Kit</>}
              </button>
            ) : status === 'reservado' ? (
              <button type="button" onClick={() => navigate(contactUrl)} className={`flex min-h-11 w-full min-w-0 flex-1 items-center justify-center whitespace-normal break-words rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-bold text-amber-900 ${cardFocusRing}`}>
                Consultar disponibilidad
              </button>
            ) : null}
            <button type="button" onClick={openDetail} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold ${canSelectMap || status === 'reservado' ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50' : 'bg-slate-950 text-white'} ${cardFocusRing}`}>
              Ver soporte <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'dashboard') {
    const presentation = toInventoryPresentationItem(item);
    const operationalStateTone =
      presentation.estadoOperativo === 'Operativo'
        ? 'bg-emerald-50 text-emerald-800'
        : presentation.estadoOperativo === 'Mantenimiento'
          ? 'bg-amber-50 text-amber-800'
          : presentation.estadoOperativo === 'Inactivo'
            ? 'bg-slate-100 text-slate-800'
            : 'bg-violet-50 text-violet-700';

    return (
      <article className={cn(cardBase, 'h-full rounded-2xl')}>
        {media}
        <div className={`flex min-w-0 flex-1 flex-col ${cardContentPadding}`}>
          {titleBlock}
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="text-xs font-semibold text-slate-800">Estado operativo</span>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${operationalStateTone}`}>
              {presentation.estadoOperativo}
            </span>
          </div>
          <div className="mt-5"><FactStrip item={item} /></div>
          <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
            <button type="button" onClick={() => navigate(`/dashboard/soportes/${encodeURIComponent(item.canonical_id)}/edit`)} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 ${cardFocusRing}`}>
              <Pencil className="h-3.5 w-3.5" /> Editar
            </button>
            <button type="button" onClick={() => navigate(`/dashboard/soportes/${encodeURIComponent(item.canonical_id)}/preview`)} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 ${cardFocusRing}`}>
              <Eye className="h-3.5 w-3.5" /> Preview
            </button>
          </div>
        </div>
      </article>
    );
  }

  const canSelect = selectable && status === 'disponible';
  const mediaKitCard = variant === 'selectable' && Boolean(onRemove);

  return (
    <article className={cn(cardBase, mediaKitCard ? 'h-auto' : 'h-full', 'border-slate-200')}>
      {media}
      <div className={`flex min-w-0 flex-1 flex-col ${cardContentPadding}`}>
        {titleBlock}
        <div className="mt-4 rounded-xl bg-slate-50 px-3 py-1">
          <FactStrip item={item} />
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-700"><span className="text-slate-500">Tipo / material</span><TypeBadge item={item} />{getCardMaterial(item) && <span className="text-slate-700">· {getCardMaterial(item)}</span>}</div>
        </div>
        {period && status === 'reservado' && <p className="mt-3 text-xs font-medium text-slate-800">{period}</p>}
        {mediaKitCard ? (
          <div className="mt-4 flex min-h-11 items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <button type="button" onClick={openDetail} className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-slate-700 hover:text-slate-950 ${cardFocusRing}`}>Ver soporte <ArrowRight className="h-4 w-4" /></button>
            <button type="button" onClick={() => onRemove?.(item)} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-950 ${cardFocusRing}`} aria-label={`Quitar ${item.name} del Media Kit`}><Trash2 className="h-4 w-4" />Quitar</button>
          </div>
        ) : (
          <div className="mt-auto pt-5">
            {canSelect ? (
              <button type="button" onClick={() => toggleSelect(item)} aria-pressed={selected} className={`group flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2 ${selected ? 'border-emerald-600 bg-emerald-50 text-emerald-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700' : 'border-transparent bg-slate-900 text-white hover:bg-slate-800'}`}>
                {selected ? <><Check className="h-4 w-4" aria-hidden="true" /><span className="group-hover:hidden">✓ En el Media Kit</span><span className="hidden group-hover:inline">Quitar</span></> : <><Plus className="h-4 w-4" aria-hidden="true" />Añadir al Media Kit</>}
              </button>
            ) : status === 'reservado' ? (
              <button type="button" onClick={() => navigate(contactUrl)} className={`flex min-h-11 w-full items-center justify-center rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900 ${cardFocusRing}`}>Consultar disponibilidad</button>
            ) : (
              <button type="button" onClick={openDetail} className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white hover:bg-slate-800 ${cardFocusRing}`}>Ver soporte <ArrowRight className="h-4 w-4" /></button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
