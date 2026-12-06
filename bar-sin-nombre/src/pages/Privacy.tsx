import { Seo } from '../components/Seo'
import { site } from '../data/site'
import { LegalLayout } from './LegalLayout'

export default function Privacy() {
  return (
    <>
      <Seo path="/privacidad" title="Política de privacidad y cookies" description="Cómo trata el Bar Sin Nombre los datos personales de las reservas y qué cookies utiliza este sitio." />
      <LegalLayout eyebrow="Privacidad" title="Política de privacidad y cookies">
        <section>
          <h2>1. Responsable del tratamiento</h2>
          <p>{site.name}, {site.city} ({site.province}). Contacto: {site.phones[0].display} · {site.phones[1].display}.</p>
        </section>
        <section>
          <h2>2. Qué datos tratamos y para qué</h2>
          <p>
            Al solicitar una reserva, el formulario prepara un mensaje de WhatsApp con tu nombre, teléfono, fecha, hora,
            número de personas y comentarios. <strong className="text-cream">Este sitio web no guarda ni envía esos datos a ningún servidor</strong>: solo
            los recibimos si tú decides enviar el mensaje. Los usamos únicamente para gestionar tu reserva.
          </p>
        </section>
        <section>
          <h2>3. Base legal y conservación</h2>
          <p>La base legal es tu consentimiento (art. 6.1.a RGPD). Conservamos los datos el tiempo necesario para gestionar la reserva y los eliminamos después, salvo obligación legal.</p>
        </section>
        <section>
          <h2>4. Destinatarios</h2>
          <p>No cedemos tus datos a terceros. La comunicación se realiza a través de WhatsApp (Meta Platforms), sujeta a su propia política de privacidad.</p>
        </section>
        <section>
          <h2>5. Tus derechos</h2>
          <p>Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad contactando con nosotros por teléfono o en el propio local. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
        </section>
        <section>
          <h2>6. Cookies</h2>
          <p>
            Este sitio no utiliza cookies de analítica ni de publicidad. Solo usa almacenamiento técnico de sesión para recordar
            que has cerrado un aviso. El mapa integrado de Google Maps, al cargarse, puede instalar cookies propias de Google,
            reguladas por su política.
          </p>
        </section>
      </LegalLayout>
    </>
  )
}
