/** Carta transcrita de la versión más reciente del local. Precios con IVA incluido. */
export type Dish = {
  name: string
  price?: string // undefined = consultar en el local
  note?: string
  tags?: ('casero' | 'para compartir' | 'del mar' | 'favorito')[]
}
export type Section = { id: string; title: string; intro: string; dishes: Dish[] }

export const menu: Section[] = [
  {
    id: 'para-picar',
    title: 'Embutidos y algo para picar',
    intro: 'Para abrir boca, compartir y alargar la sobremesa.',
    dishes: [
      { name: 'Paté de perdiz', price: '7,50' },
      { name: 'Ración de jamón', price: '10,00', tags: ['para compartir'] },
      { name: 'Surtido de embutidos', price: '15,00', tags: ['para compartir'] },
      { name: 'Ración de jamón y queso', price: '15,00', tags: ['para compartir'] },
      { name: 'Lomo de orza', price: '12,00', tags: ['casero'] },
      { name: 'Croquetas caseras de jamón', price: '10,00', tags: ['casero', 'favorito'] },
      { name: 'Croquetas caseras de espinacas', price: '10,00', tags: ['casero'] },
      { name: 'Callos', price: '8,50', tags: ['casero'] },
      { name: 'Alcachofas fritas', price: '10,00' },
      { name: 'Alcachofas salteadas con jamón', price: '10,00' },
    ],
  },
  {
    id: 'revueltos-ensaladas',
    title: 'Revueltos y ensaladas',
    intro: 'Producto de temporada y huevos bien cuajados, como en casa.',
    dishes: [
      { name: 'Ensalada mixta', note: 'Precio según comensales' },
      { name: 'Tomate aliñado', price: '6,50' },
      { name: 'Melva con tomate', price: '9,00', tags: ['del mar'] },
      { name: 'Ensalada de brotes tiernos con frutos secos y queso', price: '9,50' },
      { name: 'Ensalada de pimientos con ventresca y gambas', price: '10,50', tags: ['del mar'] },
      { name: 'Habitas baby con huevos y jamón', price: '11,00' },
      { name: 'Revuelto de bacalao', price: '9,50', tags: ['del mar'] },
      { name: 'Revuelto de espárragos con jamón', price: '9,50' },
    ],
  },
  {
    id: 'carnes',
    title: 'Carnes',
    intro: 'A la plancha, al ajillo o empanadas, con el punto de siempre.',
    dishes: [
      { name: 'Lomo al ajillo', price: '11,00' },
      { name: 'Flamenquín casero', price: '10,50', tags: ['casero', 'favorito'] },
      { name: 'Flamenquín casero serranito', price: '10,50', tags: ['casero'] },
      { name: 'Entrecot de ternera', price: '16,50' },
      { name: 'Presa Duroc', price: '13,00' },
      { name: 'Alas de pollo', price: '10,00' },
      { name: 'Pechuga de pollo a la plancha', price: '9,50' },
      { name: 'Pechuga de pollo empanada', price: '9,50' },
      { name: 'San Jacobo de lomo casero', price: '11,00', tags: ['casero'] },
      { name: 'Choto al ajillo', price: '16,50' },
      { name: 'Solomillo a la pimienta o al roquefort', price: '12,00', tags: ['favorito'] },
    ],
  },
  {
    id: 'pescados',
    title: 'Pescados',
    intro: 'Fritura andaluza y plancha. Pregunta por el precio del día.',
    dishes: [
      { name: 'Calamares', price: '12,50', tags: ['del mar'] },
      { name: 'Calamares a la plancha', price: '13,50', tags: ['del mar'] },
      { name: 'Patillas de calamar', price: '9,00', tags: ['del mar'] },
      { name: 'Puntillitas', price: '13,50', tags: ['del mar'] },
      { name: 'Bacalao', price: '14,00', tags: ['del mar'] },
      { name: 'Cazón en adobo', tags: ['del mar'] },
      { name: 'Boquerones', tags: ['del mar'] },
      { name: 'Gambas al pil-pil', tags: ['del mar'] },
      { name: 'Gamba blanca a la plancha', tags: ['del mar'] },
      { name: 'Gambón a la plancha', tags: ['del mar'] },
    ],
  },
  {
    id: 'roscas-bocadillos',
    title: 'Roscas y bocadillos',
    intro:
      'Rosca: pan gallego 10,50 € · baguette 8,50 €. Bocadillo: pan gallego 3,90 € · baguette 4,00 €. Elige tu relleno.',
    dishes: [
      { name: '1 · Salsa de tomate, jamón cocido, orégano y mozzarella' },
      { name: '2 · Lomo, jamón, pimientos verdes y queso', note: 'Queso normal o roquefort' },
      { name: '3 · Tomate en rodajas, salmón y queso Philadelphia' },
      { name: '4 · Pollo, bacon y salsa de yogur' },
      { name: '5 · Pollo, lechuga y salsa César' },
      { name: '6 · Lomo, bacon, queso y tomate', note: 'Queso normal o roquefort' },
      { name: '7 · Perrito: salchicha de pollo, queso y cebolla crispy' },
      { name: 'Suplemento de patatas', price: '0,80' },
      { name: 'Suplemento de alioli', price: '0,80' },
    ],
  },
  {
    id: 'sandwiches',
    title: 'Sándwiches',
    intro: 'Rápidos, calientes y bien hechos.',
    dishes: [
      { name: 'Mixto', note: 'Jamón cocido y queso', price: '2,80' },
      { name: 'Mixto con tomate y lechuga', price: '3,20' },
      { name: 'Nº 2 con huevo o bacon', price: '3,50' },
      { name: 'Completo', note: 'Nº 2 con huevo y bacon', price: '3,90' },
      { name: 'Pollo', note: 'Pollo, queso, tomate y lechuga', price: '3,90' },
      { name: 'Vegetal con atún', price: '3,70' },
    ],
  },
  {
    id: 'hamburguesas',
    title: 'Hamburguesas',
    intro: 'De la clásica a la de ternera y buey.',
    dishes: [
      { name: 'Normal', note: 'Carne, tomate, lechuga, cebolla y queso', price: '3,50' },
      { name: 'Completa', note: 'Normal con bacon y huevo', price: '3,90' },
      { name: 'Súper completa', note: 'Completa con lomo y pepinillos', price: '4,50' },
      { name: 'Hamburguesa de ternera', note: 'Ternera y buey, tomate y mezclum', price: '7,50', tags: ['favorito'] },
      { name: 'Ración de patatas', price: '2,50' },
      { name: 'Media ración de patatas', price: '1,50' },
    ],
  },
  {
    id: 'postres',
    title: 'Postres',
    intro: 'Para terminar con algo dulce.',
    dishes: [
      { name: 'Tarta de la abuela', price: '4,00', tags: ['casero'] },
      { name: 'Tarta de queso', price: '4,50' },
      { name: 'Pudin', price: '4,00' },
      { name: 'Coulant de chocolate', price: '4,50' },
      { name: 'Tarta de whisky', price: '4,50' },
      { name: 'Crema catalana', price: '4,70' },
      { name: 'Tarta de coco y dulce de leche', price: '4,50' },
    ],
  },
]

export const signatureDishes = [
  { name: 'Flamenquín casero', price: '10,50', photo: 'flamenquin', line: 'Lomo, jamón y un empanado crujiente hecho a mano.' },
  { name: 'Croquetas caseras', price: '10,00', photo: 'croquetas', line: 'De jamón o de espinacas. Cremosas por dentro.' },
  { name: 'Solomillo pimienta o roquefort', price: '12,00', photo: 'solomillo', line: 'La salsa de la casa, con patatas de verdad.' },
  { name: 'Fritura andaluza', price: 'desde 9,00', photo: 'fritura', line: 'Calamares, puntillitas, bacalao o cazón en adobo.' },
] as const
