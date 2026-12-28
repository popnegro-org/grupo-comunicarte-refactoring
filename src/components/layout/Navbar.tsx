import { Layers, Menu, Search, User, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useSelection } from '../../context/SelectionContext';
import { cn } from '../../lib/utils';
import { SearchModal } from './SearchModal';
import { MobileMenu } from './MobileMenu';
import { MediakitPanel } from '../map/MediakitPanel';
import { useInventory } from '../../hooks/useInventory';
import { useEffect, useState } from 'react';

const links = [
  ['Inventario', '/inventario'],
  ['Soportes', '/soportes'],
  ['Soluciones', '/soluciones'],
  ['Nosotros', '/nosotros'],
] as const;

export function Navbar() {
  const location = useLocation();
  const { selectedCount, getSelectedItems } = useSelection();
  const { items } = useInventory();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mediakitOpen, setMediakitOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        setMobileOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const selectedItems = getSelectedItems(items);
  useEffect(() => {
    setMediakitOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  const isActive = (path: string) => location.pathname === path;
  const isInventoryRoute = location.pathname === '/inventario';
  const isMediaKitRoute = location.pathname === '/mediakits' || location.pathname === '/media-kit';

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-surface/95 backdrop-blur-md">
        <div className="page-container flex h-20 items-center justify-between gap-3">
          <Link to="/" className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-4" aria-label="Grupo Comunicarte, inicio">
            <img src="/brand/brand-dark.webp" alt="Grupo Comunicarte" className="h-8 w-auto max-w-[190px] object-contain" />
          </Link>

          <nav className="hidden items-center gap-1 xl:flex" aria-label="Navegación principal">
            {links.map(([name, path]) => (
              <Link
                key={path}
                to={path}
                aria-current={isActive(path) ? 'page' : undefined}
                className={cn(
                  'whitespace-nowrap rounded-lg px-3 py-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction focus-visible:ring-offset-2',
                  isActive(path) && 'bg-brand-green-light font-semibold text-brand-emerald-hover'
                )}
              >
                {name}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 xl:flex">
            {!isInventoryRoute && <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2"
              aria-label="Buscar soportes"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>}

            <button
              type="button"
              onClick={() => setMediakitOpen(true)}
              className="relative flex h-11 items-center gap-2 rounded-lg border border-zinc-200 px-3 text-sm font-semibold text-zinc-800 transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2"
              aria-label={selectedCount > 0 ? `Abrir Media Kit, ${selectedCount} ${selectedCount === 1 ? 'soporte seleccionado' : 'soportes seleccionados'}` : 'Abrir Media Kit'}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Media Kit</span>
              {selectedCount > 0 && (
                <span aria-live="polite" className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#007D54] px-1 text-[10px] font-bold text-white">
                  {selectedCount}
                </span>
              )}
            </button>

            <Link
              to="/contacto"
              className={cn('flex h-11 items-center whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2', isMediaKitRoute ? 'border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50' : 'bg-[#007D54] text-white hover:bg-[#006B49]')}
            >
              Solicitar propuesta
            </Link>

            <Link
              to="/login"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2"
              aria-label="Iniciar sesión"
            >
              <User className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex items-center gap-2 xl:hidden">
            <button
              type="button"
              onClick={() => setMediakitOpen(true)}
              className="relative flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-200 px-3 text-xs font-semibold text-zinc-800 transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2"
              aria-label={selectedCount > 0 ? `Abrir Media Kit, ${selectedCount} ${selectedCount === 1 ? 'soporte seleccionado' : 'soportes seleccionados'}` : 'Abrir Media Kit'}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span aria-live="polite">Media Kit ({selectedCount})</span>
            </button>
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-200 text-zinc-800 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2"
              onClick={() => setMobileOpen(value => !value)}
              aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
            >
              {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onSearch={() => {
          setMobileOpen(false);
          setSearchOpen(true);
        }}
      />

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      {mediakitOpen && <MediakitPanel selectedItems={selectedItems} onClose={() => setMediakitOpen(false)} />}
    </>
  );
}
