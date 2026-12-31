import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { calculateSupportTotal } from '../lib/supportPricing';

export type SupportListItem = {
  canonical_id: string;
  name: string;
  ciudad: string;
  tipo_soporte: string;
  disponibilidad: string;
  active?: boolean;
  address?: string;
  imageUrls?: string[];
  faces?: Array<{ face_key: string; label: string; availability: 'disponible' | 'reservado'; reserved_from?: string | null; reserved_until?: string | null }>;
  pricing?: {
    exhibition_price?: number | string | null;
    installation_price?: number | string | null;
    printing_price?: number | string | null;
    currency?: string | null;
  } | null;
};

export type SortField = 'name' | 'ciudad' | 'tipo_soporte' | 'disponibilidad' | 'price';
export type SortOrder = 'asc' | 'desc';

/**
 * Filter + sort state for the admin support catalog.
 * Keeps presentation components free of filter pipeline logic.
 */
export type SupportListFilterCriteria = {
  query: string;
  plaza: string;
  type: string;
  availability: string;
  active: string;
  sortField: SortField;
  sortOrder: SortOrder;
};

/** Pure filtering pipeline shared by the hook and deterministic unit tests. */
export function filterAndSortSupports(
  supports: SupportListItem[],
  criteria: SupportListFilterCriteria,
): SupportListItem[] {
  const { query, plaza, type, availability, active, sortField, sortOrder } = criteria;
  const q = query.trim().toLowerCase();
  const filtered = supports.filter((item) => {
    const matchQ =
      !q ||
      [item.name, item.canonical_id, item.ciudad, item.address].some((v) =>
        String(v || '').toLowerCase().includes(q),
      );
    const matchPlaza = plaza === 'todas' || item.ciudad === plaza;
    const matchType = type === 'todos' || item.tipo_soporte === type;
    const matchAvailability = availability === 'todos' || item.disponibilidad === availability;
    const matchActive =
      active === 'todos' || (active === 'activos' ? item.active !== false : item.active === false);
    return matchQ && matchPlaza && matchType && matchAvailability && matchActive;
  });

  return filtered.sort((a, b) => {
    let comparison = 0;
    if (sortField === 'name') {
      comparison = (a.name || '').localeCompare(b.name || '');
    } else if (sortField === 'ciudad') {
      comparison = (a.ciudad || '').localeCompare(b.ciudad || '');
    } else if (sortField === 'tipo_soporte') {
      comparison = (a.tipo_soporte || '').localeCompare(b.tipo_soporte || '');
    } else if (sortField === 'disponibilidad') {
      comparison = (a.disponibilidad || '').localeCompare(b.disponibilidad || '');
    } else if (sortField === 'price') {
      comparison = calculateSupportTotal(a.pricing) - calculateSupportTotal(b.pricing);
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });
}

export function useSupportListFilters(supports: SupportListItem[]) {
  const [params, setParams] = useSearchParams();
  const [query, setQueryState] = useState(() => params.get('q') ?? '');
  const [plaza, setPlazaState] = useState(() => params.get('plaza') ?? 'todas');
  const [type, setTypeState] = useState(() => params.get('tipo') ?? 'todos');
  const [availability, setAvailabilityState] = useState(() => params.get('disponibilidad') ?? 'todos');
  const [active, setActiveState] = useState(() => params.get('estado') ?? 'todos');
  const [sortField, setSortField] = useState<SortField>(() => (params.get('ordenar') as SortField) || 'name');
  const [sortOrder, setSortOrder] = useState<SortOrder>(() => (params.get('direccion') as SortOrder) || 'asc');

  const updateParam = useCallback((key: string, value: string, defaultValue: string) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value === defaultValue || !value) next.delete(key);
      else next.set(key, value);
      return next;
    }, { replace: true });
  }, [setParams]);

  const setQuery = useCallback((value: string) => { setQueryState(value); updateParam('q', value, ''); }, [updateParam]);
  const setPlaza = useCallback((value: string) => { setPlazaState(value); updateParam('plaza', value, 'todas'); }, [updateParam]);
  const setType = useCallback((value: string) => { setTypeState(value); updateParam('tipo', value, 'todos'); }, [updateParam]);
  const setAvailability = useCallback((value: string) => { setAvailabilityState(value); updateParam('disponibilidad', value, 'todos'); }, [updateParam]);
  const setActive = useCallback((value: string) => { setActiveState(value); updateParam('estado', value, 'todos'); }, [updateParam]);

  const handleSort = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
        updateParam('direccion', sortOrder === 'asc' ? 'desc' : 'asc', 'asc');
      } else {
        setSortField(field);
        setSortOrder('asc');
        updateParam('ordenar', field, 'name');
        updateParam('direccion', 'asc', 'asc');
      }
    },
    [sortField, sortOrder, updateParam],
  );

  const clearFilters = useCallback(() => {
    setQuery('');
    setPlaza('todas');
    setType('todos');
    setAvailability('todos');
    setActive('todos');
    setParams((current) => {
      const next = new URLSearchParams(current);
      ['q', 'plaza', 'tipo', 'disponibilidad', 'estado'].forEach((key) => next.delete(key));
      return next;
    }, { replace: true });
  }, [setParams, setActive, setAvailability, setPlaza, setQuery, setType]);

  const hasActiveFilters = Boolean(
    query || plaza !== 'todas' || type !== 'todos' || availability !== 'todos' || active !== 'todos',
  );

  const visible = useMemo(
    () =>
      filterAndSortSupports(supports, {
        query,
        plaza,
        type,
        availability,
        active,
        sortField,
        sortOrder,
      }),
    [supports, query, plaza, type, availability, active, sortField, sortOrder],
  );

  return {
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
    visible,
    hasActiveFilters,
    clearFilters,
  };
}
