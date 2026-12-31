import type { EstadoLetra } from '@/app/lib/juego/juego'

export const COLOR_TEXTO = '#ffffff'
export const COLOR_TEXTO_SECUNDARIO = 'rgba(255, 255, 255, 0.75)'
export const COLOR_DESTACADO = '#ffd60a'
export const COLOR_ALERTA = '#ff3b30'
export const COLOR_CONTORNO = 'rgba(0, 0, 0, 0.85)'

// El círculo del tiempo.
export const TEMA_RELOJ = {
  // Respecto del radio.
  grosorAnillo: 0.13,
  anillo: '#d5d6ea',
  anilloVacio: '#f73b76',
  centro: '#ff5c8d',
  borde: '#a1083b',
  fondoNombre: '#0b1354',
  sombra: 'rgba(0, 0, 0, 0.45)',
}

type Sombra = { color: string; difuminado: number; offsetY: number }

type TemaLetras = {
  radio: number
  escalaActiva: number
  // Tamaño del texto respecto del radio.
  texto: { escala: number; color: string; offsetY: number; sombra: Sombra }
  borde: { color: string; grosor: number }
  bordeActivo: { color: string; grosor: number }
  sombra: Sombra
  brillo: { color: string; colorFin: string; hasta: number }
  estados: Record<EstadoLetra, { centro: string; borde: string }>
}

// Todo el aspecto de las letras del rosco se ajusta desde acá.
export const TEMA: TemaLetras = {
  radio: 32,
  escalaActiva: 1.25,
  texto: {
    escala: 0.92,
    color: '#ffffff',
    offsetY: 1,
    sombra: { color: 'rgba(0, 0, 0, 0.3)', difuminado: 4, offsetY: 2 },
  },
  borde: { color: 'rgba(255, 226, 163, 0.95)', grosor: 2.5 },
  bordeActivo: { color: '#ffd75e', grosor: 7 },
  sombra: { color: 'rgba(0, 0, 0, 0.45)', difuminado: 10, offsetY: 4 },
  brillo: {
    color: 'rgba(255, 255, 255, 0.24)',
    colorFin: 'rgba(255, 255, 255, 0)',
    hasta: 0.58,
  },
  estados: {
    pendiente: { centro: '#2f6ae0', borde: '#123a8f' },
    correcta: { centro: '#4bdc7a', borde: '#128a3c' },
    error: { centro: '#ff5a66', borde: '#a11224' },
    pasapalabra: { centro: '#ffd257', borde: '#a87200' },
  },
}
