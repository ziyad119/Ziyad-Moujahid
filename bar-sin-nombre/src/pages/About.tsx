import { Accessibility, Coffee, Sun, ThermometerSun } from 'lucide-react'
import { CtaBand } from '../components/CtaBand'
import { Img } from '../components/Img'
import { PageHeader } from '../components/PageHeader'
import { Reveal } from '../components/Reveal'
import { Seo } from '../components/Seo'
import { photos, site } from '../data/site'

const day = [
  { time: '06:00', title: 'Café y desayunos', text: 'Abrimos cuando la ciudad todavía duerme. Café recién hecho para empezar el día con fuerza.' },
  { time: '11:00', title: 'Roscas y bocadillos', text: 'Pan gallego o baguette, siete rellenos y el tuyo propio. El almuerzo de media mañana, resuelto.' },
  { time: '14:00', title: 'Raciones al centro', text: 'Croquetas caseras, flamenquín, fritura andaluza y carnes a la plancha para compartir.' },
  { time: '20:00', title: 'Tapas y sobremesa', text: 'Una caña bien tirada, buena compañía y la terraza climatizada como punto de encuentro.' },
]

const facts = [
  { icon: Sun, label: `Abrimos a las ${site.opensAt}` },
  { icon: ThermometerSun, label: 'Terraza climatizada' },
  { icon: Accessibility, label: 'Acceso para silla de ruedas' },
  { icon: Coffee, label: 'Desayunos, comidas y cenas' },
]

export default function About() {
  return (
    <>
      <Seo
        path="/nosotros"
        title="La casa"
        description="Conoce el Bar Sin Nombre de Alcalá la Real: un bar de los de siempre, con cocina casera, terraza climatizada y abierto desde las 6:00."
      />
      <PageHeader
        eyebrow="La casa"
        title={<>Sin nombre. <em className="text-saffron">Con historia.</em></>}
        intro={`Un café bar de barrio en ${site.city} que se ha ganado a su gente plato a plato, sin más carta de presentación que lo que sale de su cocina.`}
      />

      <section className="container-x grid gap-14 lg:grid-cols-12">
        <Reveal className="lg:col-span-7">
          <div className="aspect-[4/5] overflow-hidden rounded-[2rem] sm:aspect-[16/11]">
            <Img photo={photos.interior} sizes="(min-width:1024px) 58vw, 100vw" />
          </div>
        </Reveal>
        <div className="flex flex-col justify-end lg:col-span-5">
          <Reveal>
            <p className="font-serif text-3xl leading-snug tracking-tight sm:text-4xl">
              «El nombre es lo de menos. Lo importante es que la gente vuelva.»
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-8 leading-relaxed text-sand/75">
              Nos llamamos así porque nunca nos hizo falta otro nombre. Lo que nos define es una barra siempre
              limpia, una cocina que trabaja con recetas de casa y un trato cercano, de tú a tú. Con {site.reviews}
              {' '}reseñas y una media de {site.rating.toString().replace('.', ',')} estrellas en Google, nuestros clientes
              lo explican mejor que nosotros.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="container-x mt-32">
        <Reveal><p className="eyebrow">Un día en el bar</p></Reveal>
        <Reveal delay={0.05}><h2 className="display mt-5 text-[clamp(2.4rem,5vw,4.25rem)]">De la primera taza a la última caña.</h2></Reveal>
        <ol className="relative mt-16 grid gap-12 md:grid-cols-4 md:gap-8">
          <div aria-hidden className="absolute top-[0.55rem] right-0 left-0 hidden h-px bg-gradient-to-r from-saffron via-line to-transparent md:block" />
          {day.map((d, i) => (
            <Reveal as="li" key={d.time} delay={i * 0.1} className="relative pl-8 md:pl-0">
              <span aria-hidden className="absolute top-1.5 left-0 size-3 rounded-full bg-saffron ring-4 ring-ink md:relative md:top-0 md:block" />
              <p className="mt-0 font-serif text-4xl text-saffron md:mt-8">{d.time}</p>
              <h3 className="mt-3 text-lg font-medium">{d.title}</h3>
              <p className="mt-2 leading-relaxed text-sand/70">{d.text}</p>
            </Reveal>
          ))}
        </ol>
        <p className="mt-10 text-xs text-muted">Horas orientativas. Consulta el horario actualizado en Google Maps.</p>
      </section>

      <section className="container-x mt-32 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {facts.map((f, i) => (
          <Reveal key={f.label} delay={i * 0.06}>
            <div className="flex h-full items-center gap-4 border-t border-line pt-6">
              <f.icon className="size-6 shrink-0 text-saffron" strokeWidth={1.5} aria-hidden />
              <p className="text-sand/85">{f.label}</p>
            </div>
          </Reveal>
        ))}
      </section>

      <CtaBand title="Ven a conocernos." />
    </>
  )
}
