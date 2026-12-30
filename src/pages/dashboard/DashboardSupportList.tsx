import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Copy, Eye, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { ActionMenuItem } from '../../components/dashboard/ui/ActionMenu';
import { apiFetch } from '../../lib/api';
import {
  useSupportListFilters,
  type SupportListItem,
} from '../../hooks/useSupportListFilters';
import { SupportListView } from './SupportListView';

type Support = SupportListItem;

export default function DashboardSupportList() {
  const navigate = useNavigate();
  const [supports, setSupports] = useState<Support[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');

  const filters = useSupportListFilters(supports);

  const [supportForReservation, setSupportForReservation] = useState<Support | null>(null);
  const [supportToArchive, setSupportToArchive] = useState<Support | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkArchiveOpen, setBulkArchiveOpen] = useState(false);

  const notify = useCallback((text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(''), 3000);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await apiFetch('/api/admin/supports', {
        
      });
      
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'No se pudo cargar el inventario.');
      }
      setSupports(Array.isArray(json.data) ? json.data : []);
    } catch {
      const errorMessage = supports.length
        ? 'No se pudo actualizar el inventario. Se conservan los últimos datos cargados.'
        : 'No se pudo cargar el inventario. Verificá la conexión e intentá nuevamente.';
      setLoadError(errorMessage);
      notify(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [notify, supports.length]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmArchive = async () => {
    if (!supportToArchive) return;
    setIsArchiving(true);
    try {
      const res = await apiFetch(`/api/admin/supports/${encodeURIComponent(supportToArchive.canonical_id)}`, {
        method: 'DELETE',
        
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || json?.status !== 'success') {
        notify(json?.message || 'No se pudo archivar.');
        return;
      }
      notify(`"${supportToArchive.name}" fue archivado.`);
      setSupportToArchive(null);
      load();
    } catch (err: any) {
      notify(err.message || 'Error al archivar el soporte.');
    } finally {
      setIsArchiving(false);
    }
  };

  const handleBulkArchive = async () => {
    const ids = [...selectedIds];
    if (!ids.length) return;
    setIsArchiving(true);
    const results = await Promise.allSettled(ids.map(async (id) => {
      const response = await apiFetch(`/api/admin/supports/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const json = await response.json().catch(() => null);
      if (!response.ok || json?.status !== 'success') {
        throw new Error(json?.message || `No se pudo archivar ${id}.`);
      }
      return id;
    }));
    const failedIds = ids.filter((_, index) => results[index].status === 'rejected');
    const archivedCount = ids.length - failedIds.length;
    setSelectedIds(new Set(failedIds));
    setBulkArchiveOpen(false);
    setIsArchiving(false);
    notify(
      failedIds.length
        ? `${archivedCount} archivados; ${failedIds.length} no pudieron archivarse. Los fallidos siguen seleccionados para reintentar.`
        : `${archivedCount} soportes archivados.`,
    );
    await load();
  };

  const duplicate = async (item: Support) => {
    try {
      const detailRes = await apiFetch(`/api/admin/supports/${encodeURIComponent(item.canonical_id)}`, {
        
      });
      const detailJson = await detailRes.json();
      if (!detailRes.ok || detailJson.status !== 'success') {
        throw new Error(detailJson.message || 'No se pudo cargar el soporte.');
      }
      const source = detailJson.data;
      const payload = {
        name: `${source.name || 'Soporte'} - Copia`,
        ciudad: source.ciudad,
        family: source.family,
        tipo_soporte: source.tipo_soporte,
        active: true,
        disponibilidad: 'disponible',
        availableFrom: null,
        isFeatured: false,
        lat: source.lat ?? null,
        lng: source.lng ?? null,
        address: source.address || '',
        description: source.description || '',
        characteristics: source.characteristics || '',
        mapa_url: source.mapa_url || '',
        imageUrls: Array.isArray(source.imageUrls) ? source.imageUrls : [],
        technical: source.technical || {},
        pricing: source.pricing || {},
        ...(source.family === 'led_mobile'
          ? {
              route: {
                ...(source.route || {}),
                routePath: Array.isArray(source.routePath) ? source.routePath : [],
                waypoints: Array.isArray(source.waypoints) ? source.waypoints : [],
              },
            }
          : {}),
      };
      const res = await apiFetch('/api/admin/supports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || json.status !== 'success') {
        throw new Error(json.message || 'No se pudo duplicar el soporte.');
      }
      notify('Soporte duplicado correctamente.');
      load();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'No se pudo duplicar el soporte.');
    }
  };

  const getActionMenuItems = (item: Support): ActionMenuItem[] => [
    {
      label: 'Gestionar reserva',
      icon: CalendarDays,
      onClick: () => setSupportForReservation(item),
    },
    {
      label: 'Previsualizar',
      icon: Eye,
      onClick: () => navigate(`/dashboard/soportes/${encodeURIComponent(item.canonical_id)}/preview`),
    },
    {
      label: 'Duplicar',
      icon: Copy,
      onClick: () => duplicate(item),
    },
    {
      label: 'Archivar soporte',
      icon: Trash2,
      variant: 'danger',
      onClick: () => setSupportToArchive(item),
    },
  ];

  return (
    <SupportListView
      supports={supports}
      visible={filters.visible}
      loading={loading}
      loadError={loadError}
      message={message}
      query={filters.query}
      setQuery={filters.setQuery}
      plaza={filters.plaza}
      setPlaza={filters.setPlaza}
      type={filters.type}
      setType={filters.setType}
      availability={filters.availability}
      setAvailability={filters.setAvailability}
      active={filters.active}
      setActive={filters.setActive}
      sortField={filters.sortField}
      sortOrder={filters.sortOrder}
      handleSort={filters.handleSort}
      hasActiveFilters={filters.hasActiveFilters}
      clearFilters={filters.clearFilters}
      load={load}
      navigate={navigate}
      getActionMenuItems={getActionMenuItems}
      supportForReservation={supportForReservation}
      setSupportForReservation={setSupportForReservation}
      supportToArchive={supportToArchive}
      setSupportToArchive={setSupportToArchive}
      isArchiving={isArchiving}
      handleConfirmArchive={handleConfirmArchive}
      selectedIds={selectedIds}
      setSelectedIds={setSelectedIds}
      bulkArchiveOpen={bulkArchiveOpen}
      setBulkArchiveOpen={setBulkArchiveOpen}
      handleBulkArchive={handleBulkArchive}
    />
  );
}
