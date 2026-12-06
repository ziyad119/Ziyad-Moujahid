import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

type Props = { eyebrow: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }

export function PageHeader({ eyebrow, title, intro, children }: Props) {
  return (
    <header className="relative overflow-hidden pt-40 pb-16 sm:pt-48 sm:pb-20">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[30rem] w-[60rem] -translate-x-1/2 rounded-full bg-saffron/10 blur-[120px]" />
      <div className="container-x relative">
        <motion.p
          className="eyebrow"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          {eyebrow}
        </motion.p>
        <motion.h1
          className="display mt-5 max-w-4xl text-[clamp(2.8rem,8vw,6.5rem)]"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        >
          {title}
        </motion.h1>
        {intro && (
          <motion.p
            className="mt-7 max-w-2xl text-lg leading-relaxed text-sand/80"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {intro}
          </motion.p>
        )}
        {children}
      </div>
    </header>
  )
}
