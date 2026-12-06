import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Aviso de que esta web es una propuesta de diseño. Eliminar este componente al publicar la versión oficial. */
export function DemoBanner() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (sessionStorage.getItem('demo-banner') === '0') return
    const t = setTimeout(() => setVisible(true), 2200)
    return () => clearTimeout(t)
  }, [])
  const close = () => {
    sessionStorage.setItem('demo-banner', '0')
    setVisible(false)
  }
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="note"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-3 z-30 flex max-w-[calc(100vw-1.5rem)] items-center gap-2.5 rounded-full border border-line bg-ink-2/90 py-1.5 pr-1.5 pl-4 text-xs text-sand/80 shadow-2xl backdrop-blur-xl sm:left-5"
        >
          <span className="size-1.5 shrink-0 rounded-full bg-saffron" aria-hidden />
          <p>
            <strong className="font-medium text-cream">Propuesta de diseño</strong> · no es la web oficial del bar
          </p>
          <button type="button" aria-label="Cerrar aviso" onClick={close} className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-cream/10">
            <X className="size-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
