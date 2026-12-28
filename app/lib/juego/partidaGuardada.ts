// La partida en curso, para poder retomarla si Safari se cierra en el medio.

import { borrarLocal, guardarLocal, leerLocal } from '@/app/lib/almacenLocal'
import { prepararRetomar, type Juego } from './juego'

const CLAVE = 'rosco-partida'

function esJuegoValido(datos: unknown): datos is Juego {
  if (!datos || typeof datos !== 'object') return false
  const juego = datos as Partial<Juego>

  return (
    typeof juego.fase === 'string' &&
    typeof juego.turno === 'number' &&
    Array.isArray(juego.iniciales) &&
    Array.isArray(juego.jugadores) &&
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
  guardarLocal(CLAVE, juego)
}

export function borrarPartida(): void {
  borrarLocal(CLAVE)
}

// La partida que quedó a medias, o null si no hay ninguna que se pueda seguir.
export function cargarPartidaPendiente(): Juego | null {
  const datos = leerLocal(CLAVE)
  return esJuegoValido(datos) && prepararRetomar(datos) ? datos : null
}
