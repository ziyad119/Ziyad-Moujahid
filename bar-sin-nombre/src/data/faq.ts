import { site } from './site'

export const faqs = [
  {
    q: '¿Hace falta reservar?',
    a: `No es obligatorio, pero en fines de semana y a la hora de comer se llena rápido. Puedes reservar llamando al ${site.phones[0].display} o al ${site.phones[1].display}, o enviarnos la reserva por WhatsApp desde la página de reservas.`,
  },
  {
    q: '¿A qué hora abrís?',
    a: `Abrimos temprano, desde las ${site.opensAt}, para los desayunos. El horario completo y los festivos están siempre actualizados en nuestra ficha de Google Maps.`,
  },
  {
    q: '¿Cuánto cuesta comer?',
    a: `El precio medio está entre 10 y 20 € por persona. Hay bocadillos desde 3,90 €, hamburguesas desde 3,50 € y raciones para compartir entre 7,50 y 16,50 €.`,
  },
  {
    q: '¿Tenéis información sobre alérgenos?',
    a: 'Sí. Todos los platos de nuestra carta indican sus alérgenos. Si tienes alguna alergia o intolerancia, díselo al personal antes de pedir y te aconsejaremos.',
  },
  {
    q: '¿Tenéis terraza?',
    a: 'Sí, contamos con terraza climatizada, para disfrutarla tanto en invierno como en verano.',
  },
  {
    q: '¿El local es accesible?',
    a: 'Sí, la entrada es accesible para personas en silla de ruedas.',
  },
  {
    q: '¿Puedo pedir para llevar?',
    a: 'Consúltanos por teléfono o WhatsApp. Los bocadillos, roscas y hamburguesas son ideales para llevar.',
  },
  {
    q: '¿Organizáis comidas de grupo o celebraciones?',
    a: 'Escríbenos con el número de personas y la fecha. Te propondremos raciones para compartir adaptadas a tu grupo.',
  },
]
