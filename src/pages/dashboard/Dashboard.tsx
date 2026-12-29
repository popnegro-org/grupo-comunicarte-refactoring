import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Activity, ArrowDownRight, ArrowUpRight, Building2, FilePlus2, FileText,
  LayoutGrid, MapPin, Monitor, Plus, Radio, RefreshCw, TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardShell } from '../../components/dashboard/DashboardShell';
import { DashboardPage, DashboardPageHeader } from '../../components/dashboard/ui/DashboardPage';
import { EmptyState, ErrorState } from '../../components/dashboard/ui/Feedback';
import { apiFetch } from '../../lib/api';

interface Stats {
  total: number; available: number; reserved: number; inactive: number;
  mendozaTotal: number; mendozaAvailable: number;
  buenosAiresTotal: number; buenosAiresAvailable: number;
  tradicionalCount: number; ledCount: number; movilCount: number;
  totalRequests: number; pendingRequests: number; plazaCount: number;
  totalFaces: number; availableFaces: number; reservedFaces: number;
}
interface RequestItem {
  id?: string | number; requestId?: string; requesterName?: string; name?: string;
  email?: string; status?: string; createdAt?: string; created_at?: string; date?: string;
}
const emptyStats: Stats = {
  total: 0, available: 0, reserved: 0, inactive: 0,
  mendozaTotal: 0, mendozaAvailable: 0, buenosAiresTotal: 0, buenosAiresAvailable: 0,
  tradicionalCount: 0, ledCount: 0, movilCount: 0, totalRequests: 0, pendingRequests: 0, plazaCount: 0,
  totalFaces: 0, availableFaces: 0, reservedFaces: 0,
};
const number = (value: number) => new Intl.NumberFormat('es-AR').format(value);
function formatDate(value: unknown) {
  if (!value) return 'Fecha no disponible';
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? 'Fecha no disponible'
    : new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short' }).format(date);
}
function percentage(value: number, total: number) {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

function OperationalAlert({ title, description, href, tone = 'warning' }: {
  title: string; description: string; href: string; tone?: 'warning' | 'success' | 'neutral';
}) {
  const styles = {
    warning: 'border-amber-200 bg-amber-50 text-amber-950',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    neutral: 'border-border-muted bg-surface-subtle text-primary',
  };
  return <Link to={href} className={`group block rounded-xl border p-4 transition hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction ${styles[tone]}`}>
    <p className="text-sm font-semibold">{title}</p>
    <p className="mt-1 text-xs opacity-75">{description}</p>
    <span className="mt-3 inline-block text-xs font-bold underline underline-offset-2">Revisar →</span>
  </Link>;
}

function DashboardSkeleton() {
  return <div className="space-y-6" aria-label="Cargando panel">
    <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-32 animate-pulse rounded-xl bg-slate-100" />)}</div>
    <div className="grid gap-6 xl:grid-cols-2"><div className="h-72 animate-pulse rounded-xl bg-slate-100" /><div className="h-72 animate-pulse rounded-xl bg-slate-100" /></div>
  </div>;
}

function MetricCard({ label, value, detail, icon: Icon, accent = 'blue' }: {
  label: string; value: number | string; detail: string;
  icon: LucideIcon; accent?: 'blue' | 'green' | 'amber' | 'slate';
}) {
  const accents = {
    blue: 'bg-brand-blue-light text-primary ring-border-muted',
    green: 'bg-brand-emerald-soft text-brand-emerald ring-emerald-100',
    amber: 'bg-brand-amber-soft text-brand-amber-strong ring-brand-amber-border',
    slate: 'bg-brand-blue-soft text-slate-700 ring-slate-200',
  };
  return (
    <article className="rounded-xl border border-border-muted bg-white p-5 shadow-none">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-content-muted">{label}</p>
        <span className={`grid h-9 w-9 place-items-center rounded-lg ring-1 ${accents[accent]}`}>
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-4 text-[30px] font-semibold leading-none tracking-tight text-primary tabular-nums">{number(Number(value) || 0)}</p>
      <p className="mt-2 text-xs text-content-muted">{detail}</p>
    </article>
  );
}

function SectionHeading({ eyebrow, title, action }: { eyebrow: string; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[.12em] text-content-muted">{eyebrow}</p>
        <h2 className="mt-1 text-base font-semibold tracking-tight text-primary">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [requestsError, setRequestsError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      setRequestsError('');
      try {
        const [statsResult, requestsResult] = await Promise.allSettled([
          apiFetch('/api/admin/stats'),
          apiFetch('/api/admin/requests'),
        ]);

        if (statsResult.status !== 'fulfilled') throw statsResult.reason;
        const statsResponse = statsResult.value;
        const statsJson = await statsResponse.json();
        if (!statsResponse.ok || statsJson.status !== 'success') {
          throw new Error(statsJson.message || 'No pudimos cargar el resumen.');
        }
        if (!cancelled) setStats({ ...emptyStats, ...statsJson.data });

        try {
          if (requestsResult.status !== 'fulfilled') throw requestsResult.reason;
          const requestsResponse = requestsResult.value;
          const requestsJson = await requestsResponse.json();
          if (!requestsResponse.ok || requestsJson.status !== 'success' || !Array.isArray(requestsJson.data)) {
            throw new Error(requestsJson.message || 'No pudimos cargar las solicitudes recientes.');
          }
          if (!cancelled) {
            setRequests(requestsJson.data);
            setRequestsError('');
          }
        } catch (requestsCause) {
          if (!cancelled) {
            setRequests([]);
            setRequestsError(requestsCause instanceof Error ? requestsCause.message : 'No pudimos cargar las solicitudes recientes.');
          }
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'No pudimos cargar el resumen.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [refreshKey]);

  const availableRate = percentage(stats.available, stats.total);
  const reservedRate = percentage(stats.reserved, stats.total);
  const recent = requests.slice(0, 5);
  const cities = [
    { name: 'Mendoza', total: stats.mendozaTotal, available: stats.mendozaAvailable },
    { name: 'Buenos Aires', total: stats.buenosAiresTotal, available: stats.buenosAiresAvailable },
  ];
  const types = [
    { label: 'Tradicionales', value: stats.tradicionalCount, icon: MapPin },
    { label: 'Pantallas LED', value: stats.ledCount, icon: Monitor },
    { label: 'LED móvil', value: stats.movilCount, icon: Radio },
  ];

  return (
    <DashboardShell>
      <DashboardPage className="space-y-8">
        <DashboardPageHeader title="Panel de control" description="Estado general del inventario OOH y actividad comercial de Grupo Comunicarte." eyebrow="Administración / Resumen" actions={<>
            <button type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-muted bg-white px-3.5 text-xs font-semibold text-content-muted transition hover:bg-surface-subtle disabled:opacity-50">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Actualizar
            </button>
            <Link to="/dashboard/soportes/new" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-emerald px-4 text-xs font-semibold text-white transition hover:bg-brand-emerald-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2">
              <Plus size={15} />Nuevo soporte
            </Link>
          </>} />

        {error && <ErrorState description={error} action={<button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="font-semibold underline underline-offset-2">Reintentar</button>} />}
        {loading ? <DashboardSkeleton /> : !error && <>
          <section aria-label="Indicadores principales" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard label="Inventario total" value={stats.total} detail={`${number(stats.plazaCount)} plazas con inventario`} icon={LayoutGrid} />
            <MetricCard label="Disponibles" value={stats.available} detail={`${availableRate}% del inventario activo`} icon={ArrowUpRight} accent="green" />
            <MetricCard label="Reservados" value={stats.reserved} detail={`${reservedRate}% de soportes`} icon={ArrowDownRight} accent="amber" />
            <MetricCard label="Caras disponibles" value={stats.availableFaces} detail={`${stats.totalFaces} caras configuradas`} icon={MapPin} accent="green" />
            <MetricCard label="Caras reservadas" value={stats.reservedFaces} detail={`${percentage(stats.reservedFaces, stats.totalFaces)}% de caras`} icon={ArrowDownRight} accent="amber" />
            <MetricCard label="Solicitudes" value={stats.totalRequests || requests.length} detail={requestsError ? 'Bandeja temporalmente no disponible' : `${number(stats.pendingRequests)} pendientes de gestión`} icon={FileText} accent="slate" />
          </section>

          <section aria-labelledby="operational-alerts" className="grid gap-3 sm:grid-cols-2">
            <h2 id="operational-alerts" className="sr-only">Alertas operativas</h2>
            <OperationalAlert
              title={`${number(stats.pendingRequests)} solicitudes pendientes`}
              description="Requieren seguimiento comercial."
              href="/dashboard/solicitudes"
              tone={stats.pendingRequests > 0 ? 'warning' : 'success'}
            />
            <OperationalAlert
              title={`${number(stats.inactive)} soportes archivados`}
              description="Revisá si alguno debe volver al inventario activo."
              href="/dashboard/soportes?estado=inactivos"
              tone={stats.inactive > 0 ? 'warning' : 'neutral'}
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,.85fr)]">
            <div className="rounded-xl border border-border-muted bg-white p-5 sm:p-6">
              <SectionHeading eyebrow="Distribución geográfica" title="Disponibilidad por plaza"
                action={<Link to="/dashboard/soportes" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-brand-emerald hover:text-brand-emerald-strong">Ver inventario <ArrowUpRight size={14}/></Link>} />
              <div className="mt-6 space-y-6">
                {cities.map((city) => {
                  const rate = percentage(city.available, city.total);
                  return <div key={city.name}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-blue-soft text-content-muted"><Building2 size={16}/></span><span className="text-sm font-semibold text-content-brand-muted">{city.name}</span></div>
                      <span className="text-xs tabular-nums text-content-muted">{number(city.total)} soportes</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="font-medium text-brand-emerald">{number(city.available)} disponibles</span>
                      <span className="text-content-muted">{number(Math.max(city.total - city.available, 0))} no disponibles</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-blue-soft" role="progressbar" aria-label={`Disponibilidad en ${city.name}`} aria-valuenow={rate} aria-valuemin={0} aria-valuemax={100}>
                      <div className="h-full rounded-full bg-brand-interaction transition-[width]" style={{ width: `${rate}%` }} />
                    </div>
                  </div>;
                })}
              </div>
              <div className="mt-7 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5">
                <div><p className="text-[11px] text-content-muted">Tasa de disponibilidad</p><p className="mt-1 text-xl font-semibold tabular-nums text-primary">{availableRate}%</p></div>
                <div><p className="text-[11px] text-content-muted">Tasa de ocupación</p><p className="mt-1 text-xl font-semibold tabular-nums text-primary">{reservedRate}%</p></div>
              </div>
            </div>

            <div className="rounded-xl border border-border-muted bg-white p-5 sm:p-6">
              <SectionHeading eyebrow="Accesos directos" title="Operaciones frecuentes" />
              <div className="mt-5 space-y-2">
                <Link to="/dashboard/soportes/new" className="group flex min-h-[66px] items-center gap-3 rounded-lg border border-border-muted p-3 transition hover:border-brand-emerald-border hover:bg-brand-emerald-surface-hover">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-green-light text-brand-emerald"><Plus size={19}/></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-content-brand-muted">Agregar soporte</span><span className="mt-0.5 block text-xs text-content-muted">Incorporar una nueva ubicación</span></span><ArrowUpRight size={16} className="text-content-muted transition group-hover:text-brand-emerald"/>
                </Link>
                <Link to="/dashboard/solicitudes" className="group flex min-h-[66px] items-center gap-3 rounded-lg border border-border-muted p-3 transition hover:border-brand-emerald-border hover:bg-brand-emerald-surface-hover">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-blue-soft text-slate-700"><FileText size={18}/></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-content-brand-muted">Revisar solicitudes</span><span className="mt-0.5 block text-xs text-content-muted">Gestionar consultas de Media Kit</span></span><ArrowUpRight size={16} className="text-content-muted transition group-hover:text-brand-emerald"/>
                </Link>
                <Link to="/dashboard/mediakits/nuevo" className="group flex min-h-[66px] items-center gap-3 rounded-lg border border-border-muted p-3 transition hover:border-brand-emerald-border hover:bg-brand-emerald-surface-hover">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-emerald-soft text-brand-emerald"><FilePlus2 size={18}/></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-content-brand-muted">Crear Media Kit</span><span className="mt-0.5 block text-xs text-content-muted">Preparar una propuesta comercial</span></span><ArrowUpRight size={16} className="text-content-muted transition group-hover:text-brand-emerald"/>
                </Link>
              </div>
              <div className="mt-5 flex items-center gap-2 rounded-lg bg-surface-subtle px-3 py-2.5 text-xs text-content-muted"><Activity size={15} className="text-content-muted"/>Datos del sistema en tiempo de consulta</div>
            </div>
          </section>

          <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="rounded-xl border border-border-muted bg-white p-5 sm:p-6">
              <SectionHeading eyebrow="Composición del catálogo" title="Inventario por tipología" />
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {types.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-lg bg-surface-subtle p-4">
                  <Icon size={17} className="text-content-muted"/>
                  <p className="mt-4 text-2xl font-semibold tabular-nums text-primary">{number(value)}</p>
                  <p className="mt-1 text-xs text-content-muted">{label}</p>
                </div>)}
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-border-muted bg-white">
              <div className="flex items-end justify-between gap-3 px-5 py-5 sm:px-6">
                <SectionHeading eyebrow="Actividad comercial" title="Solicitudes recientes" />
                <Link to="/dashboard/solicitudes" className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-semibold text-brand-emerald hover:text-brand-emerald-strong">Ver todas <ArrowUpRight size={14}/></Link>
              </div>
              {requestsError ? <div role="alert" className="mx-5 mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 sm:mx-6">
                <p className="font-semibold">No pudimos cargar las solicitudes recientes.</p>
                <p className="mt-1 text-xs">{requestsError}</p>
                <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="mt-3 min-h-11 rounded-lg border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-950 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2">Reintentar solicitudes</button>
              </div> : recent.length ? <div className="divide-y divide-border-faint">
                {recent.map((request) => <Link key={request.id || request.requestId || request.email || request.createdAt} to="/dashboard/solicitudes" className="flex min-h-[62px] items-center gap-3 px-5 py-3 transition hover:bg-surface-subtle sm:px-6">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-content-muted"><FileText size={16}/></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-content-brand-muted">{request.requesterName || request.name || 'Solicitud'}</span><span className="mt-0.5 block truncate text-xs text-content-muted">{request.requestId || request.email || 'Sin identificador'}</span></span>
                  <span className="shrink-0 text-[11px] text-content-muted">{formatDate(request.createdAt || request.created_at || request.date)}</span>
                </Link>)}
              </div> : <div className="px-5 pb-5 sm:px-6"><EmptyState title="No hay solicitudes recientes" description="Las nuevas solicitudes aparecerán aquí." action={<Link to="/dashboard/solicitudes" className="font-semibold text-content-brand-muted underline underline-offset-2">Ver solicitudes</Link>}/></div>}
            </div>
          </section>
          <p className="flex items-center gap-2 text-[11px] text-content-muted"><TrendingUp size={13}/>Resumen operativo · Grupo Comunicarte OOH</p>
        </>}
      </DashboardPage>
    </DashboardShell>
  );
}
