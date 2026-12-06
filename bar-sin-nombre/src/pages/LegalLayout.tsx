import type { ReactNode } from 'react'
import { PageHeader } from '../components/PageHeader'

export function LegalLayout({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} intro="Última actualización: diciembre de 2026." />
      <article className="container-x">
        <div className="max-w-3xl space-y-10 leading-relaxed text-sand/80 [&_h2]:mb-3 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-cream [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
          {children}
        </div>
      </article>
    </>
  )
}
