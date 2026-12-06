import { site } from '../data/site'

/** Mientras la web sea una propuesta, los títulos lo indican y no hay URL canónica. */
type Props = { title: string; description: string; path: string }

/** React 19 eleva <title>, <meta> y <link> al <head> automáticamente. */
export function Seo({ title, description, path }: Props) {
  const full = `${path === '/' ? title : `${title} · ${site.name}`} · Propuesta`
  return (
    <>
      <title>{full}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={full} />
      <meta property="og:description" content={description} />
    </>
  )
}
