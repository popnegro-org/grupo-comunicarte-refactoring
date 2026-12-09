import { ArrowRight, CalendarDays, MapPin, MonitorPlay, PanelsTopLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonStyles } from '../components/ui/Button';
import { InteriorHero } from '../components/layout/InteriorHero';

const articles = [
  {
    id: 'planificacion-ooh',
    category: 'Planificación de campaña',
    title: 'Cómo planificar una campaña de publicidad exterior',
    excerpt: 'Antes de elegir un soporte, conviene definir el objetivo de comunicación, las zonas de interés y el público al que se quiere llegar.',
    detail: 'Una buena planificación comienza por el objetivo. A partir de allí se comparan ubicaciones, formatos y características de cada soporte para construir una propuesta coherente.',
    icon: MapPin,
    link: '/inventario',
    linkLabel: 'Explorar inventario',
  },
  {
    id: 'formatos-dooh',
    category: 'Formatos y tecnología',
    title: 'Pantallas LED: qué tener en cuenta al elegir un formato digital',
    excerpt: 'Ubicación, dimensiones, orientación y condiciones de reproducción son algunos de los datos que ayudan a evaluar una pantalla.',
    detail: 'Cada pantalla tiene características propias. Consultar su ficha técnica permite conocer el formato y evaluar si responde a las necesidades de una campaña.',
    icon: MonitorPlay,
    link: '/soportes',
    linkLabel: 'Conocer los formatos',
  },
  {
    id: 'media-kit',
    category: 'Herramientas para anunciantes',
    title: 'Del relevamiento a una propuesta: organizar tu selección de soportes',
    excerpt: 'Reunir ubicaciones de interés en un Media Kit facilita compartir una selección inicial y avanzar con una consulta comercial.',
    detail: 'La selección funciona como punto de partida para conversar sobre objetivos, período y alcance. La propuesta final se confirma con el equipo comercial.',
    icon: PanelsTopLeft,
    link: '/mediakits',
    linkLabel: 'Crear un Media Kit',
  },
];

export default function Novedades() {
  return (
    <div className="flex w-full flex-1 flex-col bg-white">
      <InteriorHero
        eyebrow="Grupo Comunicarte · Ideas y recursos"
        tone="dark"
        title="Novedades"
        description="Ideas, guías y recursos para conocer los formatos de publicidad exterior y planificar mejor tus campañas."
        compact
      />

      <section className="page-container py-8 md:py-12" aria-labelledby="news-intro">
        <div className="flex flex-col gap-4 border-b border-gray-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-eyebrow">Ideas para tu próxima campaña</p>
            <h2 id="news-intro" className="text-section-title mt-2">Información para decidir con contexto.</h2>
            <p className="text-body mt-3">Un espacio de consulta sobre publicidad exterior, soportes y herramientas para anunciantes.</p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            Contenido de muestra
          </span>
        </div>

        <div className="grid gap-5 py-7 md:grid-cols-2 lg:grid-cols-3">
          {articles.map(({ id, category, title, excerpt, detail, icon: Icon, link, linkLabel }, index) => (
            <article key={id} className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="flex min-h-36 items-start justify-between bg-[#F3F6F8] p-5">
                <span className="text-eyebrow text-gray-600">0{index + 1} / RECURSOS</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#173B57] shadow-sm">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5 md:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#087A52]">{category}</p>
                <h3 className="mt-3 text-xl font-semibold leading-snug tracking-tight text-gray-950">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-gray-600">{excerpt}</p>
                <p className="mt-3 text-sm leading-6 text-gray-700">{detail}</p>
                <Link to={link} className="mt-auto inline-flex min-h-11 items-center gap-2 pt-5 text-sm font-semibold text-[#087A52] hover:text-[#005D3D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] focus-visible:ring-offset-2">
                  {linkLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="flex flex-col gap-4 rounded-xl bg-[#173B57] p-6 text-white md:flex-row md:items-center md:justify-between md:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">¿Estás planificando una campaña?</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Conversemos sobre tu próxima propuesta.</h2>
            <p className="mt-2 text-sm leading-6 text-white/80">Nuestro equipo puede ayudarte a revisar formatos, ubicaciones y disponibilidad.</p>
          </div>
          <Link to="/contacto" className={buttonStyles({ variant: 'secondary', className: 'w-fit shrink-0' })}>
            Contacto comercial <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <p className="mt-5 text-xs leading-5 text-gray-500">
          Esta versión contiene textos de muestra para validar estructura y diseño. No representa noticias, anuncios ni publicaciones oficiales.
        </p>
      </section>
    </div>
  );
}
