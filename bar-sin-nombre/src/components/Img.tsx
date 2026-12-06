import type { Photo } from '../data/site'

type Props = { photo: Photo; className?: string; sizes?: string; priority?: boolean }

/** Imagen WebP responsive con lazy loading y dimensiones reservadas (sin saltos de diseño). */
export function Img({ photo, className = '', sizes = '(min-width: 1024px) 50vw, 100vw', priority }: Props) {
  return (
    <img
      src={`${photo.src}-960.webp`}
      srcSet={`${photo.src}-480.webp 480w, ${photo.src}-960.webp 960w`}
      sizes={sizes}
      alt={photo.alt}
      width={photo.w}
      height={photo.h}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      className={`h-full w-full object-cover ${className}`}
    />
  )
}
