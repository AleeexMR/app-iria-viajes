// Lo que más apetece tocar está aquí. Ojo: en GitHub Pages este archivo lo puede leer cualquiera.
window.CONFIG = {
  titulo: 'Cordada',
  firma: 'De Iria y Alejandro',
  // Los correos tienen que ser los mismos que en Firebase (los de El Trono Final sirven).
  // La tinta es el color de cada uno en las fichas y en la cuerda.
  personas: [
    { nombre: 'Iria',      correo: 'iria.sousa.is@gmail.com',      tinta: '#e06000' },
    { nombre: 'Alejandro', correo: 'alexmr39700@gmail.com', tinta: '#2f5bd0' },
  ],
  // De aquí sale la cuerda. Cambia las coordenadas por las de vuestro rocódromo.
  origen: { nombre: 'El rocódromo', lat: 40.4168, lon: -3.7038, titulo: 'Aquí empezó todo',
    texto: 'Principios de 2026. Dos personas con las manos llenas de magnesio.\n\nDe este punto sale la cuerda, y pasa por cada sitio al que vamos juntos.' },
  // Se ponen con un toque la primera vez. La fecha solo cuenta el mes, hasta que pongáis la buena.
  historia: [
    { id: 'h-llanes',   nombre: 'Llanes',                 lat: 43.4198, lon: -4.7549, mes: '2026-07', viaje: '' },
    { id: 'h-santiago', nombre: 'Santiago de Compostela', lat: 42.8782, lon: -8.5448, mes: '2026-10', viaje: 'Galicia' },
    { id: 'h-coruna',   nombre: 'A Coruña',               lat: 43.3713, lon: -8.396,  mes: '2026-10', viaje: 'Galicia' },
    { id: 'h-toledo',   nombre: 'Toledo',                 lat: 39.8628, lon: -4.0273, mes: '2026-11', viaje: '' },
  ],
  // true: la nota del otro no se ve hasta que pones la tuya. false: se ve siempre.
  notaCiega: true,
  // [nota mínima, calificación del tribunal]
  calificaciones: [
    [1.0, 'No apto'],
    [2.5, 'Apto por los pelos'],
    [3.2, 'Plaza en prácticas'],
    [3.8, 'Plaza fija'],
    [4.5, 'Destino soñado'],
    [5.0, 'Número uno de la promoción'],
  ],
  // [sitios visitados, rango de la cordada]
  rangos: [
    [0,  'A pie de vía'],
    [1,  'Primer largo'],
    [5,  'Cordada con tablas'],
    [12, 'Vía de varios largos'],
    [25, 'Gran pared'],
    [50, 'Ochomil'],
  ],
  // [clave, asignatura]. Se puede cambiar el nombre, pero no la clave.
  asignaturas: [
    ['comida', 'Comida'],
    ['paisaje', 'Paisaje'],
    ['planes', 'Planes'],
    ['dormir', 'Alojamiento'],
  ],
  // [clave, lo que hubo en el viaje]
  hubo: [
    ['libro', 'Fuimos con libro'],
    ['escalada', 'Escalamos'],
    ['correr', 'Salimos a correr'],
    ['bruma', 'Hubo niebla'],
    ['concierto', 'Concierto'],
  ],
  // Ideas que salen cuando vas a dejarle una pregunta al otro.
  preguntas: [
    '¿Qué momento de aquí repetirías tal cual?',
    '¿En qué pensabas cuando te quedaste en silencio?',
    '¿Qué foto no hicimos y tendríamos que haber hecho?',
    '¿Qué has descubierto de mí en este viaje?',
    'Si viviéramos aquí, ¿cómo sería un martes?',
  ],
};
