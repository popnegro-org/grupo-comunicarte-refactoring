import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap, CircleMarker, Tooltip, LayerGroup } from 'react-leaflet';
import L from 'leaflet';
import { LocationRecord, MobileRoute, InventoryItem, Plaza, getDisponibilidad } from '../../types';
import { LocationDetail } from './LocationDetail';
import { X, SearchX } from 'lucide-react';
import { getIcon } from '../../lib/map-icons';
import { toInventoryPresentationItem } from '../../lib/inventoryPresentationAdapter';
import { useSelection } from '../../context/SelectionContext';

interface InventoryMapProps {
  locations: LocationRecord[];
  routes: MobileRoute[];
  initialSelectedId?: string | null;
  selectedPlaza?: Plaza | 'todos';
  onResetFilters?: () => void;
  userLocation?: [number, number] | null;
}

function MapUpdater({ locations, routes, userLocation }: { locations: LocationRecord[], routes: MobileRoute[], userLocation?: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    const validLocations = locations.filter(loc => loc.lat !== null && loc.lng !== null);
    if (validLocations.length === 0 && routes.length === 0) return;
    const bounds = L.latLngBounds([]);
    validLocations.forEach(loc => { if (loc.lat !== null && loc.lng !== null) bounds.extend([loc.lat, loc.lng]); });
    routes.forEach(route => { if (route.routePath?.length) route.routePath.forEach(point => bounds.extend(point as [number, number])); });
    if (userLocation) {
      map.flyTo(userLocation, 13, { duration: 0.8 });
      return;
    }
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
  }, [locations, routes, userLocation, map]);
  return null;
}

function MapZoomControls() {
  const map = useMap();
  useEffect(() => {
    const control = L.control.zoom({ position: 'bottomright', zoomInTitle: 'Acercar mapa', zoomOutTitle: 'Alejar mapa' });
    control.addTo(map);
    const container = control.getContainer();
    container?.querySelector('.leaflet-control-zoom-in')?.setAttribute('aria-label', 'Acercar mapa');
    container?.querySelector('.leaflet-control-zoom-out')?.setAttribute('aria-label', 'Alejar mapa');
    return () => { control.remove(); };
  }, [map]);
  return null;
}

function SelectedMapUpdater({ item }: { item: InventoryItem | null }) {
  const map = useMap();
  useEffect(() => {
    if (!item) return;
    const waypoint = 'waypoints' in item ? item.waypoints.find(point => point.lat != null && point.lng != null) : undefined;
    const position: [number, number] | null = 'lat' in item && item.lat != null && 'lng' in item && item.lng != null
      ? [item.lat, item.lng]
      : waypoint?.lat != null && waypoint.lng != null ? [waypoint.lat, waypoint.lng] : null;
    if (!position) return;

    const centerInVisibleMapArea = () => {
      if (!window.matchMedia('(max-width: 767px)').matches) return;

      const mapElement = map.getContainer();
      const mapRect = mapElement.getBoundingClientRect();
      const detail = mapElement.parentElement?.querySelector<HTMLElement>('section[aria-label^="Detalle del soporte:"]');
      if (!detail) return;

      const detailTop = detail.getBoundingClientRect().top;
      const visibleBottom = Math.max(mapRect.top, Math.min(detailTop, mapRect.bottom));
      const targetY = (visibleBottom - mapRect.top) / 2;
      const markerY = map.latLngToContainerPoint(position).y;
      const offsetY = markerY - targetY;

      if (Math.abs(offsetY) > 1) {
        map.panBy([0, offsetY], { animate: true, duration: 0.35 });
      }
    };

    if (map.distance(map.getCenter(), position) < 1) {
      centerInVisibleMapArea();
      return;
    }

    map.once('moveend', centerInVisibleMapArea);
    map.flyTo(position, 16, { duration: 0.8, easeLinearity: 0.25 });
    return () => {
      map.off('moveend', centerInVisibleMapArea);
    };
  }, [item, map]);
  return null;
}

