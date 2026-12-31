import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Edit3,
  Inbox,
  FilterX,
  Loader2,
  Search,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { DashboardShell } from '../../components/dashboard/DashboardShell';
import { DashboardPage, DashboardPageHeader } from '../../components/dashboard/ui/DashboardPage';
import { ActionMenu, type ActionMenuItem } from '../../components/dashboard/ui/ActionMenu';
import { ConfirmDialog } from '../../components/dashboard/ui/ConfirmDialog';
import { MultimediaFolderImport } from '../../components/inventory/MultimediaFolderImport';
import { ReservationModal } from '../../components/dashboard/ui/ReservationModal';
import { StatusBadge } from '../../components/dashboard/ui/StatusBadge';
import { Input } from '../../components/ui/Input';
import { calculateSupportTotal, formatSupportCurrency } from '../../lib/supportPricing';
import type { SortField, SupportListItem } from '../../hooks/useSupportListFilters';

type Support = SupportListItem;

type Props = {
  supports: Support[];
  visible: Support[];
  loading: boolean;
  loadError: string;
  message: string;
  query: string;
  setQuery: (v: string) => void;
  plaza: string;
  setPlaza: (v: string) => void;
  type: string;
  setType: (v: string) => void;
  availability: string;
  setAvailability: (v: string) => void;
  active: string;
  setActive: (v: string) => void;
  sortField: SortField;
  sortOrder: 'asc' | 'desc';
  handleSort: (field: SortField) => void;
  hasActiveFilters: boolean;
  clearFilters: () => void;
  load: () => void;
  navigate: NavigateFunction;
  getActionMenuItems: (item: Support) => ActionMenuItem[];
  supportForReservation: Support | null;
  setSupportForReservation: (s: Support | null) => void;
  supportToArchive: Support | null;
  setSupportToArchive: (s: Support | null) => void;
  isArchiving: boolean;
  handleConfirmArchive: () => void;
  selectedIds: Set<string>;
  setSelectedIds: Dispatch<SetStateAction<Set<string>>>;
  bulkArchiveOpen: boolean;
  setBulkArchiveOpen: (open: boolean) => void;
  handleBulkArchive: () => void;
};

