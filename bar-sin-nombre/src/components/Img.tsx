import type { Photo } from '../data/site'

type Props = { photo: Photo; className?: string; sizes?: string; priority?: boolean }

const set = (p: Photo, ext: string) =>
  `${p.src}-160.${ext} 160w, ${p.src}-480.${ext} ${Math.min(480, p.w)}w, ${p.src}-960.${ext} ${Math.min(960, p.w)}w`

/**
 * Imagen responsive: AVIF (≈40 % más ligera) con WebP de respaldo, tres tamaños,
 * dimensiones reservadas (CLS 0) y lazy loading salvo para la imagen principal.
 */
export function Img({ photo, className = '', sizes = '(min-width: 1024px) 50vw, 100vw', priority }: Props) {
  return (
    <picture>
      {import.meta.env.MODE !== 'artifact' && <source type="image/avif" srcSet={set(photo, 'avif')} sizes={sizes} />}
      <img
        src={`${photo.src}-960.webp`}
        srcSet={set(photo, 'webp')}
        sizes={sizes}
        alt={photo.alt}
        width={photo.w}
        height={photo.h}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        className={`h-full w-full object-cover ${className}`}
      />
    </picture>
  )
}
