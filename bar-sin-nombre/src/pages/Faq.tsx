import { CtaBand } from '../components/CtaBand'
import { FaqList } from '../components/FaqList'
import { PageHeader } from '../components/PageHeader'
import { Reveal } from '../components/Reveal'
import { Seo } from '../components/Seo'
import { faqs } from '../data/faq'

export default function Faq() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
  return (
    <>
      <Seo
        path="/preguntas-frecuentes"
        title="Preguntas frecuentes"
        description="Reservas, horarios, precios, alérgenos, terraza y accesibilidad: todo lo que necesitas saber antes de venir al Bar Sin Nombre."
      />
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
      <PageHeader
        eyebrow="Preguntas frecuentes"
        title={<>Todo claro <em className="text-saffron">antes de venir</em>.</>}
        intro="Las dudas que más nos preguntan en la barra. ¿No encuentras la tuya? Llámanos o escríbenos por WhatsApp."
      />
      <section className="container-x">
        <Reveal className="mx-auto max-w-4xl">
          <FaqList items={faqs} />
        </Reveal>
      </section>
      <CtaBand title="¿Más preguntas? Llámanos." />
    </>
  )
}
