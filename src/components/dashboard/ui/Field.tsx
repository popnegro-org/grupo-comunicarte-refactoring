import type { ReactNode } from 'react';
import { Input } from './Input';

export const labelClass = 'text-field-label';
export const sectionClass = 'rounded-xl border border-border-muted bg-surface p-4';
export const inputClass = 'h-10 w-full rounded-lg border border-border-muted bg-surface px-3.5 text-sm text-foreground placeholder:text-placeholder focus:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/20 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-content-muted';
export const textareaClass = 'w-full rounded-lg border border-border-muted bg-surface px-3 py-2 text-sm text-foreground placeholder:text-placeholder outline-none transition focus:border-brand-interaction focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-interaction/20';

type FieldProps = {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  readOnly?: boolean;
  id?: string;
};

const fieldId = (label: string) =>
  `field-${label.toLowerCase().replace(/[^a-z0-9áéíóúüñ]+/gi, '-').replace(/^-|-$/g, '')}`;

export function Field({ label, value, onChange, type = 'text', placeholder, readOnly = false, id }: FieldProps) {
  const inputId = id || fieldId(label);
  return (
    <div>
      <label htmlFor={inputId} className={labelClass}>{label}</label>
      <Input
        id={inputId}
        readOnly={readOnly}
        min={type === 'number' ? '0' : undefined}
        inputMode={type === 'number' ? 'decimal' : undefined}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={readOnly ? 'bg-gray-50 text-gray-500' : undefined}
      />
    </div>
  );
}

export function Textarea({ label, value, onChange, placeholder, maxLength, className, id }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; maxLength?: number; className?: string; id?: string;
}) {
  const textareaId = id || fieldId(label);
  return (
    <div>
      <label htmlFor={textareaId} className={labelClass}>{label}</label>
      <textarea id={textareaId} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={maxLength}
    className={`mt-0.5 ${textareaClass} ${className || ''}`} />
    </div>
  );
}

export function BadgeField({ label, value }: { label: string; value: string | number }) {
  if (value === '' || value == null) return null;
  return (
    <span className="inline-flex items-center rounded-md border border-border-muted bg-surface-subtle px-2 py-1 text-[11px] font-semibold text-content-brand-muted">
      <span className="mr-1 text-content-muted">{label}</span>{value}
    </span>
  );
}

export function SectionHeader({ eyebrow, title, action }: { eyebrow: string; title: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div><div className={labelClass}>{eyebrow}</div><h2 className="mt-0.5 text-base font-semibold text-primary">{title}</h2></div>
      {action}
    </div>
  );
}
