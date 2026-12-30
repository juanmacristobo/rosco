import type { CSSProperties } from 'react'

// Distancia a un borde de la pantalla, sin contar el notch ni la barra de iOS.
export function desdeBorde(lado: 'top' | 'right' | 'bottom' | 'left', px: number): string {
  return `calc(env(safe-area-inset-${lado}, 0px) + ${px}px)`
}

// Sin cámara, los botones ocupan el lugar que deja libre el rosco a cada lado.
const ANCHO_COSTADO =
  'clamp(128px, calc(50vw - 47dvh - 24px - max(env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px))), 260px)'

const IZQUIERDA: CSSProperties = {
  position: 'absolute',
  left: desdeBorde('left', 16),
  bottom: desdeBorde('bottom', 104),
  zIndex: 4,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

const DERECHA: CSSProperties = {
  position: 'absolute',
  right: desdeBorde('right', 16),
  bottom: desdeBorde('bottom', 104),
  zIndex: 4,
}

const CENTRO_ABAJO: CSSProperties = {
  position: 'absolute',
  left: '50%',
  transform: 'translateX(-50%)',
  bottom: desdeBorde('bottom', 96),
  zIndex: 4,
}

const CENTRO_ROSCO: CSSProperties = {
  position: 'absolute',
  left: '50%',
  top: '50%',
  transform: 'translate(-50%, -50%)',
  zIndex: 4,
  width: 'min(50dvh, 28vw)',
  minHeight: 64,
  padding: '8px 12px',
  fontSize: 20,
}

// Lugar y tamaño de los botones del juego en cada modo.
export type Posiciones = {
  // Error y Pasapalabra.
  columna: CSSProperties
  // Lo que se puede hacer antes de iniciar.
  opciones: CSSProperties
  opcion: CSSProperties
  iniciar: CSSProperties
  empezarTurno: CSSProperties
  jugada: CSSProperties
  correcta: CSSProperties
  reiniciar: CSSProperties
}

const REINICIAR: CSSProperties = {
  ...CENTRO_ABAJO,
  minWidth: 220,
  minHeight: 68,
  padding: '0 28px',
  fontSize: 24,
}

export const POSICIONES_CON_CAMARA: Posiciones = {
  columna: IZQUIERDA,
  opciones: IZQUIERDA,
  opcion: {},
  iniciar: { ...CENTRO_ABAJO, minWidth: 300, minHeight: 78, padding: '0 32px', fontSize: 28 },
  empezarTurno: { ...CENTRO_ABAJO, minWidth: 360, minHeight: 84, padding: '0 28px', fontSize: 26 },
  jugada: { minWidth: 150, minHeight: 72, padding: '0 16px', fontSize: 21 },
  correcta: { ...DERECHA, minWidth: 188, minHeight: 112, padding: '0 20px', fontSize: 28 },
  reiniciar: REINICIAR,
}

export const POSICIONES_SIN_CAMARA: Posiciones = {
  columna: { ...IZQUIERDA, bottom: desdeBorde('bottom', 76), width: ANCHO_COSTADO },
  opciones: {
    ...IZQUIERDA,
    left: desdeBorde('left', 4),
    bottom: desdeBorde('bottom', 76),
    width: 'min(132px, 18vw)',
  },
  opcion: { width: '100%', height: 44, padding: '0 4px', fontSize: 14, lineHeight: 1.15 },
  iniciar: CENTRO_ROSCO,
  empezarTurno: CENTRO_ROSCO,
  jugada: { width: '100%', minHeight: 72, padding: '0 4px', fontSize: 19 },
  correcta: {
    ...DERECHA,
    bottom: desdeBorde('bottom', 76),
    width: ANCHO_COSTADO,
    // Tan alto como Error y Pasapalabra juntos.
    minHeight: 156,
    padding: '0 4px',
    fontSize: 26,
  },
  // Más abajo que con cámara, para no tapar quién ganó.
  reiniciar: { ...REINICIAR, bottom: desdeBorde('bottom', 8) },
}
