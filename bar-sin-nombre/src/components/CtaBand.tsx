import { site } from '../data/site'
import { Button } from './Button'
import { Reveal } from './Reveal'

export function CtaBand({ title = '¿Te guardamos mesa?' }: { title?: string }) {
  return (
    <section className="container-x mt-32">
      <Reveal>
        <div className="grain relative overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-ink-3 via-ink-2 to-ink px-6 py-16 sm:px-14 sm:py-20">
          <div aria-hidden className="absolute -right-24 -bottom-24 size-96 rounded-full bg-saffron/20 blur-[100px]" />
          <div aria-hidden className="absolute -top-20 left-1/3 size-72 rounded-full bg-olive/15 blur-[100px]" />
          <div className="relative grid items-end gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="eyebrow">Reservas</p>
              <h2 className="display mt-4 text-[clamp(2.4rem,6vw,4.75rem)]">{title}</h2>
              <p className="mt-5 max-w-lg text-sand/75">
                Llámanos o envíanos tu reserva por WhatsApp en menos de un minuto. Te confirmamos enseguida.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <Button to="/reservas">Reservar mesa</Button>
              <Button href={site.phones[1].href} variant="ghost" icon={false}>
                Llamar {site.phones[1].display}
              </Button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
