import { AnimatePresence, m } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Clock, Flame, HandCoins, Sun, UtensilsCrossed } from 'lucide-react'
import { useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { Counter } from '../components/Counter'
import { CtaBand } from '../components/CtaBand'
import { FaqList } from '../components/FaqList'
import { Img } from '../components/Img'
import { Reveal } from '../components/Reveal'
import { Seo } from '../components/Seo'
import { Stars } from '../components/Stars'
import { faqs } from '../data/faq'
import { signatureDishes } from '../data/menu'
import { photos, site } from '../data/site'
import { useParallax } from '../lib/motion'

const ease = [0.16, 1, 0.3, 1] as const

const d = (s: number) => ({ '--d': `${s}s` }) as CSSProperties

function Hero() {
  const ref = useRef<HTMLElement>(null)
  const big = useRef<HTMLDivElement>(null)
  const small = useRef<HTMLDivElement>(null)
  useParallax(ref, big, 110)
  useParallax(ref, small, -70)

  return (
    <section ref={ref} className="grain relative isolate overflow-hidden pt-32 pb-20 sm:pt-40 lg:min-h-[100svh] lg:pb-28">
      <div aria-hidden className="absolute -top-48 -left-40 -z-10 size-[42rem] rounded-full bg-saffron/[0.13] blur-[140px]" />
      <div aria-hidden className="absolute top-1/3 -right-40 -z-10 size-[34rem] rounded-full bg-terra/[0.10] blur-[140px]" />

      <div className="container-x grid items-center gap-16 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
        <div>
          <p className="enter inline-flex items-center gap-3 rounded-full border border-line bg-cream/[0.03] py-1.5 pr-4 pl-1.5 text-sm text-sand/80 backdrop-blur" style={d(0)}>
            <span className="rounded-full bg-cream/[0.08] px-2.5 py-1 text-xs text-cream">Café · Bar</span>
            {site.city}, {site.province}
          </p>

          <h1 className="display mt-8 text-[clamp(3.3rem,9.5vw,8.4rem)]">
            <span className="block">
              <span className="rise" style={d(0.05)}>No</span> <span className="rise" style={d(0.12)}>tenemos</span>{' '}
              <span className="rise" style={d(0.19)}>nombre.</span>
            </span>
            <em className="rise bg-gradient-to-r from-saffron via-saffron-2 to-terra bg-clip-text pr-[0.05em] pb-[0.08em] font-serif text-transparent italic" style={d(0.3)}>
              Tenemos fama.
            </em>
          </h1>

          <p className="enter mt-8 max-w-xl text-lg leading-relaxed text-pretty text-sand/80 sm:text-xl" style={d(0.4)}>
            Cocina casera, tapas y raciones para compartir en {site.city}. Desde el café de primera hora hasta la
            última ronda.
          </p>

          <div className="enter mt-10 flex flex-col gap-3 sm:flex-row" style={d(0.5)}>
            <Button to="/reservas">Reservar mesa</Button>
            <Button to="/carta" variant="ghost">Ver la carta</Button>
          </div>

          <a href={site.reviewsUrl} target="_blank" rel="noopener noreferrer" className="enter group mt-12 inline-flex items-center gap-4" style={d(0.6)}>
            <span className="font-serif text-4xl">{site.rating.toString().replace('.', ',')}</span>
            <span className="flex flex-col gap-1">
              <Stars value={site.rating} />
              <span className="text-sm text-muted transition-colors group-hover:text-cream">
                {site.reviews} reseñas en Google <ArrowUpRight className="inline size-3.5" aria-hidden />
                <span className="sr-only"> (se abre en una pestaña nueva)</span>
              </span>
            </span>
          </a>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div ref={big} className="will-change-transform lg:ml-10">
            <div className="unclip relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)]" style={d(0.1)}>
              <Img photo={photos.flamenquin} priority sizes="(min-width:1024px) 40vw, 90vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
              <div className="absolute right-5 bottom-5 left-5 flex items-end justify-between">
                <div>
                  <p className="text-xs tracking-[0.2em] text-saffron uppercase">El favorito</p>
                  <p className="mt-1 font-serif text-2xl">Flamenquín casero</p>
                </div>
                <p className="font-serif text-2xl">10,50 €</p>
              </div>
            </div>
          </div>

          <div ref={small} className="absolute -top-8 -left-3 w-[38%] will-change-transform sm:-left-8 lg:-left-2">
            <div className="pop -rotate-6 overflow-hidden rounded-2xl border-4 border-ink shadow-2xl" style={{ ...d(0.7), '--rot': '-12deg' } as CSSProperties}>
              <div className="aspect-square">
                <Img photo={photos.croquetas} sizes="(min-width:1024px) 16vw, 38vw" />
              </div>
            </div>
          </div>

          <p className="pop absolute top-1/2 -right-2 flex items-center gap-2 rounded-2xl border border-cream/15 bg-ink/50 px-4 py-3 text-sm backdrop-blur-xl sm:-right-6" style={d(0.9)}>
            <Sun className="size-4 text-saffron" aria-hidden /> Desayunos desde las {site.opensAt}
          </p>
        </div>
      </div>
    </section>
  )
}

function Marquee() {
  const items = ['Flamenquín casero', 'Croquetas de jamón', 'Puntillitas', 'Lomo de orza', 'Choto al ajillo', 'Gambas al pil-pil', 'Tarta de la abuela', 'Roscas de pan gallego', 'Presa Duroc', 'Cazón en adobo']
  const row = [...items, ...items]
  return (
    <div className="relative overflow-hidden border-y border-line py-6" aria-hidden>
      <div className="animate-marquee flex w-max gap-10 whitespace-nowrap">
        {row.map((t, i) => (
          <span key={i} className="flex items-center gap-10 font-serif text-2xl text-sand/70 italic sm:text-3xl">
            {t}
            <span className="text-base text-saffron not-italic">✦</span>
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-ink" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-ink" />
    </div>
  )
}

function Stats() {
  const stats = [
    { value: <Counter to={4.5} decimals={1} />, label: 'Valoración media en Google', extra: <Stars value={4.5} className="size-3.5" /> },
    { value: <Counter to={site.reviews} />, label: 'Reseñas de clientes' },
    { value: <><Counter to={6} />:00</>, label: 'Abrimos para desayunos' },
    { value: <><Counter to={10} />–<Counter to={20} /> €</>, label: 'Precio medio por persona' },
  ]
  return (
    <section aria-labelledby="cifras" className="container-x py-24 sm:py-32">
      <h2 id="cifras" className="sr-only">El bar en cifras</h2>
      <dl className="grid grid-cols-2 gap-y-12 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Reveal key={i} delay={i * 0.08} className={`flex flex-col px-2 sm:px-6 ${i % 2 ? 'border-l border-line' : ''} ${i === 2 ? 'lg:border-l' : ''}`}>
            <dt className="order-2 mt-3 text-sm text-muted">{s.label}</dt>
            <dd className="display text-[clamp(2.6rem,6vw,4.5rem)]">{s.value}</dd>
            {s.extra && <dd className="mt-2">{s.extra}</dd>}
          </Reveal>
        ))}
      </dl>
      <p className="mt-12 text-xs text-muted">Datos de la ficha pública del bar en Google Maps, diciembre de 2026.</p>
    </section>
  )
}

function House() {
  return (
    <section className="container-x grid items-center gap-14 lg:grid-cols-2 lg:gap-24">
      <Reveal className="relative">
        <div className="clip-in aspect-[4/5] overflow-hidden rounded-[2rem]">
          <Img photo={photos.interior} />
        </div>
        <div className="absolute -right-3 -bottom-6 rounded-2xl bg-saffron px-5 py-4 text-ink shadow-xl sm:-right-8">
          <p className="font-serif text-3xl leading-none">Terraza</p>
          <p className="mt-1 text-sm">climatizada todo el año</p>
        </div>
      </Reveal>
      <div>
        <Reveal><p className="eyebrow">La casa</p></Reveal>
        <Reveal delay={0.05}>
          <h2 className="display mt-5 text-[clamp(2.4rem,5vw,4.25rem)]">
            Un bar de los de siempre, <em className="text-saffron">sin artificios</em>.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mt-7 text-lg leading-relaxed text-sand/75">
            Aquí no hace falta un nombre en la puerta. Los vecinos de {site.city} vienen por el café de primera hora,
            se quedan por las croquetas y vuelven por el flamenquín. Cocina casera, buen ambiente y un trato que hace
            que te sientas en casa.
          </p>
        </Reveal>
        <Reveal delay={0.15}>
          <Link to="/nosotros" className="group mt-10 inline-flex items-center gap-3 text-lg">
            <span className="border-b border-saffron/50 pb-1 transition-colors group-hover:border-saffron">Conoce la casa</span>
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}

function Signature() {
  const [active, setActive] = useState(0)
  const current = photos[signatureDishes[active].photo]
  return (
    <section className="container-x mt-36">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <Reveal><p className="eyebrow">Lo que más se pide</p></Reveal>
          <Reveal delay={0.05}><h2 className="display mt-5 text-[clamp(2.4rem,5vw,4.25rem)]">Platos con firma.</h2></Reveal>
        </div>
        <Reveal delay={0.1}><Button to="/carta" variant="ghost">Carta completa</Button></Reveal>
      </div>

      <div className="mt-14 grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <ol className="border-t border-line">
          {signatureDishes.map((d, i) => (
            <Reveal as="li" key={d.name} delay={i * 0.06}>
              <Link
                to="/carta"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className="group grid grid-cols-[auto_1fr_auto] items-center gap-5 border-b border-line py-7 sm:gap-8"
              >
                <span className="text-sm text-muted tabular-nums">0{i + 1}</span>
                <span>
                  <span className={`block font-serif text-2xl tracking-tight transition-colors duration-300 sm:text-4xl ${active === i ? 'text-saffron' : ''}`}>
                    {d.name}
                  </span>
                  <span className="mt-1.5 block text-sm text-sand/65">{d.line}</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-serif text-xl whitespace-nowrap sm:text-2xl">{d.price} €</span>
                  <span className="size-14 overflow-hidden rounded-xl lg:hidden">
                    <Img photo={photos[d.photo]} sizes="56px" />
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
        </ol>

        <div className="relative hidden lg:block">
          <div className="sticky top-28 aspect-[4/5] overflow-hidden rounded-[2rem] border border-line">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.div
                key={current.src}
                className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease }}
              >
                <Img photo={current} sizes="35vw" />
              </m.div>
            </AnimatePresence>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent p-6">
              <p className="text-sm text-sand/80">{current.caption}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Reasons() {
  const reasons = [
    { icon: Flame, title: 'Cocina casera de verdad', text: 'Croquetas, flamenquín, San Jacobo y lomo de orza hechos en nuestra cocina, no en una fábrica.' },
    { icon: UtensilsCrossed, title: 'Raciones para compartir', text: 'Embutidos, frituras, carnes y revueltos pensados para el centro de la mesa, entre amigos o en familia.' },
    { icon: HandCoins, title: 'Precios honestos', text: 'Bocadillos desde 3,90 €, sándwiches desde 2,80 € y raciones a un precio justo.' },
    { icon: Clock, title: 'Del desayuno a la cena', text: `Abrimos a las ${site.opensAt}: café, roscas, tapas a mediodía y raciones por la noche.` },
  ]
  return (
    <section className="container-x mt-36">
      <Reveal><p className="eyebrow">Por qué venir</p></Reveal>
      <Reveal delay={0.05}>
        <h2 className="display mt-5 max-w-3xl text-[clamp(2.4rem,5vw,4.25rem)]">Cuatro razones para volver mañana.</h2>
      </Reveal>
      <div className="mt-16 grid gap-x-16 gap-y-14 md:grid-cols-2">
        {reasons.map((r, i) => (
          <Reveal key={r.title} delay={(i % 2) * 0.08} className="group border-t border-line pt-8">
            <div className="flex items-start gap-6">
              <span aria-hidden data-text={`0${i + 1}`} className="wordmark w-[1.3em] shrink-0 font-serif text-5xl text-cream/25 transition-colors duration-500 group-hover:text-saffron" />
              <div>
                <r.icon className="size-6 text-saffron" aria-hidden strokeWidth={1.5} />
                <h3 className="mt-4 font-serif text-2xl tracking-tight">{r.title}</h3>
                <p className="mt-3 leading-relaxed text-sand/70">{r.text}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Reviews() {
  return (
    <section className="relative mt-36 overflow-hidden border-y border-line bg-ink-2 py-24 sm:py-32">
      <div aria-hidden className="absolute top-1/2 left-1/2 size-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-saffron/[0.08] blur-[120px]" />
      <div className="container-x relative grid items-center gap-14 lg:grid-cols-2">
        <Reveal>
          <p className="eyebrow">Opiniones</p>
          <p className="display mt-6 text-[clamp(7rem,20vw,15rem)] leading-[0.8]">
            <Counter to={4.5} decimals={1} />
          </p>
          <div className="mt-6 flex items-center gap-4">
            <Stars value={site.rating} className="size-6" />
            <span className="text-sand/75">{site.reviews} reseñas en Google</span>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="display text-[clamp(2rem,4vw,3.25rem)]">
            Lo que dicen de nosotros, <em className="text-saffron">dicho por ellos</em>.
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-sand/75">
            No escribimos nuestras propias opiniones. Cientos de clientes ya han valorado el Bar Sin Nombre en Google, con una media
            de 4,5 estrellas. Léelas tú mismo.
          </p>
          <div className="mt-10">
            <Button href={site.reviewsUrl} variant="light">Leer las reseñas en Google</Button>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

function GalleryTeaser() {
  const list = [photos.croquetas, photos.solomillo, photos.fritura, photos.interior]
  return (
    <section className="mt-36">
      <div className="container-x flex items-end justify-between gap-6">
        <div>
          <Reveal><p className="eyebrow">Galería</p></Reveal>
          <Reveal delay={0.05}><h2 className="display mt-5 text-[clamp(2.4rem,5vw,4.25rem)]">Entra por los ojos.</h2></Reveal>
        </div>
        <Link to="/galeria" className="group hidden items-center gap-2 text-sand/80 hover:text-cream sm:inline-flex">
          Ver galería <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
      </div>
      <div className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[max(1.25rem,calc((100vw-80rem)/2+2.5rem))] scroll-px-[max(1.25rem,calc((100vw-80rem)/2+2.5rem))] pb-4 [scrollbar-width:none]">
        {list.map((ph, i) => (
          <Link
            to="/galeria"
            key={ph.src}
            className={`group relative shrink-0 snap-start overflow-hidden rounded-[1.5rem] ${i % 2 ? 'mt-10 w-[68vw] sm:w-[22rem]' : 'w-[78vw] sm:w-[26rem]'}`}
          >
            <div className="aspect-[4/5]">
              <Img photo={ph} sizes="26rem" className="transition-transform duration-[1.2s] ease-out group-hover:scale-105" />
            </div>
            <span className="absolute bottom-4 left-4 rounded-full bg-ink/60 px-3 py-1.5 text-sm backdrop-blur">{ph.caption}</span>
          </Link>
        ))}
      </div>
      <div className="container-x mt-6 sm:hidden">
        <Link to="/galeria" className="inline-flex items-center gap-2 text-sand/80">Ver galería <ArrowRight className="size-4" aria-hidden /></Link>
      </div>
    </section>
  )
}

function FaqTeaser() {
  return (
    <section className="container-x mt-36 grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
      <div>
        <Reveal><p className="eyebrow">Preguntas frecuentes</p></Reveal>
        <Reveal delay={0.05}><h2 className="display mt-5 text-[clamp(2.4rem,5vw,4rem)]">Antes de venir.</h2></Reveal>
        <Reveal delay={0.1}>
          <Link to="/preguntas-frecuentes" className="group mt-8 inline-flex items-center gap-2 text-sand/80 hover:text-cream">
            Todas las preguntas <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </Reveal>
      </div>
      <Reveal delay={0.1}><FaqList items={faqs.slice(0, 4)} /></Reveal>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Seo
        path="/"
        title="Bar Sin Nombre · Cocina casera y tapas en Alcalá la Real"
        description="Cocina casera, tapas y raciones para compartir en Alcalá la Real (Jaén). Desayunos desde las 6:00. 4,5 ★ con 857 reseñas en Google. Reserva tu mesa."
      />
      <Hero />
      <Marquee />
      <Stats />
      <House />
      <Signature />
      <Reasons />
      <Reviews />
      <GalleryTeaser />
      <FaqTeaser />
      <CtaBand />
    </>
  )
}
