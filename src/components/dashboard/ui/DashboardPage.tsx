import type { ReactNode } from 'react';

export function DashboardPage({ children, narrow = false, className = '' }: { children: ReactNode; narrow?: boolean; className?: string }) {
  return <div className={`mx-auto w-full ${narrow ? 'max-w-5xl' : 'max-w-[1440px]'} space-y-6 pb-10 ${className}`}>{children}</div>;
}

interface DashboardPageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
  children?: ReactNode;
}

export function DashboardPageHeader({ title, description, eyebrow, actions, children }: DashboardPageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-border-muted pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-eyebrow text-brand-emerald">{eyebrow}</p>}
        <h1 className="text-page-title text-primary">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-content-muted">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
