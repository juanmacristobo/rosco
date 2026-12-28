// Qué provoca cada cambio del juego: los sonidos que se escuchan y los momentos
// que se anotan para el resumen. Compara el juego antes y después de una acción.

import { SEGUNDOS_ALERTA_FINAL } from '@/app/lib/config'
import type { TipoMomento } from '@/app/lib/grabacion/momentos'
import type { NombreSonido } from '@/app/lib/grabacion/sonidos'
import {
  jugadorEnTurno,
  numeroCuentaRegresiva,
  segundosRestantes,
  type AccionJuego,
  type Juego,
} from './juego'

export type Cambio = {
  antes: Juego
  despues: Juego
  accion: AccionJuego
  // Momento de la acción y de la anterior.
  ahora: number
  previo: number
}

const SONIDO_DE_JUGADA = {
  CORRECTA: 'acierto',
  ERROR: 'error',
  PASAPALABRA: 'pasapalabra',
} as const

const MOMENTO_DE_JUGADA = {
  CORRECTA: 'correcta',
  ERROR: 'error',
  PASAPALABRA: 'pasapalabra',
} as const

function seAgotoElTiempo({ antes, despues }: Cambio): boolean {
  return (
    antes.fase === 'jugando' &&
    despues.fase === 'cola' &&
    despues.jugadores[antes.turno].tiempoRestanteMs === 0
  )
}

// La jugada que se contó, o null. Si el tiempo se agotó justo antes, no vale.
function jugadaAceptada(cambio: Cambio) {
  const { tipo } = cambio.accion
  if (cambio.antes.fase !== 'jugando' || seAgotoElTiempo(cambio)) return null
  return tipo === 'CORRECTA' || tipo === 'ERROR' || tipo === 'PASAPALABRA' ? tipo : null
}

// Un tic por cada número de la cuenta regresiva y por cada segundo del final.
function hayTic({ antes, despues, ahora, previo }: Cambio): boolean {
  const entroEnFase = antes.fase !== despues.fase

  if (despues.fase === 'cuentaRegresiva') {
    const numero = numeroCuentaRegresiva(despues, ahora)
    return entroEnFase || numero !== numeroCuentaRegresiva(antes, previo)
  }
  if (despues.fase === 'jugando') {
    const segundos = segundosRestantes(jugadorEnTurno(despues))
    const cambioSegundo = entroEnFase || segundos !== segundosRestantes(jugadorEnTurno(antes))
    return cambioSegundo && segundos <= SEGUNDOS_ALERTA_FINAL
  }
  return false
}

export function sonidosDelCambio(cambio: Cambio): NombreSonido[] {
  const { antes, despues } = cambio
  const sonidos: NombreSonido[] = []
  const jugada = jugadaAceptada(cambio)

  if (jugada) sonidos.push(SONIDO_DE_JUGADA[jugada])
  if (seAgotoElTiempo(cambio)) sonidos.push('tiempoAgotado')
  if (antes.fase === 'cuentaRegresiva' && despues.fase === 'jugando') sonidos.push('ya')
  if (antes.fase === 'cola' && despues.fase === 'fin') sonidos.push('fin')
  if (hayTic(cambio)) sonidos.push('tic')
  return sonidos
}

export function momentoDelCambio(cambio: Cambio): TipoMomento | null {
  if (cambio.antes.fase === 'cola' && cambio.despues.fase === 'fin') return 'fin'
  if (seAgotoElTiempo(cambio)) return 'tiempo'
  const jugada = jugadaAceptada(cambio)
  return jugada && MOMENTO_DE_JUGADA[jugada]
}
