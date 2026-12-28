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

export type Disposicion = {
  centroY: number
  radio: number
  // Tamaño de las letras respecto de TEMA.radio.
  escalaLetra: number
  jugadorAnchoMax: number
  marcadorNombreAnchoMax: number
  respondeAnchoMax: number
  pista: DisposicionPista
  // Altura de "Gana…" en los resultados.
  mensajeFinalY: number
  // Sin cámara: color de fondo en lugar del video.
  fondo?: string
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
  // El nombre de arriba no puede pisar el rosco (la Z empieza cerca de x = 840).
  jugadorAnchoMax: 740,
  marcadorNombreAnchoMax: 430,
  // La letra más a la izquierda del rosco arranca cerca de x = 568.
  respondeAnchoMax: 500,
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

// En la tele: el rosco usa todo el alto y la pista va adentro.
export const DISPOSICION_TV: Disposicion = {
  centroY: CANVAS_ALTO / 2,
  radio: 468,
  escalaLetra: 1.5,
  // El rosco es más ancho: los textos de la izquierda tienen menos lugar.
  jugadorAnchoMax: 560,
  marcadorNombreAnchoMax: 270,
  respondeAnchoMax: 380,
  pista: {
    y: CANVAS_ALTO / 2 - 230,
    ancho: 740,
    alto: 460,
    fuenteInicial: 64,
    fuenteMinima: 34,
    lineasMax: 8,
    conFondo: false,
  },
  mensajeFinalY: 860,
}

// Sin cámara: como en la tele, pero debajo de la pista queda lugar para la
// respuesta del operador, y a los costados para los botones.
export const DISPOSICION_SIN_CAMARA: Disposicion = {
  centroY: CANVAS_ALTO / 2,
  radio: 440,
  escalaLetra: 1.4,
  jugadorAnchoMax: 600,
  marcadorNombreAnchoMax: 290,
  respondeAnchoMax: 400,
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
