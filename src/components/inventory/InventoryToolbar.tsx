import { Search, SlidersHorizontal, LocateFixed, X, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Plaza, TipoSoporte, Disponibilidad } from '../../types';

export type InventoryTypeFilter = TipoSoporte | 'pantallas_led' | 'todos';
import { Input } from '../ui/Input';
import { ViewModeToggle, ViewMode } from './ViewModeToggle';

type DisponibilidadFilter = Disponibilidad | 'todos';

const filterSelectClass = 'h-11 rounded-full border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 outline-none transition hover:border-brand-interaction focus:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/20';

interface InventoryToolbarProps {
  selectedPlaza: Plaza | 'todos';
  setSelectedPlaza: (value: Plaza | 'todos') => void;
  selectedTipo: InventoryTypeFilter;
  setSelectedTipo: (value: InventoryTypeFilter) => void;
  selectedDisponibilidad: DisponibilidadFilter;
  setSelectedDisponibilidad: (value: DisponibilidadFilter) => void;
  searchText: string;
  setSearchText: (value: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onNearMe: () => void;
  locating: boolean;
  nearMeActive: boolean;
  onClearNearMe?: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  resultCount: number;
}

export function InventoryToolbar({
  selectedPlaza,
  setSelectedPlaza,
  selectedTipo,
  setSelectedTipo,
  selectedDisponibilidad,
  setSelectedDisponibilidad,
  searchText,
  setSearchText,
  viewMode,
  onViewModeChange,
  onNearMe,
  locating,
  nearMeActive,
  onClearNearMe,
  hasActiveFilters,
  onClearFilters,
  resultCount,
}: InventoryToolbarProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const mobileFiltersButtonRef = useRef<HTMLButtonElement>(null);
  const mobileFiltersFirstControlRef = useRef<HTMLSelectElement>(null);
  const wasMobileFiltersOpen = useRef(false);
  const activeFilterCount = Number(selectedPlaza !== 'todos') + Number(selectedTipo !== 'todos') + Number(selectedDisponibilidad !== 'todos') + Number(Boolean(searchText.trim()));
  useEffect(() => {
    if (!mobileFiltersOpen) {
      if (wasMobileFiltersOpen.current) {
        mobileFiltersButtonRef.current?.focus({ preventScroll: true });
        wasMobileFiltersOpen.current = false;
      }
      return;
    }

    wasMobileFiltersOpen.current = true;
    mobileFiltersFirstControlRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileFiltersOpen]);
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable = target?.matches('input, textarea, select, [contenteditable="true"]');
      if (event.key === '/' && !isEditable) {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('[aria-label^="Buscar soportes"]')?.focus();
      }
      if (event.key === 'Escape' && searchText && !isEditable) onClearFilters();
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [onClearFilters, searchText]);
  return (
    <div data-inventory-toolbar className="relative z-20 flex shrink-0 flex-wrap items-center gap-2 border-b border-gray-200 bg-white px-3 py-3 shadow-sm md:px-4 lg:px-5">
      <div className="relative min-w-0 basis-full flex-1 md:min-w-[210px] md:basis-auto md:flex-1 lg:max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
        <Input
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          placeholder="Buscar por nombre, código o dirección"
          aria-label="Buscar soportes"
          className="h-11 rounded-full bg-gray-50 pl-9 text-sm transition-colors focus:bg-white"
        />
      </div>
      <span className="order-last w-full text-xs text-gray-500 md:order-none md:w-auto" aria-live="polite">
        <strong className="text-gray-900">{resultCount}</strong> {resultCount === 1 ? 'soporte' : 'soportes'} encontrados
      </span>

      <button type="button" onClick={onNearMe} disabled={locating} className={`flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${nearMeActive ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"} disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2`} aria-label="Buscar soportes cerca de mi ubicación">
        <LocateFixed className={`h-3.5 w-3.5 ${locating ? 'animate-pulse' : ''}`} aria-hidden="true" />
        <span className="hidden sm:inline">{locating ? 'Ubicando...' : nearMeActive ? 'Cerca de tu ubicación' : 'Cerca de mí'}</span>
      </button>

      {nearMeActive && onClearNearMe && (
        <button type="button" onClick={onClearNearMe} className="flex h-11 shrink-0 items-center gap-1 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/20 focus-visible:ring-offset-2" aria-label="Quitar búsqueda cerca de mi ubicación">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Quitar</span>
        </button>
      )}

      <div className="hidden items-center gap-2 md:flex">
      <select
        value={selectedPlaza}
        onChange={(event) => setSelectedPlaza(event.target.value as Plaza | 'todos')}
        aria-label="Filtrar por plaza"
        className={filterSelectClass}
      >
        <option value="todos">Todas las plazas</option>
        <option value="mendoza">Mendoza</option>
        <option value="buenos-aires">Buenos Aires</option>
      </select>

      <select
        value={selectedTipo}
        onChange={(event) => setSelectedTipo(event.target.value as InventoryTypeFilter)}
        aria-label="Filtrar por tipo de soporte"
        className={filterSelectClass}
      >
        <option value="todos">Todos los tipos</option>
        <option value="tradicional">Tradicionales</option>
        <option value="pantallas_led">Pantallas LED</option>
        <option value="led_movil">LED móvil</option>
      </select>

      <select
        value={selectedDisponibilidad}
        onChange={(event) => setSelectedDisponibilidad(event.target.value as DisponibilidadFilter)}
        aria-label="Filtrar por disponibilidad"
        className={filterSelectClass}
      >
        <option value="todos">Toda disponibilidad</option>
        <option value="disponible">Disponibles</option>
        <option value="reservado">Reservados</option>
      </select>

      </div>
      <div className="relative md:hidden">
        <button ref={mobileFiltersButtonRef} type="button" aria-expanded={mobileFiltersOpen} aria-controls="mobile-inventory-filters" onClick={() => setMobileFiltersOpen(value => !value)} className="inline-flex h-11 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-800 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filtros
          {activeFilterCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] text-white">{activeFilterCount}</span>}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${mobileFiltersOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {mobileFiltersOpen && <div id="mobile-inventory-filters" role="region" aria-labelledby="mobile-filters-title" className="absolute right-0 top-full z-[1100] mt-2 grid max-h-[min(72dvh,520px)] w-[min(calc(100vw-1.5rem),360px)] gap-3 overflow-y-auto overscroll-contain rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2"><div><h2 id="mobile-filters-title" className="text-sm font-bold text-gray-900">Filtrar inventario</h2><p className="mt-0.5 text-[11px] font-normal text-gray-500">Acotá los resultados por plaza, formato y disponibilidad.</p></div><button type="button" onClick={() => setMobileFiltersOpen(false)} aria-label="Cerrar filtros" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction"><X className="h-4 w-4" aria-hidden="true" /></button></div>
          <label className="grid gap-1 text-xs font-semibold text-gray-700">Plaza<select ref={mobileFiltersFirstControlRef} value={selectedPlaza} onChange={event => setSelectedPlaza(event.target.value as Plaza | 'todos')} className="h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm focus-visible:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/20"><option value="todos">Todas las plazas</option><option value="mendoza">Mendoza</option><option value="buenos-aires">Buenos Aires</option></select></label>
          <label className="grid gap-1 text-xs font-semibold text-gray-700">Tipo de soporte<select value={selectedTipo} onChange={event => setSelectedTipo(event.target.value as InventoryTypeFilter)} className="h-11 rounded-lg border border-gray-200 bg-white px-3 text-sm focus-visible:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/20"><option value="todos">Todos los tipos</option><option value="tradicional">Tradicionales</option><option value="pantallas_led">Pantallas LED</option><option value="led_movil">LED móvil</option></select></label>
          <label className="grid gap-1 text-xs font-semibold text-gray-700">Disponibilidad<select value={selectedDisponibilidad} onChange={event => setSelectedDisponibilidad(event.target.value as DisponibilidadFilter)} className="h-11 rounded-lg border border-gray-200 bg-white px-3 text-sm focus-visible:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/20"><option value="todos">Toda disponibilidad</option><option value="disponible">Disponibles</option><option value="reservado">Reservados</option></select></label>
          {hasActiveFilters && <button type="button" onClick={onClearFilters} className="flex h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/20 focus-visible:ring-offset-2" aria-label="Limpiar todos los filtros"><X className="h-3.5 w-3.5" aria-hidden="true" />Limpiar filtros</button>}
          <button type="button" onClick={() => setMobileFiltersOpen(false)} className="h-11 rounded-lg bg-slate-900 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2">Listo</button>
        </div>}
      </div>
      <div className="flex shrink-0 items-center md:hidden" aria-label="Cambiar vista del inventario">
        <ViewModeToggle viewMode={viewMode} onViewModeChange={(mode) => { onViewModeChange(mode); setMobileFiltersOpen(false); }} />
      </div>
      {hasActiveFilters && (
        <button type="button" onClick={onClearFilters} className={`h-11 shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/20 focus-visible:ring-offset-2 ${mobileFiltersOpen ? 'hidden md:flex' : 'flex'}`} aria-label="Limpiar todos los filtros">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Limpiar filtros
        </button>
      )}

      <div className="ml-auto hidden shrink-0 items-center justify-end gap-2 md:flex">
        {nearMeActive && (
          <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-gray-500">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Cerca de mí
          </span>
        )}
        <ViewModeToggle viewMode={viewMode} onViewModeChange={onViewModeChange} />
      </div>
    </div>
  );
}
