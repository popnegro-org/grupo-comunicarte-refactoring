import { ReactNode } from 'react';

interface InteriorHeroProps {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  align?: 'left' | 'center';
  actions?: ReactNode;
  imageSrc?: string;
  imageAlt?: string;
  compact?: boolean;
  tone?: 'light' | 'dark';
}

export function InteriorHero({
  eyebrow,
  title,
  description,
  align = 'left',
  actions,
  imageSrc,
  imageAlt = '',
  compact = false,
  tone = 'light',
}: InteriorHeroProps) {
  const centered = align === 'center';
  const dark = tone === 'dark';
  const spacing = compact ? 'py-8 md:py-10' : 'py-10 md:py-14 lg:py-16';
  const columns = imageSrc ? 'lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.72fr)]' : 'lg:grid-cols-[minmax(0,1fr)_auto]';

  return (
    <header className={'relative isolate overflow-hidden border-b ' + (dark
      ? 'border-hero-border bg-hero-background text-primary-foreground'
      : 'border-border bg-surface text-foreground')}>
      {dark && (
        <>
          <div className="pointer-events-none absolute -right-32 -top-56 h-[34rem] w-[34rem] rounded-full border-[5rem] border-hero-surface/70" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_48%,rgba(0,153,102,0.12),transparent_48%)]" aria-hidden="true" />
        </>
      )}
      <div className={'page-container relative grid items-center gap-7 ' + spacing + ' ' + columns}>
        <div className={centered ? 'max-w-3xl text-center lg:mx-auto' : 'max-w-3xl'}>
          <div className={'mb-1 flex items-center gap-3 ' + (centered ? 'justify-center' : '')}>
            <span className={'h-px w-8 ' + (dark ? 'bg-brand-interaction' : 'bg-brand-interaction')} />
            <p className={'text-eyebrow ' + (dark ? 'text-hero-accent' : 'text-brand-emerald-hover')}>{eyebrow}</p>
          </div>
          <h1 className={'text-page-title mt-3 ' + (dark ? 'text-primary-foreground' : 'text-foreground')}>{title}</h1>
          {description && <p className={'text-body mt-4 max-w-2xl ' + (dark ? 'text-primary-foreground/85' : 'text-muted-foreground') + ' ' + (centered ? 'mx-auto' : '')}>{description}</p>}
          {actions && <div className={'mt-6 flex flex-wrap gap-2 ' + (centered ? 'lg:justify-center' : '')}>{actions}</div>}
        </div>
        {imageSrc && (
          <div className={'relative hidden overflow-hidden rounded-xl border lg:block ' + (dark
            ? 'border-primary-foreground/15 bg-hero-surface shadow-[0_24px_64px_rgba(0,0,0,0.28)]'
            : 'border-border bg-secondary')}>
            <img src={imageSrc} alt={imageAlt} className="aspect-[5/3] w-full object-cover" loading="eager" />
            {dark && <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-hero-background/20 via-transparent to-brand-interaction/10" aria-hidden="true" />}
          </div>
        )}
      </div>
    </header>
  );
}
