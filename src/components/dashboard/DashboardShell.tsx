import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Bell, ChevronRight, FilePlus2, FileText, Home, LogOut, MapPin, Menu, X, Building2, type LucideIcon } from 'lucide-react';
import { NavLink, useLocation, useNavigate, Link } from 'react-router-dom';
import { apiFetch } from '../../lib/api';

interface DashboardShellProps { children: ReactNode; }
interface DashboardNavItem { to: string; label: string; icon: LucideIcon; end?: boolean; count?: number; }
interface DashboardNavGroup { label: string; items: DashboardNavItem[]; }
const pageLabels: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard/soportes': 'Inventario',
  '/dashboard/soportes/new': 'Nuevo soporte',
  '/dashboard/solicitudes': 'Solicitudes Media Kits',
  '/dashboard/mediakits': 'Solicitudes Media Kits',
  '/dashboard/mediakits/nuevo': 'Crear Media Kit',
};

export function DashboardShell({ children }: DashboardShellProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [newLeadsCount, setNewLeadsCount] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/admin/session', { signal: controller.signal }).then((response) => setAuthChecked(response.ok))
      .catch((error: unknown) => { if (error instanceof DOMException && error.name === 'AbortError') return; setAuthChecked(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!authChecked) return;
    const controller = new AbortController();
    const loadNewLeadsCount = async () => {
      try {
        const response = await apiFetch('/api/admin/requests', { signal: controller.signal });
        if (!response.ok) return;
        const json = await response.json();
        if (json.status !== 'success' || !Array.isArray(json.data)) return;
        setNewLeadsCount(json.data.filter((lead: { status?: string }) => lead.status === 'nuevo' || lead.status === 'pending').length);
      } catch (error: unknown) { if (error instanceof DOMException && error.name === 'AbortError') return; /* El panel sigue operativo si no carga el contador. */ }
    };
    void loadNewLeadsCount();
    return () => controller.abort();
  }, [location.pathname, authChecked]);

  useEffect(() => { setMobileNavOpen(false); }, [location.pathname]);

  const currentPage = useMemo(() => {
    if (pageLabels[location.pathname]) return pageLabels[location.pathname];
    if (location.pathname.includes('/edit')) return 'Editar soporte';
    if (location.pathname.includes('/preview')) return 'Vista previa';
    if (location.pathname.includes('/reservation')) return 'Reserva';
    return 'Panel de administración';
  }, [location.pathname]);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2 ${isActive ? 'bg-brand-emerald-soft text-brand-emerald' : 'text-content-brand-muted hover:bg-surface hover:text-primary'}`;

  const handleLogout = () => {
    void apiFetch('/api/admin/logout', { method: 'POST' }).finally(() => navigate('/login'));
  };

  const navGroups: DashboardNavGroup[] = [
    { label: 'PRINCIPAL', items: [
      { to: '/dashboard', label: 'Dashboard', icon: Home, end: true },
      { to: '/dashboard/soportes', label: 'Inventario', icon: MapPin },
      { to: '/dashboard/solicitudes', label: 'Solicitudes Media Kits', icon: FileText, count: newLeadsCount },
    ]},
    { label: 'GESTIÓN', items: [
      { to: '/dashboard/mediakits/nuevo', label: 'Crear Media Kit', icon: FilePlus2 },
    ]},
  ];

  if (!authChecked) return <div className="flex min-h-screen items-center justify-center bg-surface-subtle text-sm text-muted-foreground" role="status" aria-live="polite" aria-busy="true">Validando sesión…</div>;

  return (
    <div className="min-h-screen bg-surface-subtle font-sans text-primary">
      {mobileNavOpen && <button type="button" aria-label="Cerrar menú" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-30 bg-primary/40 md:hidden" />}
      <div className="min-h-screen md:flex">
        <aside aria-label="Navegación de administración" className={`${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border-muted bg-brand-blue-soft px-3 py-5 transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0`}>
          <div className="flex min-h-11 items-center gap-2.5 px-1.5 pb-4">
            <Link to="/dashboard" aria-label="Grupo Comunicarte, inicio del panel" className="inline-flex min-h-11 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966]">
              <img src="/brand/brand-dark.webp" alt="Grupo Comunicarte" className="h-7 w-auto max-w-[164px] object-contain" />
            </Link>
            <button type="button" aria-label="Cerrar menú" onClick={() => setMobileNavOpen(false)} className="ml-auto grid min-h-11 min-w-11 place-items-center rounded-md text-slate-500 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] md:hidden"><X size={18}/></button>
          </div>
          <div className="flex items-center gap-2.5 px-1.5 py-2">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dce8ef] text-sm font-semibold text-[#173B57]">GC</span>
            <div className="min-w-0"><p className="truncate text-[13px] font-medium text-[#173B57]">Administración</p><p className="mt-0.5 text-[11px] text-[#40586b]">Grupo Comunicarte OOH</p></div>
          </div>
          <nav aria-label="Navegación principal" className="mt-3 space-y-3">
            {navGroups.map((group) => <section key={group.label}>
              <h2 className="px-2.5 pb-1 pt-3 text-[10px] font-semibold tracking-[.12em] text-content-muted">{group.label}</h2>
              <div className="space-y-0.5">{group.items.map(({ to, label, icon: Icon, end, count }) => <NavLink key={to} to={to} end={end} className={navClass}>
                {({ isActive }) => <><Icon size={20} strokeWidth={1.7} className={isActive ? 'text-brand-emerald' : 'text-content-subtle'}/><span className="min-w-0 flex-1">{label}</span>{count ? <span className="rounded-full bg-brand-emerald-soft px-2 py-0.5 text-[10px] font-semibold text-brand-emerald">{count}</span> : null}</>}
              </NavLink>)}</div>
            </section>)}
          </nav>
          <div className="mt-auto space-y-1 border-t border-[#dce4e9] pt-4">
            <Link to="/inventario" className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-[#40586b] transition hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] focus-visible:ring-offset-2"><Building2 size={19} strokeWidth={1.7} className="text-[#527084]"/><span className="flex-1">Inventario público</span><ChevronRight size={15} className="text-slate-400"/></Link>
            <button type="button" onClick={handleLogout} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[#40586b] transition hover:bg-white/70 hover:text-[#173B57] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] focus-visible:ring-offset-2"><LogOut size={19} strokeWidth={1.7} className="text-[#527084]"/>Cerrar sesión</button>
            <div className="mt-3 flex items-center gap-2.5 rounded-lg bg-[#eaf0f5] p-3"><Building2 size={18} className="shrink-0 text-[#40586b]" aria-hidden="true" /><div><p className="text-[11px] font-medium text-[#40586b]">Panel de administración</p><p className="mt-0.5 text-[11px] text-[#40586b]">Grupo Comunicarte</p></div></div>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-border-muted bg-surface px-4 sm:px-7">
            <div className="flex min-w-0 items-center gap-3"><button type="button" onClick={() => setMobileNavOpen(true)} aria-label="Abrir menú" className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-[#40586b] hover:bg-[#f0f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] md:hidden"><Menu size={19}/></button><div className="min-w-0 md:hidden"><p className="truncate text-sm font-semibold">{currentPage}</p></div><div className="hidden text-xs text-[#40586b] md:block">{currentPage}</div></div>
            <div className="flex items-center gap-4"><Link to="/dashboard/solicitudes" className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-[#40586b] transition hover:bg-[#f0f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] focus-visible:ring-offset-2" title={`${newLeadsCount} solicitudes nuevas`} aria-label={`${newLeadsCount} solicitudes nuevas`}><Bell size={20} strokeWidth={1.7}/>{newLeadsCount > 0 && <i className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#009966]"/>}</Link><span className="hidden h-7 w-px bg-[#E1E9E3] sm:block"/><span className="hidden text-xs font-medium text-[#40586b] sm:block">Grupo Comunicarte</span></div>
          </header>
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-7 sm:py-6 lg:px-7">{children}</main>
        </div>
      </div>
    </div>
  );
}
