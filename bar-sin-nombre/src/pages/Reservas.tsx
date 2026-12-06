import { AnimatePresence, m } from 'framer-motion'
import { AlertCircle, Check, MapPin, MessageCircle, Minus, Phone, Plus } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Reveal } from '../components/Reveal'
import { Seo } from '../components/Seo'
import { site, whatsappLink } from '../data/site'

const OPEN = '06:00'
const maxDate = () => {
  const d = new Date()
  d.setDate(d.getDate() + 90)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

type Values = { name: string; phone: string; date: string; time: string; people: number; notes: string; consent: boolean }
type Errors = Partial<Record<keyof Values, string>>

const today = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

function validate(v: Values): Errors {
  const e: Errors = {}
  if (v.name.trim().length < 2) e.name = 'Escribe tu nombre (mínimo 2 letras).'
  const digits = v.phone.replace(/[\s().-]/g, '')
  if (!/^(\+?\d{9,15})$/.test(digits)) e.phone = 'Introduce un teléfono válido, por ejemplo 612 345 678.'
  if (!v.date) e.date = 'Elige un día.'
  else if (v.date < today()) e.date = 'La fecha no puede ser anterior a hoy.'
  else if (v.date > maxDate()) e.date = 'Aceptamos reservas con hasta 90 días de antelación.'
  if (!v.time) e.time = 'Elige una hora.'
  else if (v.time < OPEN) e.time = `Abrimos a partir de las ${OPEN}.`
  if (v.people < 1 || v.people > 30) e.people = 'Entre 1 y 30 personas. Para grupos mayores, llámanos.'
  if (v.notes.length > 400) e.notes = 'Máximo 400 caracteres.'
  if (!v.consent) e.consent = 'Necesitamos tu consentimiento para gestionar la reserva.'
  return e
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
}

function buildMessage(v: Values) {
  return [
    'Hola, quería hacer una reserva en el Bar Sin Nombre:',
    `• Nombre: ${v.name.trim()}`,
    `• Teléfono: ${v.phone.trim()}`,
    `• Día: ${formatDate(v.date)}`,
    `• Hora: ${v.time}`,
    `• Personas: ${v.people}`,
    v.notes.trim() ? `• Comentarios: ${v.notes.trim()}` : '',
    '¡Gracias!',
  ]
    .filter(Boolean)
    .join('\n')
}

function Field({ id, label, error, children, hint }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm text-sand/85">{label}</label>
      {children}
      <AnimatePresence initial={false}>
        {error ? (
          <m.p
            id={`${id}-error`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-2 flex items-center gap-1.5 text-sm text-terra"
          >
            <AlertCircle className="size-3.5 shrink-0" aria-hidden /> {error}
          </m.p>
        ) : hint ? (
          <p className="mt-2 text-xs text-muted">{hint}</p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

const input = (bad?: string) =>
  `w-full rounded-xl border bg-cream/[0.03] px-4 py-3.5 text-cream placeholder:text-muted/70 transition-colors focus:outline-none focus:bg-cream/[0.05] [color-scheme:dark] ${
    bad ? 'border-terra/70 focus:border-terra' : 'border-line focus:border-saffron/70'
  }`

/** El mapa de Google solo se carga si el usuario lo pide: sin cookies de terceros antes del consentimiento y sin 500 KB extra. */
function MapFacade() {
  const [load, setLoad] = useState(false)
  return (
    <div className="relative mt-5 aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-ink-2">
      {load ? (
        <iframe
          title={`Mapa: ${site.name}, ${site.city}`}
          src={site.mapsEmbed}
          referrerPolicy="no-referrer-when-downgrade"
          className="size-full"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <div aria-hidden className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(var(--color-line)_1px,transparent_1px),linear-gradient(90deg,var(--color-line)_1px,transparent_1px)] [background-size:28px_28px]" />
          <div aria-hidden className="absolute top-1/2 left-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-saffron/15 blur-2xl" />
          <div className="relative">
            <MapPin className="mx-auto size-8 text-saffron" aria-hidden />
            <p className="mt-3 text-sm text-sand/75">Al cargar el mapa, Google puede instalar sus propias cookies.</p>
            {import.meta.env.MODE === 'artifact' ? (
              <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block rounded-full border border-line bg-ink/60 px-5 py-2.5 text-sm transition-colors hover:border-saffron hover:text-saffron">
                Abrir en Google Maps
              </a>
            ) : (
              <button type="button" onClick={() => setLoad(true)} className="mt-4 rounded-full border border-line bg-ink/60 px-5 py-2.5 text-sm transition-colors hover:border-saffron hover:text-saffron">
                Mostrar mapa
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function Reservas() {
  const uid = useId()
  const [v, setV] = useState<Values>({ name: '', phone: '', date: '', time: '', people: 2, notes: '', consent: false })
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({})
  const [sent, setSent] = useState<string | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  // Límites de fecha calculados en el navegador (el HTML prerenderizado no conoce la fecha de la visita)
  const [bounds, setBounds] = useState<{ min?: string; max?: string }>({})
  useEffect(() => setBounds({ min: today(), max: maxDate() }), [])
  const toBox = () => requestAnimationFrame(() => boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  const errors = validate(v)
  const show = (k: keyof Values) => (touched[k] ? errors[k] : undefined)
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((s) => ({ ...s, [k]: val }))
  const blur = (k: keyof Values) => () => setTouched((t) => ({ ...t, [k]: true }))
  const aria = (k: keyof Values) => ({
    id: `${uid}-${k}`,
    'aria-invalid': !!show(k),
    'aria-describedby': show(k) ? `${uid}-${k}-error` : undefined,
    onBlur: blur(k),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched({ name: true, phone: true, date: true, time: true, people: true, notes: true, consent: true })
    const errs = validate(v)
    const first = Object.keys(errs)[0] as keyof Values | undefined
    if (first) {
      document.getElementById(`${uid}-${first}`)?.focus()
      return
    }
    const link = whatsappLink(buildMessage(v))
    window.open(link, '_blank', 'noopener,noreferrer')
    setSent(link)
    toBox()
  }

  const reset = () => {
    setV({ name: '', phone: '', date: '', time: '', people: 2, notes: '', consent: false })
    setTouched({})
    setSent(null)
    toBox()
  }

  const errorCount = Object.keys(errors).filter((k) => touched[k as keyof Values]).length

  return (
    <>
      <Seo
        path="/reservas"
        title="Reservas y contacto"
        description="Reserva mesa en el Bar Sin Nombre de Alcalá la Real por WhatsApp o por teléfono: 953 58 21 66 · 636 107 704."
      />
      <PageHeader
        eyebrow="Reservas y contacto"
        title={<>Te guardamos <em className="text-saffron">la mesa</em>.</>}
        intro="Rellena el formulario y se abrirá WhatsApp con tu reserva ya escrita: solo tendrás que enviarla. ¿Prefieres hablar? Llámanos."
      />

      <section className="container-x grid gap-16 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
        <Reveal>
          <div ref={boxRef} className="scroll-mt-28 rounded-[2rem] border border-line bg-ink-2/60 p-6 sm:p-10">
            <AnimatePresence mode="wait">
              {sent ? (
                <m.div key="ok" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" className="py-10 text-center">
                  <m.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                    className="mx-auto grid size-16 place-items-center rounded-full bg-olive/20 text-olive"
                  >
                    <Check className="size-8" />
                  </m.span>
                  <h2 className="display mt-6 text-4xl">¡Casi listo!</h2>
                  <p className="mx-auto mt-4 max-w-md text-sand/75">
                    Hemos abierto WhatsApp con tu reserva para el {formatDate(v.date)} a las {v.time} ({v.people}{' '}
                    {v.people === 1 ? 'persona' : 'personas'}). Pulsa <strong className="text-cream">enviar</strong> en WhatsApp y te confirmaremos enseguida.
                  </p>
                  <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                    <a href={sent} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-saffron px-6 py-3 font-medium text-ink hover:bg-saffron-2">
                      <MessageCircle className="size-4" aria-hidden /> Abrir WhatsApp de nuevo
                    </a>
                    <button type="button" onClick={reset} className="rounded-full border border-line px-6 py-3 hover:bg-cream/5">
                      Hacer otra reserva
                    </button>
                  </div>
                </m.div>
              ) : (
                <m.form key="form" noValidate onSubmit={submit} exit={{ opacity: 0 }} className="grid gap-6 sm:grid-cols-2" aria-label="Formulario de reserva">
                  <div className="sm:col-span-2">
                    <Field id={`${uid}-name`} label="Nombre" error={show('name')}>
                      <input {...aria('name')} autoComplete="name" value={v.name} onChange={(e) => set('name', e.target.value)} placeholder="Tu nombre" className={input(show('name'))} />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field id={`${uid}-phone`} label="Teléfono" error={show('phone')} hint="Lo usaremos solo para confirmar tu reserva.">
                      <input {...aria('phone')} type="tel" inputMode="tel" autoComplete="tel" value={v.phone} onChange={(e) => set('phone', e.target.value)} placeholder="612 345 678" className={input(show('phone'))} />
                    </Field>
                  </div>
                  <Field id={`${uid}-date`} label="Día" error={show('date')}>
                    <input {...aria('date')} type="date" min={bounds.min} max={bounds.max} value={v.date} onChange={(e) => set('date', e.target.value)} className={input(show('date'))} />
                  </Field>
                  <Field id={`${uid}-time`} label="Hora" error={show('time')}>
                    <input {...aria('time')} type="time" step={900} min={OPEN} value={v.time} onChange={(e) => set('time', e.target.value)} className={input(show('time'))} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field id={`${uid}-people`} label="Personas" error={show('people')}>
                      <div className="flex items-center gap-3">
                        <button type="button" aria-label="Una persona menos" disabled={v.people <= 1} onClick={() => set('people', v.people - 1)} className="grid size-12 place-items-center rounded-xl border border-line transition-colors hover:bg-cream/5 disabled:opacity-30">
                          <Minus className="size-4" />
                        </button>
                        <input
                          {...aria('people')}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={30}
                          value={v.people}
                          onChange={(e) => set('people', Number(e.target.value) || 0)}
                          className={`${input(show('people'))} w-24 text-center font-serif text-xl [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
                        />
                        <button type="button" aria-label="Una persona más" disabled={v.people >= 30} onClick={() => set('people', v.people + 1)} className="grid size-12 place-items-center rounded-xl border border-line transition-colors hover:bg-cream/5 disabled:opacity-30">
                          <Plus className="size-4" />
                        </button>
                        <div className="ml-2 hidden flex-wrap gap-1.5 sm:flex">
                          {[2, 4, 6, 8].map((n) => (
                            <button key={n} type="button" onClick={() => set('people', n)} className={`rounded-full px-3 py-1.5 text-sm transition-colors ${v.people === n ? 'bg-cream text-ink' : 'border border-line text-sand/80 hover:bg-cream/5'}`}>
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field id={`${uid}-notes`} label="Comentarios (opcional)" error={show('notes')} hint={`${v.notes.length}/400 · Alergias, terraza, trona, celebración…`}>
                      <textarea {...aria('notes')} rows={4} value={v.notes} onChange={(e) => set('notes', e.target.value)} placeholder="¿Algo que debamos saber?" className={`${input(show('notes'))} resize-none`} />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="flex cursor-pointer items-start gap-3 text-sm text-sand/80">
                      <input
                        {...aria('consent')}
                        type="checkbox"
                        checked={v.consent}
                        onChange={(e) => set('consent', e.target.checked)}
                        className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[var(--color-saffron)]"
                      />
                      <span>
                        Acepto que el Bar Sin Nombre use mis datos para gestionar esta reserva, según la{' '}
                        <Link to="/privacidad" className="text-saffron underline underline-offset-4">política de privacidad</Link>.
                      </span>
                    </label>
                    {show('consent') && (
                      <p id={`${uid}-consent-error`} className="mt-2 flex items-center gap-1.5 text-sm text-terra">
                        <AlertCircle className="size-3.5" aria-hidden /> {show('consent')}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center">
                    <button type="submit" className="group inline-flex items-center justify-center gap-2 rounded-full bg-saffron px-7 py-4 font-medium text-ink shadow-[0_10px_40px_-10px_rgb(232_163_61/0.6)] transition-all hover:bg-saffron-2 active:scale-[0.97]">
                      <MessageCircle className="size-5" aria-hidden />
                      Enviar reserva por WhatsApp
                    </button>
                    <p className="text-sm text-muted" aria-live="polite">
                      {errorCount > 0 ? `Revisa ${errorCount} ${errorCount === 1 ? 'campo' : 'campos'}.` : 'Sin registros ni esperas.'}
                    </p>
                  </div>
                </m.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>

        <aside className="space-y-10">
          <Reveal>
            <p className="eyebrow">Por teléfono</p>
            <ul className="mt-5 space-y-4">
              {site.phones.map((p) => (
                <li key={p.href}>
                  <a href={p.href} className="group flex items-center justify-between gap-4 border-b border-line pb-4">
                    <span>
                      <span className="block text-xs text-muted">{p.label}</span>
                      <span className="font-serif text-3xl tracking-tight transition-colors group-hover:text-saffron">{p.display}</span>
                    </span>
                    <span className="grid size-12 place-items-center rounded-full border border-line transition-all group-hover:border-saffron group-hover:bg-saffron group-hover:text-ink">
                      <Phone className="size-4" aria-hidden />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.05}>
            <p className="eyebrow">Dónde estamos</p>
            <p className="mt-4 text-sand/80">{site.city}, {site.province}. Abrimos desde las {site.opensAt}.</p>
            <MapFacade />
            <a href={site.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm text-sand/80 hover:text-saffron">
              <MapPin className="size-4" aria-hidden /> Cómo llegar con Google Maps
            </a>
          </Reveal>
        </aside>
      </section>
    </>
  )
}
