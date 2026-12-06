/**
 * Datos del negocio. Todo lo que el bar quiera cambiar está aquí.
 * Fuente: ficha de Google Maps (dic. 2026) y la carta actual del local.
 * Pendiente de confirmar con el propietario: dirección exacta y horario completo.
 */
export const site = {
  name: 'Bar Sin Nombre',
  shortName: 'Sin Nombre',
  url: 'https://www.barsinnombre.es', // dominio de ejemplo: cambiar al definitivo
  city: 'Alcalá la Real',
  province: 'Jaén',
  phones: [
    { label: 'Fijo', display: '953 58 21 66', href: 'tel:+34953582166' },
    { label: 'Móvil', display: '636 107 704', href: 'tel:+34636107704' },
  ],
  whatsapp: '34636107704',
  rating: 4.5,
  reviews: 857,
  priceRange: '10–20 €',
  opensAt: '06:00',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Bar+Sin+Nombre+Alcal%C3%A1+la+Real',
  mapsEmbed:
    'https://maps.google.com/maps?q=Bar%20Sin%20Nombre%2C%20Alcal%C3%A1%20la%20Real%2C%20Ja%C3%A9n&z=15&output=embed',
  reviewsUrl:
    'https://www.google.com/maps/search/?api=1&query=Bar+Sin+Nombre+Alcal%C3%A1+la+Real',
} as const

export const nav = [
  { to: '/', label: 'Inicio' },
  { to: '/nosotros', label: 'La casa' },
  { to: '/carta', label: 'Carta' },
  { to: '/galeria', label: 'Galería' },
  { to: '/preguntas-frecuentes', label: 'Preguntas' },
  { to: '/reservas', label: 'Reservas' },
] as const

export const whatsappLink = (text: string) =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`

export type Photo = { src: string; alt: string; caption: string; w: number; h: number }

const p = (name: string) => `${import.meta.env.BASE_URL}img/${name}`
export const photos: Record<string, Photo> = {
  flamenquin: {
    src: p('flamenquin'),
    alt: 'Flamenquín casero cortado en rodajas con patatas fritas, lechuga y tomate',
    caption: 'Flamenquín casero',
    w: 736,
    h: 773,
  },
  croquetas: {
    src: p('croquetas'),
    alt: 'Plato de croquetas caseras con ensalada y patatas, junto a una cerveza Alhambra',
    caption: 'Croquetas caseras',
    w: 645,
    h: 594,
  },
  solomillo: {
    src: p('solomillo'),
    alt: 'Solomillo con salsa de pimienta, tomate a la plancha y patatas fritas',
    caption: 'Solomillo a la pimienta',
    w: 442,
    h: 435,
  },
  fritura: {
    src: p('fritura'),
    alt: 'Pescado frito rebozado con patatas y limón',
    caption: 'Fritura de la casa',
    w: 442,
    h: 437,
  },
  interior: {
    src: p('interior'),
    alt: 'Interior luminoso del bar con barra, botellero y mesas de madera',
    caption: 'Nuestra barra',
    w: 740,
    h: 928,
  },
}