export function SupportListView(props: Props) {
  const {
    supports,
    visible,
    loading,
    loadError,
    message,
    query,
    setQuery,
    plaza,
    setPlaza,
    type,
    setType,
    availability,
    setAvailability,
    active,
    setActive,
    sortField,
    sortOrder,
    handleSort,
    hasActiveFilters,
    clearFilters,
    load,
    navigate,
    getActionMenuItems,
    supportForReservation,
    setSupportForReservation,
    supportToArchive,
    setSupportToArchive,
    isArchiving,
    handleConfirmArchive,
    selectedIds,
    setSelectedIds,
    bulkArchiveOpen,
    setBulkArchiveOpen,
    handleBulkArchive,
  } = props;
  const allVisibleSelected = visible.length > 0 && visible.every((item) => selectedIds.has(item.canonical_id));
  const toggleSelected = (id: string) => setSelectedIds((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const toggleAllVisible = () => setSelectedIds((current) => {
    const next = new Set(current);
    visible.forEach((item) => allVisibleSelected ? next.delete(item.canonical_id) : next.add(item.canonical_id));
    return next;
  });

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 opacity-60 group-hover:opacity-100" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-primary font-bold" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-primary font-bold" />
    );
  };

  return (
    <DashboardShell>
      <DashboardPage>
        {message && (
          <div
            role="status"
            aria-live="polite"
            className="fixed right-6 top-20 z-[4500] rounded-xl bg-primary px-4 py-3 text-xs font-semibold text-white shadow-xl border border-white/10 animate-in fade-in"
          >
            {message}
          </div>
        )}

        <DashboardPageHeader eyebrow="Inventario OOH & DOOH" title="Gestión de Soportes" description="Catálogo administrativo y comercial de ubicaciones y pantallas." actions={<>
            <button
              type="button"
              onClick={load}
              aria-label="Actualizar listado de soportes"
              className="inline-flex items-center gap-2 rounded-lg border border-border-muted bg-white px-3 py-2 text-xs font-semibold text-content-subtle transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction min-h-11 sm:min-h-9"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/soportes/new')}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-emerald px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-emerald-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction min-h-11 sm:min-h-9"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Nuevo soporte</span>
            </button>
          </>} />

        {loadError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <div className="min-w-0">
              <p className="font-semibold">No se pudo confirmar el estado del inventario</p>
              <p className="mt-1 text-xs leading-5">{loadError}</p>
            </div>
            <button type="button" onClick={load} disabled={loading} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 text-xs font-bold text-amber-950 hover:bg-amber-100 disabled:opacity-60">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Reintentar
            </button>
          </div>
        )}

        {supports.length > 0 && <MultimediaFolderImport supports={supports} onComplete={load} />}

        {selectedIds.size > 0 && <div className="sticky top-2 z-20 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-white p-3 shadow-lg" role="region" aria-label="Acciones para selección">
          <span className="text-sm font-semibold">{selectedIds.size} seleccionados</span>
          <button type="button" onClick={() => setBulkArchiveOpen(true)} className="inline-flex min-h-9 items-center rounded-lg bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500">Archivar seleccionados</button>
          <button type="button" onClick={() => setSelectedIds(new Set())} className="text-xs font-semibold underline underline-offset-2">Cancelar selección</button>
        </div>}

        <section className="rounded-xl border border-border-muted bg-white p-3 sm:p-4 space-y-3">
          <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 h-9 text-sm rounded-lg border-gray-200 focus-visible:ring-gray-900/10 focus-visible:border-gray-900"
                placeholder="Buscar por nombre, código o dirección..."
                aria-label="Buscar soportes"
              />
            </div>

            <select value={plaza} onChange={(e) => setPlaza(e.target.value)} aria-label="Filtrar por plaza" className="h-9 rounded-lg border border-border-muted bg-white px-3 text-sm font-semibold text-gray-700 focus-visible:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/10">
              <option value="todas">Todas las plazas</option>
              <option value="mendoza">Mendoza</option>
              <option value="buenos-aires">Buenos Aires</option>
            </select>

            <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filtrar por formato" className="h-9 rounded-lg border border-border-muted bg-white px-3 text-sm font-semibold text-gray-700 focus-visible:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/10">
              <option value="todos">Todos los formatos</option>
              <option value="tradicional">Tradicional</option>
              <option value="led">Pantalla LED</option>
              <option value="led_movil">LED Móvil</option>
            </select>

            <select value={availability} onChange={(e) => setAvailability(e.target.value)} aria-label="Filtrar por disponibilidad" className="h-9 rounded-lg border border-border-muted bg-white px-3 text-sm font-semibold text-gray-700 focus-visible:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/10">
              <option value="todos">Disponibilidad</option>
              <option value="disponible">Disponible</option>
              <option value="reservado">Reservado</option>
            </select>

            <select value={active} onChange={(e) => setActive(e.target.value)} aria-label="Filtrar por estado activo" className="h-9 rounded-lg border border-border-muted bg-white px-3 text-sm font-semibold text-gray-700 focus-visible:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/10">
              <option value="todos">Estado</option>
              <option value="activos">Solo activos</option>
              <option value="inactivos">Solo archivados</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2 text-xs text-gray-500">
            <span>
              Mostrando <strong className="text-primary font-bold">{visible.length}</strong> de{' '}
              <strong className="text-primary font-bold">{supports.length}</strong> soportes
            </span>
            {hasActiveFilters && (
              <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1.5 font-bold text-content-subtle hover:text-primary hover:underline min-h-[40px] sm:min-h-0">
                <FilterX className="w-3.5 h-3.5" />
                <span>Limpiar filtros</span>
              </button>
            )}
          </div>
        </section>

        <section className="hidden md:block overflow-hidden rounded-xl border border-border-muted bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-muted bg-surface-subtle text-xs font-bold uppercase tracking-wider text-content-subtle select-none">
                <tr>
                  <th scope="col" className="w-10 px-3"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} aria-label="Seleccionar todos los soportes visibles" /></th>
                  <th className="px-3 py-2.5">
                    <button type="button" onClick={() => handleSort('name')} className="group inline-flex items-center gap-1.5 hover:text-primary">
                      <span>Soporte / Código</span>
                      {renderSortIcon('name')}
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button type="button" onClick={() => handleSort('ciudad')} className="group inline-flex items-center gap-1.5 hover:text-primary">
                      <span>Plaza / Formato</span>
                      {renderSortIcon('ciudad')}
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button type="button" onClick={() => handleSort('disponibilidad')} className="group inline-flex items-center gap-1.5 hover:text-primary">
                      <span>Disponibilidad</span>
                      {renderSortIcon('disponibilidad')}
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button type="button" onClick={() => handleSort('price')} className="group inline-flex items-center gap-1.5 hover:text-primary">
                      <span>Tarifa Total</span>
                      {renderSortIcon('price')}
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-faint">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                        <span className="font-semibold text-xs text-content-subtle">Cargando inventario...</span>
                      </div>
                    </td>
                  </tr>
                ) : visible.length === 0 && !loadError ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-12 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <Inbox className="w-7 h-7 text-gray-300 mb-1.5" />
                        <p className="text-sm font-semibold text-content-subtle">{supports.length ? 'No hay resultados' : 'Todavía no hay soportes'}</p>
                        <p className="mt-1 max-w-sm text-xs text-gray-500">{supports.length ? 'Ningún soporte coincide con los filtros actuales.' : 'Creá el primer soporte para comenzar a construir el inventario.'}</p>
                        <button type="button" onClick={supports.length ? clearFilters : () => navigate('/dashboard/soportes/new')} className="mt-2 text-xs font-bold text-gray-900 underline">
                          {supports.length ? 'Limpiar filtros' : 'Crear soporte'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visible.map((item) => {
                    const total = calculateSupportTotal(item.pricing);
                    return (
                      <tr key={item.canonical_id} className="hover:bg-surface-hover">
                        <td className="px-3 py-2.5"><input type="checkbox" checked={selectedIds.has(item.canonical_id)} onChange={() => toggleSelected(item.canonical_id)} aria-label={`Seleccionar ${item.name}`} /></td>
                        <td className="px-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-3">
                            {item.imageUrls?.[0] ? (
                              <img
                                src={item.imageUrls[0]}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                className="h-12 w-16 shrink-0 rounded-lg border border-border-muted bg-surface-muted object-cover"
                              />
                            ) : (
                              <div aria-hidden="true" className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-border-muted bg-surface-muted text-[10px] font-semibold text-content-subtle">
                                Sin foto
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-bold text-primary">{item.name}</p>
                              <p className="truncate text-[11px] font-mono text-gray-500">{item.canonical_id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-gray-800 capitalize">{item.ciudad?.replace('-', ' ')}</p>
                          <p className="text-[11px] text-gray-500">{item.tipo_soporte}</p>
                          {item.faces && (item.faces.length > 1 || item.faces.some((face) => face.availability === 'reservado')) && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {item.faces.map((face) => (
                                <span key={face.face_key} className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${face.availability === 'reservado' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>
                                  {face.label}: {face.availability === 'reservado' ? `Reservada${face.reserved_from ? ` · ${face.reserved_from.slice(8, 10)}/${face.reserved_from.slice(5, 7)}${face.reserved_until ? '–' + face.reserved_until.slice(8, 10) + '/' + face.reserved_until.slice(5, 7) : ''}` : ''}` : 'Disponible'}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge status={item.active === false ? 'archived' : item.disponibilidad} />
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-gray-900">
                          {formatSupportCurrency(total, item.pricing?.currency || 'ARS')}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/dashboard/soportes/${encodeURIComponent(item.canonical_id)}/edit`)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border-muted bg-white px-2.5 py-1.5 text-[11px] font-bold text-gray-800 hover:bg-gray-50"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Editar
                            </button>
                            <ActionMenu items={getActionMenuItems(item)} />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="md:hidden space-y-2">
          {!loading && visible.length > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border-muted bg-white px-3 py-2">
              <span className="text-xs text-content-subtle">
                {visible.filter((item) => selectedIds.has(item.canonical_id)).length} de {visible.length} visibles seleccionados
              </span>
              <button
                type="button"
                onClick={toggleAllVisible}
                aria-pressed={allVisibleSelected}
                className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-xs font-semibold text-content-brand-muted transition hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction"
              >
                {allVisibleSelected ? 'Quitar selección visible' : 'Seleccionar todos los visibles'}
              </button>
            </div>
          )}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
              <span className="mt-2 text-xs font-semibold">Cargando inventario...</span>
            </div>
          ) : visible.length === 0 && !loadError ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Inbox className="w-7 h-7 text-gray-300 mb-1.5" />
              <p className="text-sm font-semibold text-content-subtle">{supports.length ? 'No hay resultados' : 'Todavía no hay soportes'}</p>
              <p className="mt-1 text-xs text-gray-500">{supports.length ? 'Probá limpiar los filtros.' : 'Creá el primer soporte para comenzar.'}</p>
            </div>
          ) : (
            visible.map((item) => {
              const total = calculateSupportTotal(item.pricing);
              return (
                <article key={item.canonical_id} className="rounded-xl border border-border-muted bg-white p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {item.imageUrls?.[0] ? (
                        <img
                          src={item.imageUrls[0]}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          className="h-12 w-16 shrink-0 rounded-lg border border-border-muted bg-surface-muted object-cover"
                        />
                      ) : (
                        <div aria-hidden="true" className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-border-muted bg-surface-muted text-[10px] font-semibold text-content-subtle">
                          Sin foto
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-bold text-primary">{item.name}</p>
                        <p className="truncate text-[11px] font-mono text-gray-500">{item.canonical_id}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <label className="inline-flex min-h-10 items-center gap-1.5 text-[11px] font-semibold text-gray-700">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(item.canonical_id)}
                          onChange={() => toggleSelected(item.canonical_id)}
                          aria-label={`Seleccionar ${item.name}`}
                          className="h-4 w-4 accent-[#009966] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2"
                        />
                        Seleccionar
                      </label>
                      <ActionMenu items={getActionMenuItems(item)} />
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <StatusBadge status={item.active === false ? 'archived' : item.disponibilidad} />
                    <span className="text-gray-500 capitalize">{item.ciudad?.replace('-', ' ')}</span>
                    <span className="font-semibold text-gray-900">{formatSupportCurrency(total, item.pricing?.currency || 'ARS')}</span>
                  </div>
                  {item.faces && (item.faces.length > 1 || item.faces.some((face) => face.availability === 'reservado')) && (
                    <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Disponibilidad por cara">
                      {item.faces.map((face) => (
                        <span key={face.face_key} className={`rounded-full px-2 py-1 text-[10px] font-bold ${face.availability === 'reservado' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>
                          {face.label}: {face.availability === 'reservado' ? `Reservada${face.reserved_from ? ` · ${face.reserved_from.slice(8, 10)}/${face.reserved_from.slice(5, 7)}${face.reserved_until ? '–' + face.reserved_until.slice(8, 10) + '/' + face.reserved_until.slice(5, 7) : ''}` : ''}` : 'Disponible'}
                        </span>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(`/dashboard/soportes/${encodeURIComponent(item.canonical_id)}/edit`)}
                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-border-muted bg-white px-3 py-2 text-xs font-bold text-gray-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Editar
                  </button>
                </article>
              );
            })
          )}
        </section>

        <ReservationModal
          support={supportForReservation}
          isOpen={!!supportForReservation}
          onClose={() => setSupportForReservation(null)}
          onSuccess={() => {
            setSupportForReservation(null);
            load();
          }}
        />

        <ConfirmDialog
          isOpen={!!supportToArchive}
          title="¿Archivar soporte publicitario?"
          description={`El soporte "${supportToArchive?.name}" (${supportToArchive?.canonical_id}) dejará de estar disponible en el inventario público y circuitos activos.`}
          confirmLabel="Archivar Soporte"
          cancelLabel="Cancelar"
          variant="danger"
          isLoading={isArchiving}
          onConfirm={handleConfirmArchive}
          onCancel={() => setSupportToArchive(null)}
        />

        <ConfirmDialog
          isOpen={bulkArchiveOpen}
          title={`¿Archivar ${selectedIds.size} soportes?`}
          description="Los soportes seleccionados dejarán de estar disponibles en el inventario público y circuitos activos."
          confirmLabel="Archivar seleccionados"
          cancelLabel="Cancelar"
          variant="danger"
          isLoading={isArchiving}
          onConfirm={handleBulkArchive}
          onCancel={() => setBulkArchiveOpen(false)}
        />
      </DashboardPage>
    </DashboardShell>
  );
}
