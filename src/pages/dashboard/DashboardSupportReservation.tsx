import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, Loader2, Save } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardShell } from '../../components/dashboard/DashboardShell';
import { DashboardPage, DashboardPageHeader } from '../../components/dashboard/ui/DashboardPage';
import { apiFetch } from '../../lib/api';

type Face = {
  face_key: string;
  label: string;
  availability: 'disponible' | 'reservado';
  reserved_from?: string | null;
  reserved_until?: string | null;
};
type Form = { disponibilidad: 'disponible' | 'reservado'; from: string; until: string };

export default function DashboardSupportReservation() {
  const { canonicalId } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [faces, setFaces] = useState<Face[]>([]);
  const [faceKey, setFaceKey] = useState('');
  const [form, setForm] = useState<Form>({ disponibilidad: 'disponible', from: '', until: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const applyFace = (face: Face) => {
    setFaceKey(face.face_key);
    setForm({
      disponibilidad: face.availability === 'reservado' ? 'reservado' : 'disponible',
      from: face.reserved_from || '',
      until: face.reserved_until || '',
    });
  };

  const load = async () => {
    if (!canonicalId) return;
    const response = await apiFetch('/api/admin/supports/' + encodeURIComponent(canonicalId));
    const json = await response.json();
    if (!response.ok || json.status !== 'success') throw new Error(json.message || 'No se pudo cargar el soporte.');
    const data = json.data || {};
    const nextFaces = Array.isArray(data.faces) ? data.faces as Face[] : [];
    setName(String(data.name || ''));
    setFaces(nextFaces);
    const current = nextFaces.find((face) => face.face_key === faceKey) || nextFaces[0];
    if (current) applyFace(current);
    else setFaceKey('');
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!canonicalId) throw new Error('Falta el identificador del soporte.');
        const response = await apiFetch('/api/admin/supports/' + encodeURIComponent(canonicalId));
        const json = await response.json();
        if (!response.ok || json.status !== 'success') throw new Error(json.message || 'No se pudo cargar el soporte.');
        if (cancelled) return;
        const data = json.data || {};
        const nextFaces = Array.isArray(data.faces) ? data.faces as Face[] : [];
        setName(String(data.name || ''));
        setFaces(nextFaces);
        if (nextFaces[0]) {
          setFaceKey(nextFaces[0].face_key);
          setForm({
            disponibilidad: nextFaces[0].availability === 'reservado' ? 'reservado' : 'disponible',
            from: nextFaces[0].reserved_from || '',
            until: nextFaces[0].reserved_until || '',
          });
        }
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : 'No se pudo cargar el soporte.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [canonicalId]);

  const save = async () => {
    setError('');
    setMessage('');
    if (!canonicalId || !faceKey) return setError('Seleccioná una cara para continuar.');
    if (form.disponibilidad === 'reservado') {
      if (!form.from || !form.until) return setError('Completá las fechas Desde y Hasta.');
      const validDate = (value: string) => {
        const parsed = new Date(value + 'T00:00:00.000Z');
        return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
      };
      if (!validDate(form.from) || !validDate(form.until) || form.until < form.from) {
        return setError('Revisá el período: las fechas deben ser válidas y Hasta no puede ser anterior a Desde.');
      }
    }
    setSaving(true);
    try {
      const response = await apiFetch(
        '/api/admin/supports/' + encodeURIComponent(canonicalId) + '/faces/' + encodeURIComponent(faceKey) + '/reservation',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            disponibilidad: form.disponibilidad,
            from: form.from || undefined,
            until: form.until || undefined,
          }),
        },
      );
      const json = await response.json();
      if (!response.ok || json.status !== 'success') throw new Error(json.message || 'No se pudo guardar la reserva.');
      await load();
      setMessage('Disponibilidad de la cara actualizada.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo guardar la reserva.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell>
      <DashboardPage narrow>
        <DashboardPageHeader title={name || 'Soporte'} description="Gestioná la disponibilidad y el período de reserva de cada cara." actions={<button type="button" onClick={() => navigate('/dashboard/soportes')} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-muted bg-surface px-3 text-xs font-semibold text-content-brand-muted hover:bg-surface-subtle"><ArrowLeft className="h-4 w-4" />Volver</button>}>
          <button type="button" onClick={() => navigate('/dashboard/soportes')} className="mb-3 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-gray-600 hover:text-gray-950">
            <ArrowLeft className="h-4 w-4" /> Gestión de soportes
          </button>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-800"><CalendarDays className="h-5 w-5" /></span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">Reserva comercial por cara</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-gray-950">{name || 'Soporte'}</h1>
            </div>
          </div>
          <p className="mt-2 text-sm text-gray-500">Cada cara mantiene su propia disponibilidad y período. Reservar una cara no bloquea las demás.</p>
        </DashboardPageHeader>

        {error && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">{error}</div>}
        {message && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">{message}</div>}
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500"><Loader2 className="h-5 w-5 animate-spin" /> Cargando caras…</div>
        ) : faces.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">Este soporte todavía no tiene caras configuradas. Revisá su ficha técnica.</div>
        ) : (
          <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
            <div className="space-y-5">
              <div>
                <label htmlFor="reservation-face-page" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-600">Cara a gestionar</label>
                <select id="reservation-face-page" value={faceKey} onChange={(event) => {
                  const selected = faces.find((face) => face.face_key === event.target.value);
                  if (selected) applyFace(selected);
                }} className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]">
                  {faces.map((face) => <option key={face.face_key} value={face.face_key}>{face.label} · {face.availability === 'reservado' ? 'Reservada' : 'Disponible'}</option>)}
                </select>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3.5 py-3">
                <span className="text-sm font-semibold text-gray-800">{faces.find((face) => face.face_key === faceKey)?.label}</span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${form.disponibilidad === 'reservado' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>{form.disponibilidad === 'reservado' ? 'Reservada' : 'Disponible'}</span>
              </div>

              <div>
                <label htmlFor="reservation-face-status" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-600">Disponibilidad</label>
                <select id="reservation-face-status" value={form.disponibilidad} onChange={(event) => setForm((current) => ({ ...current, disponibilidad: event.target.value as Form['disponibilidad'] }))} className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]">
                  <option value="disponible">Disponible</option>
                  <option value="reservado">Reservada</option>
                </select>
              </div>

              {form.disponibilidad === 'reservado' && (
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
                  <h2 className="text-sm font-bold text-gray-900">Período reservado</h2>
                  <p className="mt-1 text-xs text-gray-600">Estas fechas se aplican únicamente a la cara seleccionada.</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div><label htmlFor="reservation-face-from" className="mb-1 block text-xs font-semibold text-gray-700">Desde</label><input id="reservation-face-from" type="date" value={form.from} onChange={(event) => setForm((current) => ({ ...current, from: event.target.value }))} className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]" /></div>
                    <div><label htmlFor="reservation-face-until" className="mb-1 block text-xs font-semibold text-gray-700">Hasta</label><input id="reservation-face-until" type="date" value={form.until} onChange={(event) => setForm((current) => ({ ...current, until: event.target.value }))} className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]" /></div>
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => navigate('/dashboard/soportes')} className="min-h-11 rounded-lg border border-gray-300 bg-white px-4 text-xs font-semibold text-gray-700 hover:bg-gray-50">Volver al inventario</button>
                <button type="button" onClick={save} disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gray-950 px-4 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-50">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{saving ? 'Guardando…' : 'Guardar disponibilidad'}
                </button>
              </div>
            </div>
          </section>
        )}
      </DashboardPage>
    </DashboardShell>
  );
}
