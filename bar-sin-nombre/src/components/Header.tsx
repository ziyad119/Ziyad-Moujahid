import { AnimatePresence, m } from 'framer-motion'
import { Menu, Phone, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { nav, site } from '../data/site'
import { prefetchProps } from '../lib/prefetch'
import { useFocusTrap } from '../lib/useFocusTrap'
import { Logo } from './Logo'

export function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setOpen(false), [pathname])

  const headerRef = useRef<HTMLElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useFocusTrap(headerRef, open, close)

  // Cierra el menú si se pasa a escritorio con él abierto
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => mq.matches && setOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <>
      <header ref={headerRef} className="fixed inset-x-0 top-0 z-50 px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:px-4">
        <div
          className={`mx-auto flex max-w-[84rem] items-center justify-between gap-4 rounded-full px-4 py-2.5 transition-all duration-500 sm:px-5 ${
            scrolled || open
              ? 'border border-line bg-ink/70 shadow-[0_10px_50px_-20px_rgb(0_0_0/0.8)] backdrop-blur-xl'
              : 'border border-transparent'
          }`}
        >
          <Link to="/" className="shrink-0">
            <Logo />
            <span className="sr-only"> (inicio)</span>
          </Link>

          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {nav.slice(0, -1).map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.to === '/'} {...prefetchProps(item.to)} className="relative block rounded-full px-4 py-2 text-sm text-sand/80 transition-colors hover:text-cream">
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <m.span
                            layoutId="nav-pill"
                            className="absolute inset-0 rounded-full bg-cream/[0.08]"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          />
                        )}
                        <span className={`relative ${isActive ? 'text-cream' : ''}`}>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={site.phones[1].href}
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm text-sand/80 transition-colors hover:text-cream md:inline-flex"
            >
              <Phone className="size-4" aria-hidden />
              {site.phones[1].display}
            </a>
            <Link
              to="/reservas"
              {...prefetchProps('/reservas')}
              className="hidden rounded-full bg-saffron px-5 py-2.5 text-sm font-medium text-ink transition-all hover:bg-saffron-2 active:scale-95 sm:inline-flex"
            >
              Reservar mesa
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              className="grid size-11 place-items-center rounded-full border border-line text-cream transition-colors hover:bg-cream/5 lg:hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <m.span
                  key={open ? 'x' : 'm'}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {open ? <X className="size-5" /> : <Menu className="size-5" />}
                </m.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menú"
            className="fixed inset-0 -z-10 flex flex-col overflow-y-auto bg-ink/95 px-6 pt-28 pb-10 backdrop-blur-2xl lg:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          >
            <nav aria-label="Móvil" className="flex-1">
              <ul className="space-y-1">
                {nav.map((item, i) => (
                  <m.li
                    key={item.to}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      {...prefetchProps(item.to)}
                      className={({ isActive }) =>
                        `flex items-baseline gap-4 border-b border-line py-4 font-serif text-4xl tracking-tight ${isActive ? 'text-saffron' : 'text-cream'}`
                      }
                    >
                      <span className="font-sans text-xs text-muted tabular-nums">0{i + 1}</span>
                      {item.label}
                    </NavLink>
                  </m.li>
                ))}
              </ul>
            </nav>
            <m.div
              className="grid grid-cols-2 gap-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {site.phones.map((p) => (
                <a key={p.href} href={p.href} className="rounded-2xl border border-line p-4 text-sm">
                  <span className="block text-xs text-muted">{p.label}</span>
                  {p.display}
                </a>
              ))}
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
      </header>
    </>
  )
}
