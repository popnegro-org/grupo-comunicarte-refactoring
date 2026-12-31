import { LoaderCircle } from 'lucide-react';

export function RouteLoading() {
  return (
    <div className="page-container flex min-h-[55svh] flex-col items-center justify-center py-16" role="status" aria-live="polite" aria-busy="true">
      <LoaderCircle className="h-7 w-7 animate-spin text-brand-emerald" aria-hidden="true" />
      <p className="mt-4 text-sm font-semibold text-gray-800">Cargando página</p>
      <p className="mt-1 text-xs text-gray-600">Estamos preparando el contenido.</p>
    </div>
  );
}
