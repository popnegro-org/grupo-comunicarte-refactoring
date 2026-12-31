import React from 'react';
import { cn } from './cn';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info';

export function Badge({ variant = 'default', className, ...props }: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none',
        {
          default: 'border-border-muted bg-surface-subtle text-content-brand-muted',
          success: 'border-brand-emerald-border bg-brand-emerald-soft text-brand-emerald-strong',
          warning: 'border-brand-amber-border bg-brand-amber-soft text-brand-amber-strong',
          danger: 'border-red-200 bg-red-50 text-red-700',
          info: 'border-gray-200 bg-white text-gray-700',
        }[variant],
        className,
      )}
      {...props}
    />
  );
}
