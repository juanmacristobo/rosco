// Dónde va cada cosa en el canvas, según dónde se mire.

import { CANVAS_ALTO } from '@/app/lib/config'

export type DisposicionPista = {
  y: number
  ancho: number
  alto: number
  fuenteInicial: number
  fuenteMinima: number
  lineasMax: number
  conFondo: boolean
}

export type RelojTexto = { y: number; tamano: number }

// El tiempo adentro de un círculo que se vacía, con el nombre debajo.
export type RelojCirculo = { x: number; y: number; radio: number; nombreAnchoMax: number }

export type Disposicion = {
  centroY: number
  radio: number
  // Tamaño de las letras respecto de TEMA.radio.
  escalaLetra: number
  reloj: RelojTexto | RelojCirculo
  // Quién juega y los tiempos de todos. null: no se muestran.
  marcador: {
    jugadorAnchoMax: number
    nombreAnchoMax: number
    respondeAnchoMax: number
  } | null
  // null: no se muestra.
  pista: DisposicionPista | null
  // Altura de "Gana…" en los resultados.
  mensajeFinalY: number
  // Sin cámara: color de fondo en lugar del video.
  fondo?: string
  // El cartel de turno entra adentro del rosco. Sin esto, puede pasarlo por arriba.
  turnoAdentro?: { ancho: number; tamano: number }
  // Sin cámara: el cartel de turno y la cuenta regresiva van a un costado, para
  // no tapar la pista, que está adentro del rosco.
  turnoAlCostado?: { x: number; ancho: number }
}

export const COLOR_FONDO_SIN_CAMARA = '#0b1026'

// Con cámara: deja lugar abajo para la pista.
export const DISPOSICION_CELULAR: Disposicion = {
  centroY: 450,
  radio: 360,
  escalaLetra: 1,
  // A la izquierda del rosco, arriba de la pista. En el teléfono lo tapan en parte
  // los botones, que no salen en el video.
  reloj: { x: 266, y: 605, radio: 105, nombreAnchoMax: 380 },
  marcador: {
    // El nombre de arriba no puede pisar el rosco (la Z empieza cerca de x = 840).
    jugadorAnchoMax: 740,
    nombreAnchoMax: 430,
    // La letra más a la izquierda del rosco arranca cerca de x = 568.
    respondeAnchoMax: 500,
  },
  pista: {
    y: 872,
    ancho: 1400,
    alto: 170,
    fuenteInicial: 44,
    fuenteMinima: 32,
    lineasMax: 3,
    conFondo: true,
  },
  mensajeFinalY: 860,
}

// En la tele y en lo que graba la compu: solo el rosco, a todo el alto, y el
// tiempo de quien juega. La cámara se ve por adentro del rosco.
export const DISPOSICION_TV: Disposicion = {
  centroY: CANVAS_ALTO / 2,
  radio: 468,
  escalaLetra: 1.5,
  reloj: { x: 230, y: 835, radio: 125, nombreAnchoMax: 380 },
  marcador: null,
  pista: null,
  mensajeFinalY: 860,
  turnoAdentro: { ancho: 580, tamano: 56 },
}

// Sin cámara: la pista va adentro del rosco. Debajo queda lugar para la respuesta
// del operador, y a los costados para los botones.
export const DISPOSICION_SIN_CAMARA: Disposicion = {
  centroY: CANVAS_ALTO / 2,
  radio: 440,
  escalaLetra: 1.4,
  reloj: { y: 80, tamano: 84 },
  // El rosco es más ancho: los textos de la izquierda tienen menos lugar.
  marcador: { jugadorAnchoMax: 600, nombreAnchoMax: 290, respondeAnchoMax: 400 },
  pista: {
    y: CANVAS_ALTO / 2 - 230,
    ancho: 680,
    alto: 350,
    fuenteInicial: 64,
    fuenteMinima: 34,
    lineasMax: 7,
    conFondo: false,
  },
  // Más arriba, para que el botón de reiniciar no lo tape.
  mensajeFinalY: 700,
  fondo: COLOR_FONDO_SIN_CAMARA,
  turnoAlCostado: { x: 1670, ancho: 420 },
}
