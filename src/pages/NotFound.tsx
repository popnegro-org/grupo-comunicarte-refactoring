import { ArrowLeft, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonStyles } from '../components/ui/Button';

export default function NotFound() {
  return (
    <section className="page-container flex min-h-[65svh] flex-col items-center justify-center py-16 text-center" aria-labelledby="not-found-title">
      <p className="text-eyebrow">Error 404</p>
      <h1 id="not-found-title" className="mt-3 max-w-2xl text-page-title text-primary">No encontramos esta página.</h1>
      <p className="mt-4 max-w-lg text-sm leading-6 text-gray-700">
        Es posible que el enlace haya cambiado o que la dirección esté escrita incorrectamente.
        Podés volver al inicio o explorar los soportes disponibles.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className={buttonStyles({ variant: 'outline' })}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver al inicio
        </Link>
        <Link to="/inventario" className={buttonStyles()}>
          <Search className="h-4 w-4" aria-hidden="true" /> Explorar inventario
        </Link>
      </div>
    </section>
  );
}
