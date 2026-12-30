import { AnimatePresence, motion } from 'motion/react';
import { MobileRoute, InventoryItem, isMobileRoute, getDisponibilidad } from '../../types';
import { MonitorPlay, PanelTop, Navigation, Check, Plus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { SupportMedia, mediaSlides } from '../inventory/SupportCardPrimitives';
import { ContactSlide } from './ContactSlide';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { StatusBadge } from '../dashboard/ui/StatusBadge';
import { useSelection } from '../../context/SelectionContext';
import { useState } from 'react';

interface LocationDetailProps { item: InventoryItem; }

function getKeyAttributes(item: InventoryItem): string[] {
  const technical = item.technical;
  const attributes: string[] = [];

  if (isMobileRoute(item)) {
    const route = item as MobileRoute;
    if (technical?.spot_duration_seconds) attributes.push(`${technical.spot_duration_seconds}s por spot`);
    else if (route.duration) attributes.push(route.duration);
    if (technical?.route_duration_hours) attributes.push(`${technical.route_duration_hours}h de recorrido`);
    else if (route.schedule) attributes.push(route.schedule);
    return attributes.filter(Boolean).slice(0, 2);
  }

  if (technical?.measures) attributes.push(technical.measures);
  if (item.tipo_soporte === 'led') {
    if (technical?.resolution) attributes.push(technical.resolution);
    if (technical?.daily_frequency && attributes.length < 2) attributes.push(technical.daily_frequency);
  } else if (item.tipo_soporte === 'tradicional') {
    if (technical?.summary) attributes.push(technical.summary);

  }
  return attributes.filter(Boolean).slice(0, 2);
}

export function LocationDetail({ item }: LocationDetailProps) {
  const [view, setView] = useState<'detail' | 'contact'>('detail');
  const [mediaIndex, setMediaIndex] = useState(0);
  const { isSelected, toggleSelect, isFaceSelected, toggleFaceSelect } = useSelection();
  const slides = mediaSlides(item);
  const activeMediaIndex = slides.length ? Math.min(mediaIndex, slides.length - 1) : 0;
  const disponibilidad = getDisponibilidad(item);
  const isAvailable = disponibilidad === 'disponible';
  const isReserved = disponibilidad === 'reservado';
  const selected = isSelected(item.canonical_id);
  const availableFaces = (item.faces || []).filter((face) => face.availability === 'disponible');
  const selectedFaceCount = availableFaces.filter((face) => isFaceSelected(item.canonical_id, face.face_key)).length;
  const allAvailableFacesSelected = availableFaces.length > 0 && selectedFaceCount === availableFaces.length;
  const selectionActionLabel = availableFaces.length
    ? allAvailableFacesSelected
      ? 'Quitar todas las caras'
      : availableFaces.length === 1
        ? 'Añadir cara disponible'
        : 'Añadir caras disponibles'
    : selected ? 'Quitar del Media Kit' : 'Añadir al Media Kit';
  const keyAttributes = getKeyAttributes(item);
  const cityLabel = item.ciudad === 'mendoza' ? 'Mendoza' : 'Buenos Aires';
  const typeLabel = item.tipo_soporte === 'tradicional'
    ? 'Tradicional'
    : item.tipo_soporte === 'led'
      ? 'Pantallas LED'
      : 'LED móvil';

  if (disponibilidad === 'inactivo') return null;

  return (
    <div className="flex min-w-0 flex-col px-4 pb-5 sm:px-5 md:px-0 md:pb-0">
      <AnimatePresence mode="wait">
        {view === 'contact' ? (
          <motion.div key="contact" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.2 }}>
            <ContactSlide itemName={item.name} onBack={() => setView('detail')} />
          </motion.div>
        ) : (
          <motion.div key="detail" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}>
            <div className="mb-4 aspect-[16/9] w-full overflow-hidden rounded-xl border border-gray-200 bg-slate-100"><SupportMedia slides={slides} index={activeMediaIndex} onPrevious={() => setMediaIndex((activeMediaIndex - 1 + slides.length) % slides.length)} onNext={() => setMediaIndex((activeMediaIndex + 1) % slides.length)} onSelect={setMediaIndex} alt={'Soporte publicitario ' + item.name} priority /></div>
            <div className="mb-4 flex min-w-0 items-start gap-3">
              <div className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
                item.tipo_soporte === 'tradicional'
                  ? 'border-gray-200 bg-gray-50 text-primary'
                  : item.tipo_soporte === 'led'
                    ? 'border-blue-100 bg-blue-50 text-blue-800'
                    : 'border-primary bg-primary text-white'
              )}>
                {item.tipo_soporte === 'tradicional' && <PanelTop className="h-5 w-5" aria-hidden="true" />}
                {item.tipo_soporte === 'led' && <MonitorPlay className="h-5 w-5" aria-hidden="true" />}
                {item.tipo_soporte === 'led_movil' && <Navigation className="h-5 w-5" aria-hidden="true" />}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold leading-tight text-primary sm:text-xl">{item.name}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge variant="neutral" className="text-[11px]">{cityLabel}</Badge>
                  <Badge variant={item.tipo_soporte === 'led' ? 'blue' : item.tipo_soporte === 'tradicional' ? 'neutral' : 'dark'} className="text-[11px]">
                    {typeLabel}
                  </Badge>
                  <StatusBadge status={disponibilidad} label={isReserved ? 'Reservado' : 'Disponible'} size="sm" />
                </div>
              </div>
            </div>

            {keyAttributes.length > 0 && (
              <section aria-label="Características principales" className="mb-4 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-700">Datos técnicos disponibles</h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {keyAttributes.map((attribute) => (
                    <li key={attribute} className="flex items-start gap-2 text-sm font-medium text-gray-800">
                      <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-interaction" />
                      <span>{attribute}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {item.faces && (item.faces.length > 1 || item.faces.some((face) => face.availability === 'reservado')) && (
              <section aria-label="Disponibilidad por cara" className="mb-4 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-700">Disponibilidad por cara</h3>
                  <span className="text-[11px] text-gray-500">{item.faces.length} {item.faces.length === 1 ? 'cara' : 'caras'}</span>
                </div>
                <ul className="mt-2 space-y-2">
                  {item.faces.map((face) => (
                    <li key={face.face_key} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-gray-800">{face.label}</span>
                      <span className={cn('rounded-full px-2.5 py-1 font-semibold', face.availability === 'reservado' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900')}>
                        {face.availability === 'reservado' ? 'Reservada' : 'Disponible'}
                        {face.availability === 'reservado' && face.reserved_from ? ` · desde ${face.reserved_from}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {isReserved && (
              <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
                <p className="font-semibold">Soporte reservado</p>
                <p className="mt-1">Podés consultar la fecha de liberación o alternativas en la misma zona.</p>
                {item.availableFrom && <p className="mt-2 font-medium">Fecha estimada de liberación: {item.availableFrom}</p>}
              </div>
            )}

            {isAvailable && (item.faces || []).length > 1 && (
              <fieldset className="mb-3 rounded-xl border border-gray-200 p-3">
                <legend className="px-1 text-xs font-semibold text-gray-700">Elegí las caras para tu Media Kit</legend>
                <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {item.faces!.map(face => <label key={face.face_key} className={cn('flex min-h-11 items-center gap-2 rounded-lg border px-3 text-xs font-medium', face.availability === 'disponible' ? 'border-gray-200 bg-white text-gray-800' : 'border-amber-200 bg-amber-50 text-amber-900')}>
                    <input type="checkbox" checked={isFaceSelected(item.canonical_id, face.face_key)} disabled={face.availability !== 'disponible'} onChange={() => toggleFaceSelect(item, face.face_key)} className="h-4 w-4 accent-[#009966]" />
                    <span className="min-w-0 flex-1">{face.label}</span><span>{face.availability === 'disponible' ? 'Disponible' : 'Reservada'}</span>
                  </label>)}
                </div>
              </fieldset>
            )}

            {isAvailable && (
              <button
                type="button"
                onClick={() => toggleSelect(item)}
                aria-pressed={availableFaces.length > 0
                  ? allAvailableFacesSelected ? true : selectedFaceCount > 0 ? 'mixed' : false
                  : selected}
                className={cn(
                  'mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2',
                  allAvailableFacesSelected || (!availableFaces.length && selected)
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700'
                    : 'border-transparent bg-slate-900 text-white hover:bg-slate-800'
                )}
              >
                {allAvailableFacesSelected || (!availableFaces.length && selected) ? <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                {selectionActionLabel}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {isReserved && view === 'detail' && (
        <div className="mt-5 border-t border-gray-200 pt-5">
          <Button className="min-h-11 w-full rounded-xl text-sm font-semibold" onClick={() => setView('contact')}>
            Consultar disponibilidad
          </Button>
        </div>
      )}
    </div>
  );
}
