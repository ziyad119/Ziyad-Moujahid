import { MapPin, MessageCircle, Phone, Share2, Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { nav, site, whatsappLink } from '../data/site'
import { Logo } from './Logo'

export function Footer() {
  const [shared, setShared] = useState<string | null>(null)

  const share = async () => {
    const data = { title: site.name, text: `${site.name} · ${site.city}`, url: window.location.origin }
    try {
      if (navigator.share) {
        await navigator.share(data)
        return
      }
      await navigator.clipboard.writeText(data.url)
      setShared('Enlace copiado')
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') setShared('No se pudo compartir')
    }
    setTimeout(() => setShared(null), 2500)
  }

  return (
    <footer className="relative mt-32 border-t border-line">
      <div className="container-x">
        <div className="grid gap-14 py-20 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo />
            <p className="mt-6 max-w-sm leading-relaxed text-sand/70">
              Cocina casera, tapas y raciones en {site.city}. Sin nombre, pero con
              {` ${site.reviews}`} reseñas que hablan por nosotros.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm transition-colors hover:bg-cream/5">
                <MapPin className="size-4" aria-hidden /> Google Maps
              </a>
              <a href={whatsappLink('Hola, quería información sobre el Bar Sin Nombre.')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm transition-colors hover:bg-cream/5">
                <MessageCircle className="size-4" aria-hidden /> WhatsApp
              </a>
              {import.meta.env.MODE !== 'artifact' && <button type="button" onClick={share} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm transition-colors hover:bg-cream/5">
                <Share2 className="size-4" aria-hidden /> {shared ?? 'Compartir'}
              </button>}
            </div>
          </div>

          <nav aria-label="Pie de página" className="md:col-span-3">
            <p className="eyebrow !text-muted">Navegación</p>
            <ul className="mt-5 space-y-3">
              {nav.map((n) => (
                <li key={n.to}>
                  <Link to={n.to} className="text-sand/80 transition-colors hover:text-saffron">{n.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="md:col-span-4">
            <p className="eyebrow !text-muted">Reservas</p>
            <ul className="mt-5 space-y-3">
              {site.phones.map((p) => (
                <li key={p.href}>
                  <a href={p.href} className="group inline-flex items-center gap-3 font-serif text-2xl transition-colors hover:text-saffron">
                    <Phone className="size-4 text-muted group-hover:text-saffron" aria-hidden />
                    {p.display}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-6 inline-flex items-center gap-2 text-sm text-sand/70">
              <Star className="size-4 text-saffron" fill="currentColor" strokeWidth={0} aria-hidden />
              {site.rating.toString().replace('.', ',')} en Google · {site.reviews} reseñas
            </p>
            <p className="mt-2 text-sm text-sand/70">Abrimos desde las {site.opensAt} · {site.city}, {site.province}</p>
          </div>
        </div>

        <div aria-hidden className="overflow-hidden select-none">
          <div data-text="Sin Nombre" className="wordmark display -mb-[0.18em] text-center text-[clamp(4rem,17vw,15rem)] text-cream/[0.04]" />
        </div>

        <div className="flex flex-col gap-4 border-t border-line py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. Todos los derechos reservados.</p>
          <ul className="flex flex-wrap gap-6">
            <li><Link to="/aviso-legal" className="hover:text-cream">Aviso legal</Link></li>
            <li><Link to="/privacidad" className="hover:text-cream">Privacidad y cookies</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
