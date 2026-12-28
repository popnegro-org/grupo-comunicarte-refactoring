import React, { forwardRef } from 'react';
import { cn } from './cn';

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded-lg border border-border-muted bg-surface px-3.5 text-sm text-foreground placeholder:text-placeholder focus:border-brand-interaction focus:outline-none focus:ring-2 focus:ring-brand-interaction/20 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-content-muted',
        className,
      )}
      {...props}
    />
  );
});
