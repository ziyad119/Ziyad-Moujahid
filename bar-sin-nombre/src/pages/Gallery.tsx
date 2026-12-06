import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CtaBand } from '../components/CtaBand'
import { Img } from '../components/Img'
import { PageHeader } from '../components/PageHeader'
import { Reveal } from '../components/Reveal'
import { Seo } from '../components/Seo'
import { photos } from '../data/site'

const items = [
  { photo: photos.flamenquin, span: 'sm:col-span-2 sm:row-span-2', cat: 'Carnes' },
  { photo: photos.interior, span: 'sm:row-span-2', cat: 'El local' },
  { photo: photos.croquetas, span: 'sm:col-span-2', cat: 'Para picar' },
  { photo: photos.solomillo, span: '', cat: 'Carnes' },
  { photo: photos.fritura, span: '', cat: 'Pescados' },
]
const cats = ['Todo', ...Array.from(new Set(items.map((i) => i.cat)))]

export default function Gallery() {
  const [cat, setCat] = useState('Todo')
  const [index, setIndex] = useState<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)
  const list = cat === 'Todo' ? items : items.filter((i) => i.cat === cat)

  const open = (i: number) => {
    lastFocus.current = document.activeElement as HTMLElement
    setIndex(i)
  }
  const close = useCallback(() => {
    setIndex(null)
    lastFocus.current?.focus()
  }, [])
  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + list.length) % list.length)), [list.length])

  useEffect(() => {
    if (index === null) return
    closeRef.current?.focus()
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [index, close, step])

  const current = index !== null ? list[index] : null

  return (
    <>
      <Seo
        path="/galeria"
        title="Galería"
        description="Fotos de los platos y del local del Bar Sin Nombre en Alcalá la Real: flamenquín casero, croquetas, solomillo, fritura andaluza y nuestra barra."
      />
      <PageHeader
        eyebrow="Galería"
        title={<>Así se come <em className="text-saffron">sin nombre</em>.</>}
        intro="Platos de nuestra cocina y rincones del local. Toca cualquier imagen para verla en grande."
      >
        <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label="Filtrar fotos">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
              className={`rounded-full border px-4 py-2 text-sm transition-all ${cat === c ? 'border-saffron bg-saffron text-ink' : 'border-line text-sand/80 hover:border-cream/30'}`}
            >
              {c}
            </button>
          ))}
        </div>
      </PageHeader>

      <section className="container-x">
        <motion.ul layout className="grid auto-rows-[16rem] grid-cols-1 gap-4 sm:auto-rows-[15rem] sm:grid-cols-3 lg:auto-rows-[18rem]">
          <AnimatePresence mode="popLayout">
            {list.map((it, i) => (
              <motion.li
                layout
                key={it.photo.src}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className={cat === 'Todo' ? it.span : ''}
              >
                <button type="button" onClick={() => open(i)} className="group relative block size-full overflow-hidden rounded-[1.5rem] text-left" aria-label={`Ampliar: ${it.photo.caption}`}>
                  <Img photo={it.photo} sizes="(min-width:640px) 33vw, 100vw" className="transition-transform duration-[1.2s] ease-out group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
                  <span className="absolute bottom-4 left-4">
                    <span className="block text-[0.68rem] tracking-[0.2em] text-saffron uppercase">{it.cat}</span>
                    <span className="mt-1 block font-serif text-xl">{it.photo.caption}</span>
                  </span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
        <Reveal>
          <p className="mt-8 text-xs text-muted">Fotografías tomadas por clientes del bar. Se sustituirán por fotos profesionales del local.</p>
        </Reveal>
      </section>

      <AnimatePresence>
        {current && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={current.photo.caption}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/95 p-4 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          >
            <motion.figure
              key={current.photo.src}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative max-h-[85vh] max-w-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              <img src={`${current.photo.src}-960.webp`} alt={current.photo.alt} className="max-h-[78vh] w-auto rounded-2xl object-contain" />
              <figcaption className="mt-4 flex justify-between text-sm text-sand/80">
                <span>{current.photo.caption}</span>
                <span className="tabular-nums">{(index ?? 0) + 1} / {list.length}</span>
              </figcaption>
            </motion.figure>
            <button ref={closeRef} type="button" onClick={close} aria-label="Cerrar" className="absolute top-5 right-5 grid size-12 place-items-center rounded-full border border-line bg-ink/60 hover:bg-cream/10">
              <X className="size-5" />
            </button>
            {list.length > 1 && (
              <>
                <button type="button" onClick={(e) => { e.stopPropagation(); step(-1) }} aria-label="Foto anterior" className="absolute left-3 grid size-12 place-items-center rounded-full border border-line bg-ink/60 hover:bg-cream/10 sm:left-6">
                  <ChevronLeft className="size-5" />
                </button>
                <button type="button" onClick={(e) => { e.stopPropagation(); step(1) }} aria-label="Foto siguiente" className="absolute right-3 grid size-12 place-items-center rounded-full border border-line bg-ink/60 hover:bg-cream/10 sm:right-6">
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <CtaBand title="Mejor en persona." />
    </>
  )
}
