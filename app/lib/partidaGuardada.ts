import type { Juego } from './juego'

// La partida en curso se guarda en localStorage (es chica y serializable) para
// poder retomarla si Safari se cierra en el medio. Los videos nunca van acá.
export const CLAVE_PARTIDA = 'rosco-partida'

function esJuegoValido(datos: unknown): datos is Juego {
  if (!datos || typeof datos !== 'object') return false
  const juego = datos as Partial<Juego>

  return (
    typeof juego.fase === 'string' &&
    typeof juego.turno === 'number' &&
    Array.isArray(juego.jugadores) &&
    Array.isArray(juego.iniciales) &&
    juego.jugadores.length > 0 &&
    juego.jugadores.every(
      (jugador) =>
        typeof jugador?.nombre === 'string' &&
        Array.isArray(jugador.rosco) &&
        typeof jugador.tiempoRestanteMs === 'number' &&
        typeof jugador.letraActual === 'number' &&
        typeof jugador.terminado === 'boolean'
    )
  )
}

export function guardarPartida(juego: Juego): void {
  try {
    window.localStorage.setItem(CLAVE_PARTIDA, JSON.stringify(juego))
  } catch {
    // Sin espacio o sin localStorage: se sigue jugando sin respaldo.
  }
}

export function cargarPartida(): Juego | null {
  if (typeof window === 'undefined') return null

  try {
    const crudo = window.localStorage.getItem(CLAVE_PARTIDA)
    if (!crudo) return null
    const datos: unknown = JSON.parse(crudo)
    return esJuegoValido(datos) ? datos : null
  } catch {
    return null
  }
}

export function borrarPartida(): void {
  try {
    window.localStorage.removeItem(CLAVE_PARTIDA)
  } catch {
    // Nada que hacer.
  }
}
