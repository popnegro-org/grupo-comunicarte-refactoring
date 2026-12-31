import { createContext, useCallback, useContext, useMemo, useState, useEffect, useRef, ReactNode } from 'react';
import { InventoryItem, getDisponibilidad } from '../types';

const STORAGE_KEY = 'grupocomunicarte:selected-supports';
const FACE_STORAGE_KEY = 'grupocomunicarte:selected-support-faces';

export interface SelectionToastData {
  id: string;
  message: string;
  action?: { label: string; onClick: () => void };
}

interface SelectionContextValue {
  selectedIds: Set<string>;
  selectedFaceKeys: Record<string, string[]>;
  selectedCount: number;
  toast: SelectionToastData | null;
  showToast: (message: string, action?: { label: string; onClick: () => void }, durationMs?: number) => void;
  hideToast: () => void;
  isSelected: (id: string) => boolean;
  toggleSelect: (item: InventoryItem) => void;
  isFaceSelected: (supportId: string, faceKey: string) => boolean;
  toggleFaceSelect: (item: InventoryItem, faceKey: string) => void;
  restoreSelection: (ids: string[]) => void;
  removeSelected: (id: string, itemName?: string) => void;
  clearSelection: () => void;
  getSelectedItems: (allItems: InventoryItem[]) => InventoryItem[];
  getSelectedFaces: () => Record<string, string[]>;
}

const SelectionContext = createContext<SelectionContextValue | null>(null);

function readStoredIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const sessionRaw = window.sessionStorage.getItem(STORAGE_KEY);
      if (sessionRaw) {
        raw = sessionRaw;
        window.localStorage.setItem(STORAGE_KEY, sessionRaw);
        window.sessionStorage.removeItem(STORAGE_KEY);
      }
    }
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
      : new Set();
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch { /* ignore */ }
    return new Set();
  }
}

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(readStoredIds);
  const [selectedFaceKeys, setSelectedFaceKeys] = useState<Record<string, string[]>>(() => {
    if (typeof window === 'undefined') return {};
    try { const parsed = JSON.parse(window.localStorage.getItem(FACE_STORAGE_KEY) || '{}'); return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}; } catch { return {}; }
  });
  const [toast, setToast] = useState<SelectionToastData | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideToast = useCallback(() => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = null;
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, action?: { label: string; onClick: () => void }, durationMs = 2500) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToast({ id, message, action });
    toastTimeoutRef.current = setTimeout(() => {
      setToast(current => current?.id === id ? null : current);
    }, durationMs);
  }, []);

  useEffect(() => () => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (selectedIds.size === 0) window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(selectedIds)));
    } catch { /* ignore quota */ }
  }, [selectedIds]);

  useEffect(() => {
    try {
      if (Object.keys(selectedFaceKeys).length) window.localStorage.setItem(FACE_STORAGE_KEY, JSON.stringify(selectedFaceKeys));
      else window.localStorage.removeItem(FACE_STORAGE_KEY);
    } catch { /* ignore quota */ }
  }, [selectedFaceKeys]);

  const isSelected = useCallback((id: string) => selectedIds.has(id), [selectedIds]);

  const toggleSelect = useCallback((item: InventoryItem) => {
    if (getDisponibilidad(item) === 'reservado') return;
    const currentlySelected = selectedIds.has(item.canonical_id);
    const activeFaces = (item.faces || []).filter(face => face.availability === 'disponible').map(face => face.face_key);
    const previousFaceKeys = selectedFaceKeys[item.canonical_id] || (currentlySelected ? activeFaces : []);
    const allFacesSelected = activeFaces.length > 0 && activeFaces.every(key => previousFaceKeys.includes(key));
    const shouldRemove = activeFaces.length > 0 ? allFacesSelected : currentlySelected;

    if (shouldRemove) {
      setSelectedIds(prev => { const next = new Set(prev); next.delete(item.canonical_id); return next; });
      setSelectedFaceKeys(prev => { const next = { ...prev }; delete next[item.canonical_id]; return next; });
      showToast('Soporte eliminado del Media Kit', {
        label: 'Deshacer',
        onClick: () => { setSelectedIds(prev => new Set(prev).add(item.canonical_id)); if (previousFaceKeys.length) setSelectedFaceKeys(prev => ({ ...prev, [item.canonical_id]: previousFaceKeys })); showToast('Soporte añadido al Media Kit'); },
      });
    } else {
      setSelectedIds(prev => new Set(prev).add(item.canonical_id));
      if (activeFaces.length) setSelectedFaceKeys(prev => ({ ...prev, [item.canonical_id]: activeFaces }));
      showToast(activeFaces.length ? 'Caras disponibles añadidas al Media Kit' : 'Soporte añadido al Media Kit', {
        label: 'Deshacer',
        onClick: () => {
          if (currentlySelected && previousFaceKeys.length) {
            setSelectedIds(prev => new Set(prev).add(item.canonical_id));
            setSelectedFaceKeys(prev => ({ ...prev, [item.canonical_id]: previousFaceKeys }));
          } else {
            setSelectedIds(prev => { const next = new Set(prev); next.delete(item.canonical_id); return next; });
            setSelectedFaceKeys(prev => { const next = { ...prev }; delete next[item.canonical_id]; return next; });
          }
          showToast('Selección anterior restaurada');
        },
      });
    }
  }, [selectedIds, selectedFaceKeys, showToast]);

  const isFaceSelected = useCallback((supportId: string, faceKey: string) => {
    const explicitSelection = selectedFaceKeys[supportId];
    return explicitSelection ? explicitSelection.includes(faceKey) : selectedIds.has(supportId);
  }, [selectedFaceKeys, selectedIds]);

  const toggleFaceSelect = useCallback((item: InventoryItem, faceKey: string) => {
    if (getDisponibilidad(item) !== 'disponible') return;
    const face = (item.faces || []).find(candidate => candidate.face_key === faceKey);
    if (!face || face.availability !== 'disponible') return;
    const current = selectedFaceKeys[item.canonical_id] || (selectedIds.has(item.canonical_id) ? (item.faces || []).filter(candidate => candidate.availability === 'disponible').map(candidate => candidate.face_key) : []);
    const nextKeys = current.includes(faceKey) ? current.filter(key => key !== faceKey) : [...current, faceKey];
    setSelectedFaceKeys(prev => {
      const next = { ...prev };
      if (nextKeys.length) next[item.canonical_id] = nextKeys;
      else delete next[item.canonical_id];
      return next;
    });
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (nextKeys.length) next.add(item.canonical_id);
      else next.delete(item.canonical_id);
      return next;
    });
    showToast('Cara actualizada en el Media Kit');
  }, [selectedFaceKeys, selectedIds, showToast]);

  const restoreSelection = useCallback((ids: string[]) => {
    const validIds = ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
    if (!validIds.length) return;
    setSelectedIds(prev => {
      const next = new Set(prev);
      validIds.forEach(id => next.add(id));
      return next;
    });
  }, []);

  const removeSelected = useCallback((id: string) => {
    const previousFaceKeys = selectedFaceKeys[id] || [];
    setSelectedIds(prev => { if (!prev.has(id)) return prev; const next = new Set(prev); next.delete(id); return next; });
    setSelectedFaceKeys(prev => { const next = { ...prev }; delete next[id]; return next; });
    showToast('Soporte eliminado del Media Kit', {
      label: 'Deshacer',
      onClick: () => { setSelectedIds(prev => new Set(prev).add(id)); if (previousFaceKeys.length) setSelectedFaceKeys(prev => ({ ...prev, [id]: previousFaceKeys })); showToast('Soporte añadido al Media Kit'); },
    });
  }, [selectedFaceKeys, showToast]);

  const clearSelection = useCallback(() => {
    const previous = Array.from(selectedIds);
    const previousFaces = selectedFaceKeys;
    if (!previous.length) return;
    setSelectedIds(new Set());
    setSelectedFaceKeys({});
    showToast('Selección vaciada', {
      label: 'Deshacer',
      onClick: () => { setSelectedIds(new Set(previous)); setSelectedFaceKeys(previousFaces); showToast(`${previous.length} ${previous.length === 1 ? 'soporte restaurado' : 'soportes restaurados'}`); },
    }, 3000);
  }, [selectedIds, selectedFaceKeys, showToast]);

  const getSelectedItems = useCallback(
    (allItems: InventoryItem[]) => allItems.filter(item => selectedIds.has(item.canonical_id)),
    [selectedIds]
  );

  const getSelectedFaces = useCallback(() => selectedFaceKeys, [selectedFaceKeys]);

  const value = useMemo(() => ({
    selectedIds,
    selectedFaceKeys,
    selectedCount: selectedIds.size,
    toast,
    showToast,
    hideToast,
    isSelected,
    toggleSelect,
    isFaceSelected,
    toggleFaceSelect,
    restoreSelection,
    removeSelected,
    clearSelection,
    getSelectedItems,
    getSelectedFaces,
  }), [selectedIds, selectedFaceKeys, toast, showToast, hideToast, isSelected, toggleSelect, isFaceSelected, toggleFaceSelect, restoreSelection, removeSelected, clearSelection, getSelectedItems, getSelectedFaces]);

  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

export function useSelection() {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error('useSelection must be used within a SelectionProvider');
  return ctx;
}
