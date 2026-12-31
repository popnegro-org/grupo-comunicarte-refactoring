import { useState } from 'react';
import { ArrowRight, Check, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { InventoryItem, getDisponibilidad } from '../../types';
import { toInventoryPresentationItem } from '../../lib/inventoryPresentationAdapter';
import { useSelection } from '../../context/SelectionContext';
import {
  FactStrip,
  LocationLine,
  StatusBadge,
  SupportMedia,
  TypeBadge,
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

const cardBase = 'h-fit self-start overflow-visible rounded-2xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md';

function FaceSelection({ item, slides, onToggle, isSelected, onPreview }: { item: InventoryItem; slides: ReturnType<typeof mediaSlides>; onToggle: (item: InventoryItem, faceKey: string) => void; isSelected: (supportId: string, faceKey: string) => boolean; onPreview: (faceKey: string) => void }) {
  const faces = item.faces || [];
  if (faces.length < 2) return null;
  const availableCount = faces.filter(face => face.availability === 'disponible').length;
  const selectedCount = faces.filter(face => face.availability === 'disponible' && isSelected(item.canonical_id, face.face_key)).length;

  return (
    <fieldset className="mt-3 min-w-0 border-0 p-0">
      <legend className="mb-1.5 flex w-full items-center gap-2 text-[11px] font-bold text-slate-700">
        <span>Caras</span>
        {selectedCount > 0 && (
          <span className="font-semibold text-[#007d54]">{selectedCount} de {availableCount} seleccionadas</span>
        )}
      </legend>
      <div className="grid min-w-0 grid-cols-2 gap-1.5">
        {faces.map(face => {
          const checked = isSelected(item.canonical_id, face.face_key);
          const available = face.availability === 'disponible';
          const faceMedia = slides.find((entry) => entry.faceKey === face.face_key && entry.kind === 'image');
          return (
            <label
              key={face.face_key}
              className={`flex min-h-14 min-w-0 items-center gap-2 rounded-xl border px-2 py-2 text-xs font-semibold leading-tight transition-colors focus-within:ring-2 focus-within:ring-[#009966] focus-within:ring-offset-1 ${!available ? 'border-amber-200 bg-amber-50 text-amber-900' : checked ? 'border-[#009966] bg-emerald-50 text-slate-900 ring-1 ring-[#009966]/20' : 'border-slate-200 bg-white text-slate-800'}`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={!available}
                onChange={() => { onToggle(item, face.face_key); onPreview(face.face_key); }}
                className="h-4 w-4 shrink-0 accent-[#009966] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] focus-visible:ring-offset-2"
              />
              <span className="min-w-0 flex-1 break-words">{face.label}</span>
              {faceMedia && (
                <img
                  src={faceMedia.url}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="h-9 w-14 shrink-0 rounded-md border border-slate-200 object-cover"
                />
              )}
              {!available && <span className="shrink-0 text-[10px] font-semibold">Reservada</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function FaceAvailability({ item }: { item: InventoryItem }) {
  const faces = item.faces || [];
  if (faces.length === 0) return null;
  if (faces.length === 1 && faces[0].availability !== 'reservado') return null;
  if (faces.length === 1) {
    return (
      <div className="mt-3">
        <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
          {faces[0].label}: Reservada{faces[0].reserved_from ? ` · ${faces[0].reserved_from.slice(8, 10)}/${faces[0].reserved_from.slice(5, 7)}` : ''}
        </span>
      </div>
    );
  }
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5" aria-label="Disponibilidad por cara">
      <div className="flex flex-wrap gap-1.5">
        {faces.map((face) => (
          <span key={face.face_key} className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${face.availability === 'reservado' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>
            {face.label}: {face.availability === 'reservado' ? `Reservada${face.reserved_from ? ` · ${face.reserved_from.slice(8, 10)}/${face.reserved_from.slice(5, 7)}${face.reserved_until ? '–' + face.reserved_until.slice(8, 10) + '/' + face.reserved_until.slice(5, 7) : ''}` : ''}` : 'Disponible'}
          </span>
        ))}
      </div>
    </div>
  );
}

export function SupportCard({ item, variant = 'catalog', selectable = false, onRemove, imagePriority = false }: SupportCardProps) {
  const navigate = useNavigate();
  const { isSelected, toggleSelect, isFaceSelected, toggleFaceSelect } = useSelection();
  const status = getDisponibilidad(item);
  const selected = isSelected(item.canonical_id);
  const availableFaces = (item.faces || []).filter((face) => face.availability === 'disponible');
  const selectedFaceCount = availableFaces.filter((face) => isFaceSelected(item.canonical_id, face.face_key)).length;
  const allAvailableFacesSelected = availableFaces.length > 0 && selectedFaceCount === availableFaces.length;
  const selectionActionLabel = availableFaces.length > 1
    ? allAvailableFacesSelected ? 'Quitar todas las caras' : 'Añadir caras disponibles'
    : availableFaces.length === 1
      ? selectedFaceCount === 1 ? 'Quitar cara del Media Kit' : 'Añadir cara disponible'
      : selected ? 'Quitar del Media Kit' : 'Añadir al Media Kit';
  const slides = mediaSlides(item);
  const [slide, setSlide] = useState(0);
  const index = slides.length ? Math.min(slide, slides.length - 1) : 0;
  const previewFace = (faceKey: string) => {
    const matchingSlide = slides.findIndex((entry) => entry.faceKey === faceKey);
    if (matchingSlide >= 0) setSlide(matchingSlide);
  };
  const period = reservationPeriod(item);
  const locationUrl = `/inventario?plaza=${item.ciudad}&tipo=${item.tipo_soporte}&vista=mapa&soporte=${encodeURIComponent(item.canonical_id)}`;
  const detailUrl = locationUrl;
  const contactUrl = `/contacto?soporte=${encodeURIComponent(item.canonical_id)}`;
  const alt = `Soporte publicitario ${item.name}`;

  if (status === 'inactivo' && variant !== 'dashboard') return null;


  const openDetail = () => navigate(detailUrl);

  const media = (
    <div className="relative aspect-[16/9] overflow-hidden rounded-t-2xl bg-slate-100">
      <SupportMedia
        slides={slides}
        index={index}
        onPrevious={() => setSlide((index - 1 + slides.length) % slides.length)}
        onNext={() => setSlide((index + 1) % slides.length)}
        onSelect={setSlide}
        alt={alt}
        priority={imagePriority}
      />
      <div className="absolute left-3 top-3"><StatusBadge item={item} /></div>
      {item.isFeatured && (
        <span className="absolute right-3 top-3 rounded-full bg-amber-300 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-slate-950 shadow-sm">
          Destacado
        </span>
      )}
    </div>
  );

  const titleBlock = (
    <div className="min-w-0">
      <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-950 sm:text-[17px]"><button type="button" onClick={openDetail} className="text-left hover:text-brand-green focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction">{item.name}</button></h3>
      <div className="mt-1.5"><TypeBadge item={item} /></div>
      <div className="mt-2"><LocationLine item={item} /></div>
    </div>
  );

  if (variant === 'showcase') {
    return (
      <article className={`${cardBase} rounded-3xl`}>
        {media}
        <div className="p-5 sm:p-6">
          {titleBlock}
          <div className="mt-5"><FactStrip item={item} /></div>
          <FaceAvailability item={item} />
          {period && status === 'reservado' && <p className="mt-3 text-xs font-medium text-slate-800">{period}</p>}
          <button type="button" onClick={openDetail} className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-bold text-white hover:bg-slate-800">
            Ver soporte <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </article>
    );
  }

  if (variant === 'map') {
    const canSelectMap = status === 'disponible';
    return (
      <article className={`${cardBase} rounded-2xl border-slate-200`}>
        {media}
        <div className="p-4 sm:p-5">
          {titleBlock}
          <div className="mt-5"><FactStrip item={item} /></div>
          {!canSelectMap && <FaceAvailability item={item} />}
          {canSelectMap && <FaceSelection item={item} slides={slides} onToggle={toggleFaceSelect} isSelected={isFaceSelected} onPreview={previewFace} />}
          {period && status === 'reservado' && <p className="mt-3 text-xs font-medium text-slate-800">{period}</p>}
          <div className="mt-5 flex min-w-0 flex-wrap gap-2">
            {canSelectMap ? (
              <button type="button" onClick={() => toggleSelect(item)} aria-pressed={availableFaces.length
                ? allAvailableFacesSelected ? true : selectedFaceCount > 0 ? 'mixed' : false
                : selected} className={`flex min-h-11 min-w-0 flex-1 basis-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors ${allAvailableFacesSelected || (!availableFaces.length && selected) ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50' : 'bg-[#009966] text-slate-950 hover:bg-[#00a873]'}`}>
                {allAvailableFacesSelected || (!availableFaces.length && selected) ? <Check className="h-4 w-4 text-[#009966]" /> : <Plus className="h-4 w-4" />}{selectionActionLabel}
              </button>
            ) : status === 'reservado' ? (
              <button type="button" onClick={() => navigate(contactUrl)} className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 px-3 text-xs font-bold text-amber-900">
                Consultar disponibilidad
              </button>
            ) : null}
            <button type="button" onClick={openDetail} className={`flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold ${canSelectMap || status === 'reservado' ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50' : 'bg-slate-950 text-white'}`}>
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
      <article className={`${cardBase} rounded-2xl`}>
        {media}
        <div className="p-4 sm:p-5">
          {titleBlock}
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="text-xs font-semibold text-slate-800">Estado operativo</span>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${operationalStateTone}`}>
              {presentation.estadoOperativo}
            </span>
          </div>
          <div className="mt-5"><FactStrip item={item} /></div>
          <FaceAvailability item={item} />
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => navigate(`/dashboard/soportes/${encodeURIComponent(item.canonical_id)}/edit`)} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <Pencil className="h-3.5 w-3.5" /> Editar
            </button>
            <button type="button" onClick={() => navigate(`/dashboard/soportes/${encodeURIComponent(item.canonical_id)}/preview`)} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <Eye className="h-3.5 w-3.5" /> Preview
            </button>
          </div>
        </div>
      </article>
    );
  }

  const canSelect = selectable && status === 'disponible';

  return (
    <article className={`${cardBase} ${selected ? 'border-emerald-300 ring-1 ring-emerald-200 shadow-md' : 'border-slate-200'}`}>

      <div className="relative">
        {media}
      </div>
      <div className="p-4 sm:p-5">
        {titleBlock}
        <div className="mt-5"><FactStrip item={item} /></div>
          {!canSelect && <FaceAvailability item={item} />}
          {canSelect && <FaceSelection item={item} slides={slides} onToggle={toggleFaceSelect} isSelected={isFaceSelected} onPreview={previewFace} />}
        {period && status === 'reservado' && <p className="mt-3 text-xs font-medium text-slate-800">{period}</p>}
        <div className="mt-5 flex min-w-0 flex-wrap gap-2">
          {canSelect ? (
            <button type="button" onClick={() => toggleSelect(item)} aria-pressed={availableFaces.length
                ? allAvailableFacesSelected ? true : selectedFaceCount > 0 ? 'mixed' : false
                : selected} className={`flex min-h-11 min-w-0 flex-1 basis-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors ${allAvailableFacesSelected || (!availableFaces.length && selected) ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50' : 'bg-[#009966] text-slate-950 hover:bg-[#00a873]'}`}>
              {allAvailableFacesSelected || (!availableFaces.length && selected) ? <Check className="h-4 w-4 text-[#009966]" /> : <Plus className="h-4 w-4" />}{selectionActionLabel}
            </button>
          ) : status === 'reservado' ? (
            <button type="button" onClick={() => navigate(contactUrl)} className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 px-3 text-xs font-bold text-amber-900">
              Consultar disponibilidad
            </button>
          ) : null}
          <button type="button" onClick={openDetail} className={`flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold ${canSelect || status === 'reservado' ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50' : 'bg-slate-950 text-white'}`}>
            Ver soporte <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        {onRemove && <button type="button" onClick={() => onRemove(item)} className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-900"><Trash2 className="h-4 w-4" /> Quitar</button>}
      </div>
    </article>
  );
}
