import { ReactNode, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const previousLocationRef = useRef(location.pathname);

  useEffect(() => {
    if (previousLocationRef.current === location.pathname) return;
    previousLocationRef.current = location.pathname;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [location.pathname]);

  const footerLinks = [
    { name: 'Inicio', path: '/' },
    { name: 'Inventario', path: '/inventario' },
    { name: 'Soportes', path: '/soportes' },
    { name: 'Soluciones', path: '/soluciones' },
    { name: 'Nosotros', path: '/nosotros' },
    { name: 'Novedades', path: '/novedades' },
    { name: 'Contacto', path: '/contacto' },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-lg"
      >
        Saltar al contenido
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-grow flex flex-col outline-none">{children}</main>
      <footer id="site-footer" className="mt-auto border-t border-primary/80 bg-primary text-primary-foreground">
        <div className="page-container py-12 md:py-16">
          <div className="flex flex-col md:flex-row justify-between items-start gap-10">
            <div className="max-w-sm"><img src="/brand/brand-light.svg" alt="Grupo Comunicarte" className="w-[200px]" /><p className="mt-4 max-w-xs text-sm leading-6 text-primary-foreground/65">Publicidad en vía pública, pantallas LED y formatos móviles para conectar marcas con audiencias en movimiento.</p></div>
            <nav className="flex flex-wrap gap-x-8 gap-y-3 content-start" aria-label="Navegación del pie de página">
              {footerLinks.map(link => <Link key={link.path} to={link.path} className="text-sm font-medium text-primary-foreground/65 transition-colors hover:text-primary-foreground">{link.name}</Link>)}
            </nav>
          </div>
          <div className="mt-10 flex flex-col gap-3 border-t border-primary-foreground/10 pt-6 text-xs text-primary-foreground/65 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1 sm:flex-row sm:gap-5"><span>© 2026 Grupo Comunicarte</span><span>9 de Julio 891 · Godoy Cruz, Mendoza</span></div>
            <span><a href="https://wa.me/5492616706710" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-primary-foreground">Powered by SmartWeb</a></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
