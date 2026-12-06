import type { CSSProperties, ReactNode } from 'react'

type Props = { eyebrow: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }
const d = (s: number) => ({ '--d': `${s}s` }) as CSSProperties

/** Cabecera de página. La entrada es CSS puro: visible desde el primer pintado (bueno para LCP y sin JS). */
export function PageHeader({ eyebrow, title, intro, children }: Props) {
  return (
    <header className="relative overflow-hidden pt-40 pb-16 sm:pt-48 sm:pb-20">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[30rem] w-[60rem] -translate-x-1/2 rounded-full bg-saffron/10 blur-[120px]" />
      <div className="container-x relative">
        <p className="eyebrow enter" style={d(0)}>{eyebrow}</p>
        <h1 className="display enter mt-5 max-w-4xl text-[clamp(2.8rem,8vw,6.5rem)] text-balance" style={d(0.06)}>
          {title}
        </h1>
        {intro && (
          <p className="enter mt-7 max-w-2xl text-lg leading-relaxed text-pretty text-sand/80" style={d(0.14)}>
            {intro}
          </p>
        )}
        {children && <div className="enter" style={d(0.2)}>{children}</div>}
      </div>
    </header>
  )
}
