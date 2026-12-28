import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PublicPageCTA({ primaryLabel = 'Hablar con ventas' }: { primaryLabel?: string }) {
  return (
    <section className="bg-white px-4 py-10 sm:px-6 md:py-14 lg:px-8" aria-labelledby="public-page-cta-title">
      <div className="page-container">
        <div className="flex flex-col gap-6 rounded-2xl border border-hero-border bg-hero-background p-6 text-primary-foreground shadow-sm sm:p-8 md:flex-row md:items-center md:justify-between md:gap-10 md:p-10">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-hero-accent">¿Planificando una campaña?</p>
            <h2 id="public-page-cta-title" className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-primary-foreground md:text-3xl">Conversemos sobre tu próxima propuesta.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-primary-foreground/85 md:text-base">Revisemos juntos formatos, ubicaciones y disponibilidad para encontrar la solución adecuada para tu marca.</p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Link to="/contacto" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-emerald px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-emerald-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground">
              {primaryLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/inventario" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/35 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-white/60 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Explorar inventario
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
