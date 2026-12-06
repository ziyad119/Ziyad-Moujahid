import { Seo } from '../components/Seo'
import { site } from '../data/site'
import { LegalLayout } from './LegalLayout'

export default function Legal() {
  return (
    <>
      <Seo path="/aviso-legal" title="Aviso legal" description="Aviso legal y condiciones de uso del sitio web del Bar Sin Nombre." />
      <LegalLayout eyebrow="Legal" title="Aviso legal y condiciones de uso">
        <section>
          <h2>1. Titular del sitio web</h2>
          <p>
            En cumplimiento de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico
            (LSSI-CE), se informa de que este sitio web pertenece a {site.name}, con domicilio en {site.city} ({site.province}).
            Teléfonos de contacto: {site.phones.map((p) => p.display).join(' y ')}.
          </p>
          <p className="mt-3 text-sm text-muted">[Razón social, NIF y dirección completa del titular: pendientes de completar por el propietario.]</p>
        </section>
        <section>
          <h2>2. Objeto</h2>
          <p>Este sitio web ofrece información sobre el establecimiento, su carta, precios y medios para solicitar reservas. No se realizan ventas ni cobros en línea.</p>
        </section>
        <section>
          <h2>3. Condiciones de uso</h2>
          <ul>
            <li>El acceso al sitio es gratuito y no requiere registro.</li>
            <li>El usuario se compromete a hacer un uso lícito del sitio y de sus contenidos.</li>
            <li>Los precios y la carta son orientativos y pueden variar. Prevalecen los vigentes en el local.</li>
            <li>Las reservas solicitadas por WhatsApp o teléfono no son firmes hasta que el establecimiento las confirma.</li>
          </ul>
        </section>
        <section>
          <h2>4. Propiedad intelectual</h2>
          <p>Los textos, el diseño y la marca de este sitio pertenecen a su titular o se usan con autorización. Queda prohibida su reproducción sin permiso expreso.</p>
        </section>
        <section>
          <h2>5. Responsabilidad y enlaces</h2>
          <p>El titular no se hace responsable de los contenidos de sitios de terceros enlazados, como Google Maps o WhatsApp, que se rigen por sus propias condiciones.</p>
        </section>
        <section>
          <h2>6. Legislación aplicable</h2>
          <p>Estas condiciones se rigen por la legislación española. Para cualquier controversia, las partes se someten a los juzgados y tribunales que correspondan conforme a la normativa vigente.</p>
        </section>
      </LegalLayout>
    </>
  )
}
