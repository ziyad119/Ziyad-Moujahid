import { site } from '../data/site'

type Props = { title: string; description: string; path: string }

/** React 19 eleva <title>, <meta> y <link> al <head> automáticamente. */
export function Seo({ title, description, path }: Props) {
  const full = path === '/' ? title : `${title} · ${site.name}`
  const url = `${site.url}${path}`
  return (
    <>
      <title>{full}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={full} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
    </>
  )
}
