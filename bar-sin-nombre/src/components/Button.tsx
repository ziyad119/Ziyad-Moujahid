import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { prefetchProps } from '../lib/prefetch'

type Common = { children: ReactNode; variant?: 'primary' | 'ghost' | 'light'; className?: string; icon?: boolean }
type Props = Common & ({ to: string; href?: never } | { href: string; to?: never })

const styles = {
  primary:
    'bg-saffron text-ink hover:bg-saffron-2 shadow-[0_10px_40px_-10px_rgb(232_163_61/0.6)]',
  ghost: 'border border-line text-cream hover:border-cream/40 hover:bg-cream/[0.04] backdrop-blur',
  light: 'bg-cream text-ink hover:bg-white',
}

export function Button({ children, variant = 'primary', className = '', icon = true, ...rest }: Props) {
  const cls = `group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-6 py-3.5 text-[0.95rem] font-medium transition-all duration-300 active:scale-[0.97] ${styles[variant]} ${className}`
  const inner = (
    <>
      <span className="relative">{children}</span>
      {icon && (
        <ArrowUpRight
          aria-hidden
          className="relative size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      )}
    </>
  )
  if ('to' in rest && rest.to) return <Link to={rest.to} className={cls} {...prefetchProps(rest.to)}>{inner}</Link>
  const href = (rest as { href: string }).href
  const external = href.startsWith('http')
  return (
    <a href={href} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {inner}
      {external && <span className="sr-only"> (se abre en una pestaña nueva)</span>}
    </a>
  )
}
