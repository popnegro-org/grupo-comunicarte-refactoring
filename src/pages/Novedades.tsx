import { Link } from 'react-router-dom';
import { InteriorHero } from '../components/layout/InteriorHero';
import { buttonStyles } from '../components/ui/Button';

export default function Novedades() {
  return (
    <div className="flex w-full flex-1 flex-col bg-white">
      <InteriorHero
        eyebrow="Grupo Comunicarte · Actualizaciones"
        title="Novedades"
        description="Información y actualizaciones sobre los servicios y soportes de publicidad exterior de Grupo Comunicarte."
        compact
      />
      <section className="page-container flex flex-1 items-start py-10 md:py-14">
        <div className="w-full rounded-xl border border-gray-200 bg-gray-50 p-6 md:p-8">
          <h2 className="text-lg font-semibold text-gray-950">No hay novedades publicadas.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-700">
            Cuando haya información nueva, estará disponible en esta sección.
          </p>
          <Link to="/contacto" className={buttonStyles({ variant: 'outline', className: 'mt-5' })}>
            Contacto comercial
          </Link>
        </div>
      </section>
    </div>
  );
}
