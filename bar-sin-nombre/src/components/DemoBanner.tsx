/**
 * Aviso permanente: esta web es una propuesta de diseño, no la web oficial del bar.
 * Eliminar este componente (y el noindex de index.html y robots.txt) cuando el propietario la apruebe.
 */
export function DemoBanner() {
  return (
    <aside
      aria-label="Aviso de propuesta"
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-3 z-30 flex max-w-[calc(100vw-1.5rem)] items-center gap-2.5 rounded-full border border-saffron/30 bg-ink-2/90 px-4 py-2 text-xs text-sand/85 shadow-2xl backdrop-blur-xl sm:left-5"
    >
      <span className="size-1.5 shrink-0 rounded-full bg-saffron" aria-hidden />
      <p>
        <strong className="font-medium text-cream">Propuesta de diseño</strong> · no es la web oficial del bar
      </p>
    </aside>
  )
}
