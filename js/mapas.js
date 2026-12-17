// ============================================================
//  Los tres planos de la división
//
//  La vista central es la fotografía aérea oblicua de siempre. A
//  izquierda y derecha se suman dos sectores que quedaban fuera de
//  ese encuadre y en los que también se ejecutan trabajos críticos.
//
//  Este archivo vive aparte de config.js a propósito: cambiar un
//  plano, su nombre o su tamaño no debe obligar a tocar el archivo
//  que guarda las credenciales de la base de datos.
// ============================================================

/**
 *  LIENZO · el sistema de coordenadas interno de Leaflet.
 *
 *  Los tres planos comparten un mismo lienzo de 4032 x 2268 unidades,
 *  y cada fotografía se dibuja centrada dentro de él conservando su
 *  proporción. Esto no es un capricho: el agrupador de marcadores
 *  construye un índice por nivel de zoom y los límites de zoom NO
 *  pueden cambiarse en caliente sin romperlo. Con un lienzo común los
 *  límites se fijan una sola vez al arrancar y ya no se tocan nunca,
 *  por mucho que se cambie de plano.
 *
 *  Las coordenadas de cada trabajo siguen guardándose normalizadas
 *  (0 a 1) y relativas a SU PROPIA fotografía, de modo que mañana se
 *  puede reemplazar cualquiera de las tres imágenes por otra de mejor
 *  resolución sin mover un solo punto.
 */
export const LIENZO = { ancho: 4032, alto: 2268 };

/**
 *  Para renombrar un sector basta con cambiar aquí "nombre" y "corto".
 *  "nombre" es el rótulo completo (botón de salto, ficha, PDF) y
 *  "corto" el distintivo que acompaña a cada tarjeta del listado.
 *
 *  Ojo con las claves: "izquierda" y "derecha" dicen de qué costado
 *  de la pantalla está cada plano, no el punto cardinal. Son las que
 *  viajan a la columna "mapa" de la base de datos y las que acepta la
 *  restricción trabajos_mapa_valido, así que NO se cambian al
 *  renombrar un sector: el sector norte se guarda como 'izquierda' y
 *  el sur como 'derecha'.
 */
export const MAPAS = {
  izquierda: {
    nombre: 'Sector norte',
    corto: 'Norte',
    imagen: 'assets/mapa-izquierda.jpg',
    ancho: 2156,
    alto: 1856
  },
  centro: {
    nombre: 'Vista central',
    corto: 'Central',
    imagen: 'assets/mapa-ventanas.jpg',
    ancho: 4032,
    alto: 2268
  },
  derecha: {
    nombre: 'Sector sur',
    corto: 'Sur',
    imagen: 'assets/mapa-derecha.jpg',
    ancho: 2120,
    alto: 1856
  }
};

/** De izquierda a derecha, tal como se recorren con las flechas. */
export const ORDEN_MAPAS = ['izquierda', 'centro', 'derecha'];

/** El plano que se muestra al abrir la aplicación. */
export const MAPA_INICIAL = 'centro';

/**
 *  Plano al que pertenece un trabajo.
 *
 *  Los registros anteriores a esta versión no tienen la columna, y
 *  todos ellos fueron marcados en la vista central: por eso ese es el
 *  valor por omisión, tanto aquí como en la base de datos.
 */
export const mapaDe = (t) => (t && MAPAS[t.mapa]) ? t.mapa : 'centro';

/** Nombre legible del plano de un trabajo. */
export const nombreMapaDe = (t) => MAPAS[mapaDe(t)].nombre;

/** Nombre breve, para tablas y listados apretados. */
export const cortoMapaDe = (t) => MAPAS[mapaDe(t)].corto;

/** Vecino de un plano: a qué plano lleva la flecha de cada lado.
 *  Devuelve null cuando por ese lado ya no hay nada. */
export function vecino(clave, lado) {
  const i = ORDEN_MAPAS.indexOf(clave);
  if (i === -1) return null;
  const j = lado === 'izquierda' ? i - 1 : i + 1;
  return ORDEN_MAPAS[j] || null;
}

/**
 *  Rectángulo que ocupa una fotografía dentro del lienzo común,
 *  centrada y sin deformarse. Para la vista central coincide con el
 *  lienzo entero; los dos sectores laterales, más cuadrados, quedan
 *  centrados con aire a los costados.
 *
 *  Devuelve las coordenadas de Leaflet: x0 e y0 son la esquina
 *  inferior izquierda, porque en CRS.Simple la latitud crece hacia
 *  arriba.
 */
export function rectDe(clave) {
  const m = MAPAS[clave] || MAPAS.centro;
  const escala = Math.min(LIENZO.ancho / m.ancho, LIENZO.alto / m.alto);
  const ancho = m.ancho * escala;
  const alto = m.alto * escala;
  return {
    x0: (LIENZO.ancho - ancho) / 2,
    y0: (LIENZO.alto - alto) / 2,
    ancho,
    alto
  };
}
