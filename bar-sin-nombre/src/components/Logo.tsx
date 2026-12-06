/** Marca: unos corchetes vacíos, el «nombre» que no hace falta. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 40 40" className="size-8 shrink-0" aria-hidden>
        <path d="M13 8H7v24h6M27 8h6v24h-6" fill="none" stroke="var(--color-saffron)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="20" cy="26" r="2.6" fill="var(--color-cream)" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[1.35rem] italic tracking-tight">Sin Nombre</span>
        <span className="mt-1 text-[0.58rem] tracking-[0.28em] text-muted uppercase">Café · Bar · Alcalá la Real</span>
      </span>
    </span>
  )
}
