import { AnimatePresence, motion } from 'framer-motion'
import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { DemoBanner } from './components/DemoBanner'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import Home from './pages/Home'

const About = lazy(() => import('./pages/About'))
const Carta = lazy(() => import('./pages/Carta'))
const Gallery = lazy(() => import('./pages/Gallery'))
const Faq = lazy(() => import('./pages/Faq'))
const Reservas = lazy(() => import('./pages/Reservas'))
const Legal = lazy(() => import('./pages/Legal'))
const Privacy = lazy(() => import('./pages/Privacy'))
const NotFound = lazy(() => import('./pages/NotFound'))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) return
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname, hash])
  return null
}

export function App() {
  const location = useLocation()
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-saffron focus:px-4 focus:py-2 focus:text-ink">
        Saltar al contenido
      </a>
      <ScrollToTop />
      <Header />
      <ErrorBoundary>
        <AnimatePresence mode="wait">
          <motion.main
            id="contenido"
            key={location.pathname}
            initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/nosotros" element={<About />} />
                <Route path="/carta" element={<Carta />} />
                <Route path="/galeria" element={<Gallery />} />
                <Route path="/preguntas-frecuentes" element={<Faq />} />
                <Route path="/reservas" element={<Reservas />} />
                <Route path="/aviso-legal" element={<Legal />} />
                <Route path="/privacidad" element={<Privacy />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </motion.main>
        </AnimatePresence>
      </ErrorBoundary>
      <Footer />
      <DemoBanner />
    </>
  )
}
