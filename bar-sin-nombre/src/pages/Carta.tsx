import { AnimatePresence, m } from 'framer-motion'
import { Info, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CtaBand } from '../components/CtaBand'
import { PageHeader } from '../components/PageHeader'
import { Reveal } from '../components/Reveal'
import { Seo } from '../components/Seo'
import { menu, type Dish } from '../data/menu'

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const tagStyle: Record<NonNullable<Dish['tags']>[number], string> = {
  casero: 'text-saffron border-saffron/30',
  favorito: 'text-[#ec8b72] border-terra/50',
  'del mar': 'text-sky-300/80 border-sky-300/20',
  'para compartir': 'text-olive border-olive/40',
}

export default function Carta() {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(menu[0].id)
  const tabsRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    const q = norm(query.trim())
    if (!q) return menu
    return menu
      .map((s) => ({ ...s, dishes: s.dishes.filter((d) => norm(`${d.name} ${d.note ?? ''} ${s.title}`).includes(q)) }))
      .filter((s) => s.dishes.length)
  }, [query])

  const total = filtered.reduce((n, s) => n + s.dishes.length, 0)

  // Scrollspy: resalta la categoría visible
  useEffect(() => {
    const els = filtered.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (vis[0]) setActive(vis[0].target.id)
      },
      { rootMargin: '-30% 0px -60% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [filtered])

  // Mantiene visible la pestaña activa en móvil
  useEffect(() => {
    // Desplaza solo la fila de pestañas (scrollIntoView movería también la página e interrumpiría su scroll)
    const row = tabsRef.current
    const tab = row?.querySelector<HTMLElement>(`[data-id="${active}"]`)
    if (row && tab) row.scrollTo({ left: tab.offsetLeft - row.clientWidth / 2 + tab.clientWidth / 2, behavior: 'smooth' })
  }, [active])

  const go = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    // Desplazamiento según la altura real de la cabecera + barra fija (varía entre móvil y escritorio)
    const bar = barRef.current
    const offset = bar ? parseFloat(getComputedStyle(bar).top) + bar.offsetHeight + 24 : 200
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: 'smooth' })
    // El foco (para lectores de pantalla) se mueve al terminar el scroll: hacerlo antes lo interrumpe en Chrome
    const h2 = el.querySelector<HTMLElement>('h2')
    const focus = () => h2?.focus({ preventScroll: true })
    if ('onscrollend' in window) window.addEventListener('scrollend', focus, { once: true })
    else setTimeout(focus, 900)
  }

  return (
    <>
      <Seo
        path="/carta"
        title="Carta y precios"
        description="Carta completa del Bar Sin Nombre: embutidos, croquetas caseras, carnes, pescados, bocadillos, hamburguesas y postres, con precios actualizados."
      />
      <PageHeader
        eyebrow="Carta"
        title={<>Comer bien, <em className="text-saffron">a precio justo</em>.</>}
        intro="Nuestra carta completa con precios. Las raciones están pensadas para compartir. Pregunta por los platos fuera de carta."
      />

      <div ref={barRef} className="sticky top-[4.75rem] z-30 border-y border-line bg-ink/80 backdrop-blur-xl sm:top-[5.25rem]">
        <div className="container-x flex flex-col gap-3 py-3 md:flex-row md:items-center">
          <label className="relative flex items-center md:w-72 md:shrink-0">
            <span className="sr-only">Buscar en la carta</span>
            <Search className="pointer-events-none absolute left-4 size-4 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar: croquetas, gambas…"
              className="w-full rounded-full border border-line bg-cream/[0.04] py-2.5 pr-10 pl-11 text-sm placeholder:text-muted focus:border-saffron/60 focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Borrar búsqueda" className="absolute right-2 grid size-7 place-items-center rounded-full hover:bg-cream/10">
                <X className="size-3.5" />
              </button>
            )}
          </label>
          <div ref={tabsRef} className="relative -mx-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:px-0" role="navigation" aria-label="Categorías">
            {filtered.map((s) => (
              <button
                key={s.id}
                data-id={s.id}
                type="button"
                onClick={() => go(s.id)}
                aria-current={active === s.id ? 'true' : undefined}
                className="relative shrink-0 rounded-full px-4 py-2 text-sm whitespace-nowrap text-sand/75 transition-colors hover:text-cream"
              >
                {active === s.id && (
                  <m.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-saffron" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />
                )}
                <span className={`relative ${active === s.id ? 'font-medium text-ink' : ''}`}>{s.title.split(' y ')[0]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container-x pt-10">
        <p className="text-sm text-muted" aria-live="polite">
          {query ? `${total} ${total === 1 ? 'plato encontrado' : 'platos encontrados'} para «${query}»` : `${total} platos en carta`}
        </p>

        <AnimatePresence mode="popLayout">
          {filtered.length === 0 && (
            <m.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-24 text-center">
              <p className="font-serif text-3xl">No encontramos ese plato.</p>
              <p className="mt-3 text-sand/70">Prueba con otra palabra o pregúntanos: quizá esté fuera de carta.</p>
              <button type="button" onClick={() => setQuery('')} className="mt-6 rounded-full border border-line px-5 py-2.5 text-sm hover:bg-cream/5">
                Ver toda la carta
              </button>
            </m.div>
          )}
        </AnimatePresence>

        {filtered.map((section, si) => (
          <section key={section.id} id={section.id} aria-labelledby={`h-${section.id}`} className="grid gap-8 border-b border-line py-16 lg:grid-cols-[1fr_2fr] lg:gap-16">
            <Reveal>
              <span className="text-sm text-muted tabular-nums">{String(si + 1).padStart(2, '0')}</span>
              <h2 id={`h-${section.id}`} tabIndex={-1} className="display mt-3 text-4xl outline-none sm:text-5xl">{section.title}</h2>
              <p className="mt-4 max-w-sm leading-relaxed text-sand/70">{section.intro}</p>
            </Reveal>
            <ul className="divide-y divide-line/60">
              {section.dishes.map((d, i) => (
                <Reveal as="li" key={d.name} delay={Math.min(i * 0.03, 0.2)} y={14}>
                  <div className="group py-4 transition-colors">
                    <div className="flex items-baseline gap-3">
                      <h3 className="text-[1.05rem] font-medium transition-colors group-hover:text-saffron">{d.name}</h3>
                      <span className="leader" aria-hidden />
                      <span className="font-serif text-xl whitespace-nowrap tabular-nums">
                        {d.price ? `${d.price} €` : <span className="font-sans text-sm text-muted">Consultar</span>}
                      </span>
                    </div>
                    {(d.note || d.tags) && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {d.note && <p className="text-sm text-sand/60">{d.note}</p>}
                        {d.tags?.map((t) => (
                          <span key={t} className={`rounded-full border px-2 py-0.5 text-[0.68rem] tracking-wide uppercase ${tagStyle[t]}`}>{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </Reveal>
              ))}
            </ul>
          </section>
        ))}

        <div className="mt-12 flex items-start gap-3 rounded-2xl border border-line p-5 text-sm text-sand/70">
          <Info className="mt-0.5 size-4 shrink-0 text-saffron" aria-hidden />
          <p>
            Precios en euros con IVA incluido. Disponemos de información sobre alérgenos de todos los platos: consulta al
            personal. Los pescados para consumo en crudo o semicrudo se congelan previamente, según la normativa de
            prevención del anisakis. Los platos marcados como «Consultar» tienen precio según mercado.
          </p>
        </div>
      </div>
      <CtaBand title="¿Ya sabes qué vas a pedir?" />
    </>
  )
}
