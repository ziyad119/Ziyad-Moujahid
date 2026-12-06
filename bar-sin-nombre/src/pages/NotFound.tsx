import { Button } from '../components/Button'
import { Seo } from '../components/Seo'

export default function NotFound() {
  return (
    <>
      <Seo path="/404" title="Página no encontrada" description="La página que buscas no existe." />
      <meta name="robots" content="noindex" />
      <section className="container-x grid min-h-[80vh] place-items-center pt-28 text-center">
        <div>
          <p aria-hidden data-text="404" className="wordmark display text-[clamp(7rem,25vw,16rem)] text-cream/10" />
          <h1 className="display -mt-6 text-4xl sm:text-5xl">Esta página tampoco tiene nombre.</h1>
          <p className="mx-auto mt-5 max-w-md text-sand/70">Puede que el enlace esté mal escrito o que la página ya no exista.</p>
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Button to="/">Volver al inicio</Button>
            <Button to="/carta" variant="ghost">Ver la carta</Button>
          </div>
        </div>
      </section>
    </>
  )
}
