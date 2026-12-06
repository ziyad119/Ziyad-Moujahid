import { AnimatePresence, m } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useId, useState } from 'react'

type Item = { q: string; a: string }

export function FaqList({ items, level = 3 }: { items: Item[]; level?: 2 | 3 }) {
  const H = level === 2 ? 'h2' : 'h3'
  const [open, setOpen] = useState<number | null>(0)
  const base = useId()
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((it, i) => {
        const isOpen = open === i
        const id = `${base}-${i}`
        return (
          <li key={it.q}>
            <H>
              <button
                id={`${id}-q`}
                type="button"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full items-center justify-between gap-6 py-6 text-left"
              >
                <span className="font-serif text-xl tracking-tight transition-colors group-hover:text-saffron sm:text-2xl">{it.q}</span>
                <span className={`grid size-10 shrink-0 place-items-center rounded-full border transition-all duration-300 ${isOpen ? 'rotate-45 border-saffron bg-saffron text-ink' : 'border-line'}`}>
                  <Plus className="size-4" aria-hidden />
                </span>
              </button>
            </H>
            <AnimatePresence initial={false}>
              {isOpen && (
                <m.div
                  id={id}
                  role="region"
                  aria-labelledby={`${id}-q`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <p className="max-w-2xl pb-7 leading-relaxed text-sand/75">{it.a}</p>
                </m.div>
              )}
            </AnimatePresence>
          </li>
        )
      })}
    </ul>
  )
}
