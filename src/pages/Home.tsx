import { Link, useNavigate } from 'react-router-dom';
import { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, MoveRight, RefreshCw, Target, TrendingUp, Users } from 'lucide-react';
import { useInventory } from '../hooks/useInventory';
import { InventoryItem } from '../types';
import { SupportCard } from '../components/inventory/SupportCard';
import { PublicPageCTA } from '../components/layout/PublicPageCTA';

export default function Home() {
  const navigate = useNavigate();
  const featuredCarouselRef = useRef<HTMLDivElement>(null);
  const { items: inventoryItems, loading: inventoryLoading, error: inventoryError, refetch: retryInventory } = useInventory();
  const allItems: InventoryItem[] = inventoryItems;
  const featuredItems = allItems.filter(item => item.isFeatured).slice(0, 9);

  const scrollFeatured = (direction: 'prev' | 'next') => {
    const container = featuredCarouselRef.current;
    if (!container) return;
    const firstCard = container.querySelector<HTMLElement>('[data-featured-card]');
    const amount = firstCard ? firstCard.offsetWidth + 20 : container.clientWidth * 0.82;
    container.scrollBy({ left: direction === 'next' ? amount : -amount, behavior: 'smooth' });
  };

  const pillars = [
    { number: '01', title: 'Ubicaciones estratégicas', description: 'Seleccionamos espacios por visibilidad, circulación y contexto para que cada contacto tenga valor.', icon: Target },
    { number: '02', title: 'Tecnología y formatos', description: 'Integramos soportes tradicionales y soluciones digitales para construir un mix de vía pública flexible.', icon: TrendingUp },
    { number: '03', title: 'Acompañamiento profesional', description: 'Trabajamos junto a marcas y agencias para convertir objetivos de comunicación en campañas concretas.', icon: Users },
  ];

  return (
    <div className="flex w-full flex-col">
      {/* Hero */}
      <section className="relative flex min-h-[620px] w-full items-center overflow-hidden rounded-b-[32px] bg-primary border-b border-white/10 sm:min-h-[680px] lg:min-h-[calc(100svh-5rem)]">
        <div className="absolute inset-0 z-0">
          <img src="/images/home.webp" alt="Vía Pública" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-primary/55" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_45%,rgba(0,200,133,0.16),transparent_32%)]" />
        </div>

        <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-3xl text-center text-white">
            <div className="mb-5 inline-flex items-center gap-3 text-brand-green">
              <span className="h-px w-10 bg-brand-green" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.16em]">Medios que conectan</span>
            </div>
            <h1 className="mx-auto mb-4 max-w-2xl text-[2rem] font-bold leading-[1.12] tracking-[-0.03em] sm:text-5xl md:text-5xl">
              Publicidad exterior en Mendoza y Buenos Aires.
            </h1>
            <p className="mx-auto max-w-lg text-base leading-7 text-white/90 md:text-lg md:leading-7">
              Soportes tradicionales, pantallas LED y LED móvil. Consultá ubicaciones y disponibilidad.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link to="/inventario" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-emerald px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-emerald-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                Explorar inventario <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/contacto" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/70 bg-transparent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                Hablar con ventas
              </Link>
            </div>
          </div>


        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 border-t border-border-muted bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8">
            <h2 className="text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-700 sm:text-xs">
              Inventario de publicidad exterior
            </h2>
          </div>
        </div>
      </section>

      {(inventoryError || inventoryLoading) && (
        <div className="border-b border-gray-100 bg-white px-4 py-3 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {inventoryLoading && !inventoryError && (
              <p className="text-sm text-gray-700">Cargando inventario…</p>
            )}
            {inventoryError && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-gray-700">No pudimos cargar el inventario en este momento. Probá nuevamente en unos instantes.</p>
                <button type="button" onClick={() => void retryInventory()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-800 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction">
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reintentar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Plazas disponibles */}
      <section id="plazas" className="border-b border-border-subtle bg-surface px-4 py-14 sm:px-6 md:py-18 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="grid md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
              <div className="relative min-h-[280px] overflow-hidden bg-gray-100 md:min-h-[400px]">
                <img src="/images/soportes-tradicionales-mendoza.webp" alt="Soportes publicitarios en Mendoza" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-black/10" />
                <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-800">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Mendoza y Buenos Aires
                </div>
              </div>

              <div className="flex flex-col justify-center p-7 sm:p-9 md:p-11 lg:p-12">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-800">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-gray-700">Plazas disponibles</span>
                </div>
                <h2 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight text-gray-950 md:text-4xl">Elegí dónde querés estar</h2>
                <p className="mt-3 max-w-xl text-base leading-7 text-gray-700 md:text-lg md:leading-7">
                  Consultá los soportes publicados en cada plaza y revisá su ubicación, formato y disponibilidad.
                </p>
                <div className="mt-7 grid gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                  <button onClick={() => navigate('/inventario?plaza=mendoza')} className="group flex items-center justify-between gap-4 rounded-xl border border-gray-200 px-4 py-3.5 text-left transition-colors hover:border-gray-900 hover:bg-gray-50">
                    <span><span className="block text-base font-semibold text-gray-950">Mendoza</span><span className="mt-1 block text-xs leading-5 text-gray-700">{allItems.filter(item => item.ciudad === 'mendoza').length} soportes publicados</span></span>
                    <MoveRight className="h-4 w-4 shrink-0 text-gray-700 transition-transform group-hover:translate-x-1 group-hover:text-gray-950" aria-hidden="true" />
                  </button>
                  <button onClick={() => navigate('/inventario?plaza=buenos-aires')} className="group flex items-center justify-between gap-4 rounded-xl border border-gray-200 px-4 py-3.5 text-left transition-colors hover:border-gray-900 hover:bg-gray-50">
                    <span><span className="block text-base font-semibold text-gray-950">Buenos Aires</span><span className="mt-1 block text-xs leading-5 text-gray-700">{allItems.filter(item => item.ciudad === 'buenos-aires').length} soportes publicados</span></span>
                    <MoveRight className="h-4 w-4 shrink-0 text-gray-700 transition-transform group-hover:translate-x-1 group-hover:text-gray-950" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Soportes destacados */}
      {featuredItems.length > 0 && (
        <section className="border-b border-border-subtle bg-background py-14 md:py-18">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <div className="mb-3 flex items-center gap-3">
                  <span className="h-px w-8 bg-gray-900" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gray-700">Inventario seleccionado</span>
                </div>
                <h2 className="text-3xl font-semibold leading-tight tracking-tight text-gray-950 md:text-4xl">Soportes destacados</h2>
                <p className="mt-2.5 max-w-xl text-base leading-7 text-gray-700 md:text-lg md:leading-7">Una selección de ubicaciones con información real de disponibilidad, formato y características.</p>
              </div>
              <div className="flex items-center justify-between gap-3 md:shrink-0">
                <Link to="/inventario" className="hidden items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-gray-700 hover:text-gray-950 sm:inline-flex">Ver inventario completo <MoveRight className="h-4 w-4" /></Link>
                <div className="flex items-center gap-2" aria-label="Controles de soportes destacados">
                  <button type="button" onClick={() => scrollFeatured('prev')} aria-label="Soportes anteriores" className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-700 transition-colors hover:border-gray-950 hover:text-gray-950 focus:outline-none focus:ring-2 focus:ring-gray-950/15"><ChevronLeft className="h-4 w-4" /></button>
                  <button type="button" onClick={() => scrollFeatured('next')} aria-label="Soportes siguientes" className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-700 transition-colors hover:border-gray-950 hover:text-gray-950 focus:outline-none focus:ring-2 focus:ring-gray-950/15"><ChevronRight className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          </div>

          <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
            <div ref={featuredCarouselRef} className="flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ touchAction: 'pan-x' }} aria-label="Carrusel de soportes destacados">
              {featuredItems.map((item) => (
                <div key={item.canonical_id} data-featured-card className="w-[calc(100vw-2rem)] max-w-[390px] flex-none snap-start sm:w-[min(390px,68vw)] lg:w-[380px]"><SupportCard item={item} variant="showcase" /></div>
              ))}
            </div>
          </div>

          <div className="mx-auto mt-2 flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <p className="text-[11px] font-medium leading-5 text-gray-700">Deslizá horizontalmente para explorar</p>
            <Link to="/inventario" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-700 sm:hidden">Ver todo <MoveRight className="h-4 w-4" /></Link>
          </div>
        </section>
      )}

      {/* Nosotros */}
      <section className="border-b border-border-subtle bg-surface py-14 md:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <div className="mb-3 flex items-center gap-3"><span className="h-px w-8 bg-gray-900" /><span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gray-700">Nosotros</span></div>
              <h2 className="max-w-lg text-3xl font-semibold leading-[1.08] tracking-tight text-gray-950 md:text-4xl">Una mirada estratégica sobre la vía pública.</h2>
              <p className="mt-4 max-w-lg text-base leading-7 text-gray-700 md:text-lg md:leading-7">Conectamos marcas con audiencias en movimiento a través de ubicaciones relevantes, tecnología y acompañamiento profesional.</p>
              <Link to="/nosotros" className="mt-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-gray-800 hover:text-gray-950">Conocé más sobre nosotros <MoveRight className="h-4 w-4" /></Link>
            </div>

            <div className="divide-y divide-gray-200 border-y border-gray-200">
              {pillars.map(({ number, title, description, icon: Icon }) => (
                <article key={number} className="grid gap-4 py-7 first:pt-7 sm:grid-cols-[56px_1fr] sm:gap-6 md:py-8">
                  <div className="flex items-center gap-3 sm:block">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-950 text-white"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                    <span className="text-[11px] font-bold tracking-[0.16em] text-gray-700 sm:mt-3 sm:block">{number}</span>
                  </div>
                  <div><h3 className="text-xl font-semibold tracking-tight text-gray-950 md:text-2xl">{title}</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-gray-700 md:text-base md:leading-7">{description}</p></div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Casos de éxito */}
      <section className="border-b border-border-subtle bg-surface py-16 md:py-20" aria-labelledby="success-cases-title">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
            <div>
              <div className="mb-3 flex items-center gap-3"><span className="h-px w-8 bg-gray-900" /><span className="text-[11px] font-bold uppercase tracking-[0.16em] text-gray-700">Experiencias de marca</span></div>
              <h2 id="success-cases-title" className="text-3xl font-semibold leading-tight tracking-tight text-gray-950 md:text-4xl">Casos de éxito</h2>
            </div>
            <p className="max-w-2xl text-base leading-7 text-gray-700 md:text-lg md:leading-7">Cada campaña empieza por entender el objetivo, la audiencia y el contexto de cada plaza. Muy pronto vas a poder conocer aquí proyectos, marcas y resultados desarrollados junto a nuestros anunciantes.</p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <article className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
              <div className="relative aspect-[16/9] overflow-hidden">
                <div className="grid h-full grid-cols-3 grid-rows-2 gap-1">
                <img src="https://media.grupocomunicarte.com.ar/soporte/bue-trad-01/gallery/1788154524645-2d8b758553e8.png" alt="Soporte tradicional de Buenos Aires 01" className="col-span-1 row-span-2 h-full w-full object-cover" loading="lazy" decoding="async" />
                <img src="https://media.grupocomunicarte.com.ar/soporte/bue-trad-03/gallery/1788443290617-08f4ed02bacb.webp" alt="Soporte tradicional de Buenos Aires 03" className="h-full w-full object-cover" loading="lazy" decoding="async" />
                <img src="https://media.grupocomunicarte.com.ar/soporte/bue-trad-05/gallery/1788443162019-b79af1e0a339.webp" alt="Soporte tradicional de Buenos Aires 05" className="h-full w-full object-cover" loading="lazy" decoding="async" />
                <img src="https://media.grupocomunicarte.com.ar/soporte/bue-trad-07/gallery/1788443361920-04ae71e3b025.webp" alt="Soporte tradicional de Buenos Aires 07" className="h-full w-full object-cover" loading="lazy" decoding="async" />
                <img src="https://media.grupocomunicarte.com.ar/soporte/bue-trad-09/gallery/1788436956282-39c7ee50b168.webp" alt="Soporte tradicional de Buenos Aires 09" className="h-full w-full object-cover" loading="lazy" decoding="async" />
              </div>
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-800">OOH · Buenos Aires</span>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-semibold tracking-tight text-gray-950">Presencia en la vía pública</h3>
                <p className="mt-2 text-sm leading-6 text-gray-700">Un espacio para que las marcas formen parte del recorrido cotidiano de la ciudad.</p>
              </div>
            </article>
            <article className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
              <div className="relative aspect-[16/9] overflow-hidden">
                <img src="/images/pantallas-led-mendoza.webp" alt="Pantalla LED de publicidad exterior en Mendoza" className="h-full w-full object-cover" loading="lazy" />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-800">DOOH · Mendoza</span>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-semibold tracking-tight text-gray-950">Comunicación digital en movimiento</h3>
                <p className="mt-2 text-sm leading-6 text-gray-700">Formatos dinámicos para acercar mensajes a las audiencias en espacios urbanos.</p>
              </div>
            </article>
          </div>
          <p className="mt-4 text-xs leading-5 text-gray-600">Las imágenes ilustran formatos y ubicaciones disponibles; no representan campañas de anunciantes ni resultados medidos.</p>
          <div className="mt-7">
            <Link to="/contacto" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-gray-800 hover:text-gray-950">Desarrollá tu próxima campaña <MoveRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>
      <PublicPageCTA />
    </div>
  );
}
