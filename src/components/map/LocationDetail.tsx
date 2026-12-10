import { AnimatePresence, motion } from 'motion/react';
import { LocationRecord, MobileRoute, InventoryItem, isMobileRoute, getDisponibilidad } from '../../types';
import { MapPin, MonitorPlay, PanelTop, Navigation, Check, Plus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { SupportMedia, mediaSlides } from '../inventory/SupportCardPrimitives';
import { DetailTabs } from './DetailTabs';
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
    else if (item.family) attributes.push(item.family.replace('_', ' '));
  }
  if (attributes.length < 2 && item.characteristics) {
    const fallback = item.characteristics.split(/[•\\n,;]+/).map((value) => value.trim()).filter(Boolean);
    attributes.push(...fallback);
  }
  return attributes.filter(Boolean).slice(0, 2);
}

export function LocationDetail({ item }: LocationDetailProps) {
  const [view, setView] = useState<'detail' | 'contact'>('detail');
  const [mediaIndex, setMediaIndex] = useState(0);
  const { isSelected, toggleSelect } = useSelection();
  const isRoute = isMobileRoute(item);
  const slides = mediaSlides(item);
  const activeMediaIndex = slides.length ? Math.min(mediaIndex, slides.length - 1) : 0;
  const disponibilidad = getDisponibilidad(item);
  const isAvailable = disponibilidad === 'disponible';
  const isReserved = disponibilidad === 'reservado';
  const selected = isSelected(item.canonical_id);
  const keyAttributes = getKeyAttributes(item);
  const cityLabel = item.ciudad === 'mendoza' ? 'Mendoza' : 'Buenos Aires';
  const typeLabel = item.tipo_soporte === 'tradicional'
    ? 'Tradicional'
    : item.tipo_soporte === 'led'
      ? 'Pantallas LED'
      : 'LED móvil';

  if (disponibilidad === 'inactivo') return null;

  const tabs = [
    { id: 'info', label: 'Información', content: <p className="text-sm leading-relaxed text-gray-700">{item.description || 'Sin información adicional registrada.'}</p> },
    { id: 'caracteristicas', label: 'Características', content: <p className="whitespace-pre-line text-sm leading-relaxed text-gray-800">{item.characteristics || 'Sin características registradas.'}</p> },
    isRoute
      ? { id: 'recorrido', label: 'Recorrido', content: <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><div><h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-600">Días y horarios</h4><p className="text-sm font-medium text-gray-900">{(item as MobileRoute).schedule || 'Sin información registrada'}</p></div><div><h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-600">Duración</h4><p className="text-sm font-medium text-gray-900">{(item as MobileRoute).duration || 'Sin información registrada'}</p></div></div> }
      : { id: 'ubicacion', label: 'Ubicación', content: <p className="flex items-start gap-2 text-sm font-medium leading-relaxed text-gray-800"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />{(item as LocationRecord).address || 'Ubicación a confirmar.'}</p> },
  ];

  return (
    <div className="flex flex-col px-4 pb-6 sm:px-5 md:px-0 md:pb-0">
      <AnimatePresence mode="wait">
        {view === 'contact' ? (
          <motion.div key="contact" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.2 }}>
            <ContactSlide itemName={item.name} onBack={() => setView('detail')} />
          </motion.div>
        ) : (
          <motion.div key="detail" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}>
            {slides.length > 0 && <div className="mb-5 aspect-[16/9] overflow-hidden rounded-xl border border-gray-200 bg-slate-100"><SupportMedia slides={slides} index={activeMediaIndex} onPrevious={() => setMediaIndex((activeMediaIndex - 1 + slides.length) % slides.length)} onNext={() => setMediaIndex((activeMediaIndex + 1) % slides.length)} onSelect={setMediaIndex} alt={'Soporte publicitario ' + item.name} priority /></div>}
            <div className="mb-5 flex items-start gap-3">
              <div className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
                item.tipo_soporte === 'tradicional'
                  ? 'border-gray-200 bg-gray-50 text-[#173B57]'
                  : item.tipo_soporte === 'led'
                    ? 'border-blue-100 bg-blue-50 text-blue-800'
                    : 'border-[#173B57] bg-[#173B57] text-white'
              )}>
                {item.tipo_soporte === 'tradicional' && <PanelTop className="h-5 w-5" aria-hidden="true" />}
                {item.tipo_soporte === 'led' && <MonitorPlay className="h-5 w-5" aria-hidden="true" />}
                {item.tipo_soporte === 'led_movil' && <Navigation className="h-5 w-5" aria-hidden="true" />}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold leading-tight text-[#173B57] sm:text-xl">{item.name}</h2>
                <p className="mt-1 break-all text-[11px] font-medium text-gray-600">ID: {item.canonical_id}</p>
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
              <section aria-label="Características principales" className="mb-5 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-700">Datos técnicos disponibles</h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {keyAttributes.map((attribute) => (
                    <li key={attribute} className="flex items-start gap-2 text-sm font-medium text-gray-800">
                      <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#009966]" />
                      <span>{attribute}</span>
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

            <DetailTabs tabs={tabs} />
            {isAvailable && (
              <button
                type="button"
                onClick={() => toggleSelect(item)}
                aria-pressed={selected}
                className={cn(
                  'mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] focus-visible:ring-offset-2',
                  selected
                    ? 'border-[#173B57] bg-[#173B57] text-white hover:bg-[#102d43]'
                    : 'border-gray-300 bg-white text-[#173B57] hover:border-[#173B57] hover:bg-gray-50'
                )}
              >
                {selected ? <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                <span>{selected ? 'Quitar de mi selección' : 'Añadir al Media Kit'}</span>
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
