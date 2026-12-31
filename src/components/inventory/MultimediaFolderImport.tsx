import { useMemo, useRef, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { AlertCircle, CheckCircle2, FolderUp, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import {
  FOLDER_IMPORT_LIMITS,
  resolveFolderImportMime,
  resolveFolderMediaMapping,
} from '../../lib/mediaFolderImport';

interface ImportSupport {
  canonical_id: string;
  name: string;
}

interface ImportRow {
  id: string;
  file: File;
  mimeType: string;
  canonicalId: string | null;
  automatic: boolean;
  requiresMappingReview: boolean;
  status: 'pending' | 'uploading' | 'done' | 'failed' | 'blocked';
  message?: string;
}

interface MultimediaFolderImportProps {
  supports: ImportSupport[];
  onComplete?: () => void;
}

const MAX_FILES = FOLDER_IMPORT_LIMITS.maxFiles;
const MAX_FILE_BYTES = FOLDER_IMPORT_LIMITS.maxFileBytes;
const MAX_TOTAL_BYTES = FOLDER_IMPORT_LIMITS.maxTotalBytes;
const folderInputProps = { webkitdirectory: '', directory: '' } as unknown as InputHTMLAttributes<HTMLInputElement>;

async function sha256(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function MultimediaFolderImport({ supports, onComplete }: MultimediaFolderImportProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const supportById = useMemo(() => new Map(supports.map((support) => [support.canonical_id, support])), [supports]);
  const pendingRows = rows.filter((row) => row.status === 'pending' || row.status === 'failed');
  const unresolvedRows = rows.filter((row) => row.status === 'blocked' && !row.canonicalId);

  const handleFolder = async (files: FileList | null) => {
    if (!files?.length) return;
    setMessage('');
    const selected = Array.from(files).sort((left, right) => {
      const leftPath = left.webkitRelativePath || left.name;
      const rightPath = right.webkitRelativePath || right.name;
      const leftId = resolveFolderMediaMapping(leftPath, supports.map((support) => support.canonical_id)).canonicalId || '';
      const rightId = resolveFolderMediaMapping(rightPath, supports.map((support) => support.canonical_id)).canonicalId || '';
      if (leftId !== rightId) return leftId.localeCompare(rightId);
      const leftCover = /^(portada|cover|cover-image)\./i.test(left.name) ? 0 : 1;
      const rightCover = /^(portada|cover|cover-image)\./i.test(right.name) ? 0 : 1;
      return leftCover - rightCover || left.name.localeCompare(right.name);
    });
    if (selected.length > MAX_FILES) {
      setMessage(`El lote supera el máximo de ${MAX_FILES} archivos. Dividilo en varios lotes.`);
      return;
    }
    const totalBytes = selected.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > MAX_TOTAL_BYTES) {
      setMessage('El lote supera el máximo total de 500 MB. Dividilo en varios lotes.');
      return;
    }

    const ids = supports.map((support) => support.canonical_id);
    const staged: ImportRow[] = selected.map((file, index) => {
      const mimeType = resolveFolderImportMime(file.name, file.type);
      const mapping = resolveFolderMediaMapping(file.webkitRelativePath || file.name, ids);
      const invalid = !mimeType || file.size === 0 || file.size > MAX_FILE_BYTES;
      return {
        id: `${index}-${file.name}-${file.size}`,
        file,
        mimeType: mimeType || 'application/octet-stream',
        canonicalId: mapping.canonicalId,
        automatic: mapping.status === 'automatic',
        requiresMappingReview: mapping.status === 'needs_review' && Boolean(mimeType) && file.size > 0 && file.size <= MAX_FILE_BYTES,
        status: invalid || mapping.status === 'needs_review' ? 'blocked' : 'pending',
        message: !mimeType
          ? 'Formato no admitido o MIME distinto de la extensión.'
          : file.size === 0
            ? 'Archivo vacío.'
            : file.size > MAX_FILE_BYTES
              ? 'Supera el límite individual de 10 MB.'
              : mapping.status === 'needs_review'
                ? mapping.reason === 'ambiguous_support_folders'
                  ? 'La ruta contiene más de un ID de soporte.'
                  : 'No se encontró un ID exacto en las carpetas.'
                : undefined,
      };
    });

    // Exact byte duplicates are never uploaded automatically; the operator can remove them.
    const hashes = new Map<string, number[]>();
    try {
      for (let index = 0; index < staged.length; index += 1) {
        if (!staged[index].mimeType || staged[index].mimeType === 'application/octet-stream' || staged[index].file.size === 0 || staged[index].file.size > MAX_FILE_BYTES) continue;
        const hash = await sha256(staged[index].file);
        hashes.set(hash, [...(hashes.get(hash) || []), index]);
      }
      for (const indexes of hashes.values()) {
        if (indexes.length < 2) continue;
        for (const index of indexes) {
          staged[index].status = 'blocked';
          staged[index].message = 'Contenido duplicado dentro del lote (SHA-256). Revisá y quitá los duplicados.';
        }
      }
    } catch {
      staged.forEach((row) => {
        if (row.status === 'pending') {
          row.status = 'blocked';
          row.message = 'No se pudo verificar el hash del archivo en este navegador.';
        }
      });
    }
    setRows(staged);
    setProgress(0);
    if (inputRef.current) inputRef.current.value = '';
  };

  const setSupport = (rowId: string, canonicalId: string) => {
    setRows((current) => current.map((row) => row.id === rowId
      ? row.requiresMappingReview
        ? { ...row, canonicalId: canonicalId || null, status: canonicalId ? 'pending' : 'blocked', message: canonicalId ? 'Asignación manual revisada.' : 'Elegí el soporte correcto para continuar.', requiresMappingReview: !canonicalId }
        : row
      : row));
  };

  const removeRow = (rowId: string) => setRows((current) => current.filter((row) => row.id !== rowId));

  const uploadBatch = async () => {
    const ready = rows.filter((row) => row.status === 'pending' || row.status === 'failed');
    if (!ready.length || ready.some((row) => !row.canonicalId || !supportById.has(row.canonicalId))) return;
    setBusy(true);
    setMessage('');
    let completed = rows.filter((row) => row.status === 'done').length;
    setProgress(completed);
    for (const row of ready) {
      setRows((current) => current.map((item) => item.id === row.id ? { ...item, status: 'uploading', message: undefined } : item));
      try {
        const formData = new FormData();
        const uploadFile = new File([row.file], row.file.name, { type: row.mimeType });
        formData.append('file', uploadFile);
        const response = await apiFetch(`/api/admin/supports/${encodeURIComponent(row.canonicalId!)}/media/upload`, {
          method: 'POST',
          credentials: 'include',
          body: formData,
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || result?.status !== 'success') {
          throw new Error(result?.message || `Error HTTP ${response.status}`);
        }
        completed += 1;
        setRows((current) => current.map((item) => item.id === row.id ? { ...item, status: 'done', message: 'Cargado en R2 y registrado.' } : item));
        setProgress(completed);
      } catch (error) {
        setRows((current) => current.map((item) => item.id === row.id
          ? { ...item, status: 'failed', message: error instanceof Error ? error.message : 'Error de carga.' }
          : item));
      }
    }
    setBusy(false);
    setMessage('Lote procesado. Los archivos completados no se vuelven a enviar; podés reintentar solo los fallidos.');
    if (completed > 0) onComplete?.();
  };

  const canUpload = pendingRows.length > 0 && unresolvedRows.length === 0 && rows.every((row) => row.status !== 'uploading');

  return (
    <section className="mb-5 rounded-xl border border-gray-200 bg-white p-4 shadow-2xs" aria-labelledby="multimedia-folder-import-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="multimedia-folder-import-title" className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <FolderUp className="h-4 w-4 text-emerald-700" /> Importar carpeta multimedia
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-gray-600">
            Seleccioná una carpeta con subcarpetas nombradas por ID canónico. Las coincidencias exactas se asignan solas; las excepciones requieren revisión antes de subir.
          </p>
        </div>
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50">
          <FolderUp className="h-4 w-4" /> Seleccionar carpeta
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(event) => void handleFolder(event.target.files)}
          {...folderInputProps}
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500">
        <span>Hasta {MAX_FILES} archivos por lote</span>
        <span>10 MB por archivo</span>
        <span>500 MB por lote</span>
        <span>JPG, PNG, WebP, MP4, WebM y MOV</span>
      </div>

      {rows.length > 0 && (
        <div className="mt-4 border-t border-gray-100 pt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-800">{rows.length} archivos · {rows.filter((row) => row.status === 'done').length} cargados · {rows.filter((row) => row.status === 'blocked').length} por revisar</p>
            <button type="button" onClick={() => setRows([])} disabled={busy} className="text-xs font-medium text-gray-500 underline underline-offset-2 disabled:opacity-50">Vaciar lote</button>
          </div>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {rows.map((row) => (
              <div key={row.id} className="grid gap-2 rounded-lg border border-gray-100 p-2 sm:grid-cols-[minmax(0,1fr)_minmax(180px,240px)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-gray-800" title={row.file.webkitRelativePath || row.file.name}>{row.file.webkitRelativePath || row.file.name}</p>
                  <p className="mt-0.5 text-[10px] text-gray-500">{row.mimeType} · {(row.file.size / 1024 / 1024).toFixed(2)} MB</p>
                  {row.message && <p className={`mt-1 text-[10px] ${row.status === 'failed' || row.status === 'blocked' ? 'text-amber-700' : 'text-emerald-700'}`}>{row.message}</p>}
                </div>
                <label className="text-[10px] font-medium text-gray-600">
                  Soporte
                  <select value={row.canonicalId || ''} onChange={(event) => setSupport(row.id, event.target.value)} disabled={busy || row.status === 'done' || row.status === 'uploading' || !row.requiresMappingReview} className="mt-1 min-h-9 w-full rounded-md border border-gray-200 bg-white px-2 text-xs text-gray-800 disabled:bg-gray-50">
                    <option value="">Revisar asignación…</option>
                    {supports.map((support) => <option key={support.canonical_id} value={support.canonical_id}>{support.canonical_id} · {support.name}</option>)}
                  </select>
                </label>
                <div className="flex items-center justify-end gap-2">
                  {row.status === 'done' ? <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-label="Cargado" /> : row.status === 'uploading' ? <Loader2 className="h-4 w-4 animate-spin text-gray-600" aria-label="Subiendo" /> : row.status === 'failed' || row.status === 'blocked' ? <AlertCircle className="h-4 w-4 text-amber-600" aria-label="Requiere atención" /> : <span className="text-[10px] font-semibold text-gray-500">{row.automatic ? 'ID exacto' : 'Revisar'}</span>}
                  {row.status !== 'done' && row.status !== 'uploading' && <button type="button" onClick={() => removeRow(row.id)} disabled={busy} className="rounded p-1 text-gray-500 hover:bg-gray-100" aria-label={`Quitar ${row.file.name}`}><Trash2 className="h-4 w-4" /></button>}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-gray-500" aria-live="polite">{progress} / {rows.length} archivos procesados</p>
            <button type="button" onClick={() => void uploadBatch()} disabled={busy || !canUpload} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              {busy ? 'Subiendo lote…' : pendingRows.length ? `Subir ${pendingRows.length} archivos` : 'Sin archivos pendientes'}
            </button>
          </div>
        </div>
      )}
      {message && <p role="status" aria-live="polite" className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-700">{message}</p>}
    </section>
  );
}