export default function InventoryMap({ locations, routes, initialSelectedId, selectedPlaza, onResetFilters, userLocation }: InventoryMapProps) {
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  useEffect(() => {
    if (!initialSelectedId) return;
    const found = [...locations, ...routes].find(item => item.canonical_id === initialSelectedId);
    if (found) setSelectedItem(found);
  }, [initialSelectedId, locations, routes]);
  const { isSelected, selectedCount } = useSelection();
  const handleSelect = (item: InventoryItem) => setSelectedItem(item);
  const handleCloseDetail = () => setSelectedItem(null);

  useEffect(() => {
    if (!selectedItem) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select'))) return;
      event.preventDefault();
      handleCloseDetail();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItem]);
  const validLocations = locations.filter(loc => loc.lat !== null && loc.lng !== null);

  return (
    <div className="relative z-0 h-full w-full bg-secondary">
      <MapContainer center={[-34.6037, -58.3816]} zoom={5} className="h-full w-full" zoomControl={false}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
        {userLocation && <CircleMarker center={userLocation} radius={8} pathOptions={{ color: '#111827', weight: 3, fillColor: '#10b981', fillOpacity: 1 }}><Tooltip direction="top" offset={[0, -8]} opacity={1}>Tu ubicación</Tooltip></CircleMarker>}
        {validLocations.map((loc) => {
          const isItemReservado = getDisponibilidad(loc) === 'reservado';
          const isItemSelected = isSelected(loc.canonical_id);
          const isItemActive = selectedItem?.canonical_id === loc.canonical_id;

          return (
            <Marker
              key={loc.canonical_id}
              position={[loc.lat!, loc.lng!]}
              title={`${loc.name} · ${loc.ciudad} · ${toInventoryPresentationItem(loc).tipo}`}
              alt={`${toInventoryPresentationItem(loc).tipo}: ${loc.name}`}
              icon={getIcon(loc.tipo_soporte, {
                isActive: isItemActive,
                isReservado: isItemReservado,
                isSelected: isItemSelected,
              })}
              eventHandlers={{ click: () => handleSelect(loc) }}
            >
              <Tooltip
                direction="top"
                offset={[0, -36]}
                opacity={1}
                className="font-sans shadow-xl rounded-xl border border-gray-200/90 bg-white/95 backdrop-blur-md p-0 overflow-hidden text-xs"
              >
                <div className="px-3 py-2 text-left min-w-[160px] max-w-[220px]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-gray-500">
                      {toInventoryPresentationItem(loc).tipo}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                        isItemReservado
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {isItemReservado ? 'Reservado' : 'Disponible'}
                    </span>
                  </div>
                  <p className="font-bold text-gray-950 text-xs leading-snug line-clamp-2">
                    {loc.name}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-0.5 capitalize">
                    {loc.ciudad.replace('-', ' ')}
                  </p>
                  <div className="mt-1.5 pt-1.5 border-t border-gray-100 flex items-center justify-between text-[10px] font-semibold text-gray-700">
                    <span className="text-emerald-700">
                      {isItemSelected ? '✓ Seleccionado' : 'Ver detalles'}
                    </span>
                    <span className="text-gray-400">→</span>
                  </div>
                </div>
              </Tooltip>
            </Marker>
          );
        })}
        {routes.map((route) => (
          <LayerGroup key={route.canonical_id}>
            <Polyline positions={route.routePath as [number, number][]} color="#009966" weight={4} opacity={0.9} dashArray="10, 8" eventHandlers={{ click: () => handleSelect(route) }} />
            {route.waypoints?.map((wp, idx) => {
              if (wp.lat === null || wp.lng === null) return null;
              return <CircleMarker key={'wp-' + idx} center={[wp.lat, wp.lng]} radius={6} pathOptions={{ color: 'white', weight: 2, fillColor: '#009966', fillOpacity: 1 }} eventHandlers={{ click: () => handleSelect(route) }}><Tooltip direction="top" offset={[0, -10]} opacity={1} className="font-semibold shadow-lg rounded-md text-sm border-0 bg-white px-2 py-1">{wp.name}</Tooltip></CircleMarker>;
            })}
          </LayerGroup>
        ))}
        <MapUpdater locations={locations} routes={routes} userLocation={userLocation} />
        <SelectedMapUpdater item={selectedItem} />
        <MapZoomControls />
      </MapContainer>

      <aside
        aria-label="Referencias del mapa"
        className="absolute right-4 top-4 z-[800] flex max-w-[min(52vw,220px)] flex-col gap-2 rounded-xl border border-gray-200/90 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur-md"
      >
        <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-gray-500">Referencias</p>
        <ul className="grid gap-1.5 text-[11px] font-medium text-gray-700">
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full border-2 border-white bg-gray-950 shadow-sm" aria-hidden="true" />
            Tradicional
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full border-2 border-white bg-red-600 shadow-sm" aria-hidden="true" />
            Pantalla LED / LED móvil
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full border-2 border-white bg-slate-500 shadow-sm" aria-hidden="true" />
            Reservado
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-3 w-3 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[8px] font-bold text-white" aria-hidden="true">✓</span>
            En tu selección
          </li>
        </ul>
      </aside>

      <aside aria-label="Listado de soportes del mapa" className="absolute left-4 top-4 z-[800] hidden w-[310px] max-h-[min(76vh,680px)] flex-col overflow-hidden rounded-2xl border border-gray-200/90 bg-white/95 shadow-xl backdrop-blur-md min-[1200px]:flex">
        <header className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-gray-500">Soportes en esta vista</p>
            <p className="mt-0.5 text-xs text-gray-500">Seleccioná un punto para ver su ficha</p>
          </div>
          <span className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 px-2 text-xs font-bold text-emerald-700" aria-label="Cantidad de soportes">
            {locations.length + routes.length}
          </span>
        </header>
        <ul className="min-h-0 divide-y divide-gray-100 overflow-y-auto overscroll-contain">
          {[...locations, ...routes].map((item) => {
            const active = selectedItem?.canonical_id === item.canonical_id;
            const selected = isSelected(item.canonical_id);
            const availability = getDisponibilidad(item);
            const typeLabel = item.tipo_soporte === 'tradicional'
              ? 'Soporte tradicional'
              : item.tipo_soporte === 'led'
                ? 'Pantallas LED'
                : 'LED móvil';
            return (
              <li key={item.canonical_id} className="p-1.5">
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  aria-pressed={active}
                  className={'flex min-h-[82px] w-full items-start gap-3 rounded-xl border px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-interaction ' + (active ? 'border-emerald-600 bg-emerald-50/80' : 'border-transparent hover:border-gray-200 hover:bg-gray-50')}
                >
                  <span className={'mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ' + (active ? 'border-emerald-600 bg-white text-emerald-700' : selected ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-gray-200 bg-white text-gray-500')} aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-current" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block line-clamp-2 text-xs font-bold leading-snug text-gray-950">{item.name}</span>
                    <span className="mt-1 block truncate text-[11px] capitalize text-gray-500">{item.ciudad.replace('-', ' ')}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full border border-gray-200 bg-white/80 px-2 py-0.5 text-[9px] font-semibold text-gray-700">{typeLabel}</span>
                      <span className={'rounded-full px-2 py-0.5 text-[9px] font-bold ' + (availability === 'reservado' ? 'bg-amber-50 text-amber-800' : availability === 'disponible' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600')}>
                        {availability === 'reservado' ? 'Reservado' : availability === 'disponible' ? 'Disponible' : 'Inactivo'}
                      </span>
                      {selected && <span className="text-[9px] font-bold text-emerald-700">En tu selección</span>}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {selectedItem && (
        <section role="region" aria-label={`Detalle del soporte: ${selectedItem.name}`} className="absolute bottom-0 left-0 right-0 z-[1000] flex max-h-[45dvh] flex-col overflow-hidden rounded-t-3xl border-t border-gray-200/80 bg-surface shadow-2xl md:bottom-auto md:left-auto md:right-4 md:top-4 md:max-h-[88dvh] md:w-[410px] md:rounded-2xl md:border md:shadow-xl">
          <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0 bg-white">
            <div className="w-10 h-1 rounded-full bg-gray-300" aria-hidden="true" />
          </div>
          <div className="px-4 py-2.5 bg-white flex justify-between items-center border-b border-gray-100">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Soporte seleccionado</span>
            <button
              type="button"
              onClick={handleCloseDetail}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-secondary p-2 text-gray-500 transition-colors hover:bg-gray-200 hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2"
              aria-label="Cerrar detalle y volver al mapa" title="Cerrar y volver al mapa"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className={`min-h-0 flex-1 overflow-y-auto ${selectedCount > 0 ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]' : 'pb-4'}`}>
            <LocationDetail item={selectedItem} />
          </div>
        </section>
      )}

      {validLocations.length === 0 && routes.length === 0 && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center p-4 pointer-events-none">
          <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white/95 p-5 text-center shadow-xl backdrop-blur-md pointer-events-auto">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-600">
              <SearchX className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-gray-900">{selectedPlaza === 'todos' || !selectedPlaza ? 'No encontramos soportes con estos criterios.' : `No encontramos soportes con estos criterios en ${selectedPlaza === 'mendoza' ? 'Mendoza' : 'Buenos Aires'}.`}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-500">Probá limpiando los filtros para volver a explorar el inventario.</p>
            {onResetFilters && (
              <button type="button" onClick={onResetFilters} className="mt-4 min-h-11 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-800 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2">Limpiar filtros</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
