import assert from 'node:assert/strict'
import { test } from 'node:test'

import { COLA_TURNO_MS, CUENTA_REGRESIVA_MS } from '@/app/lib/config'
import { momentoDelCambio, sonidosDelCambio } from '@/app/lib/juego/efectos'
import { crearJuego, type AccionJuego, type Juego } from '@/app/lib/juego/juego'
import { aplicar, jugador, partidaJugando } from './ejemplos'

function efectos(antes: Juego, accion: AccionJuego & { ahora: number }, previo = accion.ahora) {
  const despues = aplicar(antes, accion)
  const cambio = { antes, despues, accion, ahora: accion.ahora, previo }
  return { despues, sonidos: sonidosDelCambio(cambio), momento: momentoDelCambio(cambio) }
}

test('la cuenta regresiva hace un tic por número y termina con "ya"', () => {
  const inicio = efectos(crearJuego([jugador('Ana')]), { tipo: 'INICIAR', ahora: 0 })
  assert.deepEqual(inicio.sonidos, ['tic'])
  assert.deepEqual(efectos(inicio.despues, { tipo: 'TICK', ahora: 500 }, 400).sonidos, [])
  assert.deepEqual(efectos(inicio.despues, { tipo: 'TICK', ahora: 1_000 }, 900).sonidos, ['tic'])
  const ya = efectos(inicio.despues, { tipo: 'TICK', ahora: CUENTA_REGRESIVA_MS })
  assert.ok(ya.sonidos.includes('ya'))
})

test('cada jugada suena y queda anotada para el resumen', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana', 'ABC', { tiempoRestanteMs: 60_000 }))
  const casos = [
    ['CORRECTA', 'acierto', 'correcta'],
    ['ERROR', 'error', 'error'],
    ['PASAPALABRA', 'pasapalabra', 'pasapalabra'],
  ] as const
  for (const [tipo, sonido, momento] of casos) {
    const efecto = efectos(juego, { tipo, ahora })
    assert.deepEqual(efecto.sonidos, [sonido])
    assert.equal(efecto.momento, momento)
  }
})

test('si el tiempo se agota suena eso y no la jugada', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana', 'ABC', { tiempoRestanteMs: 100 }))
  const agotado = efectos(juego, { tipo: 'CORRECTA', ahora: ahora + 100 })
  assert.deepEqual(agotado.sonidos, ['tiempoAgotado'])
  assert.equal(agotado.momento, 'tiempo')

  const fin = efectos(agotado.despues, { tipo: 'TICK', ahora: ahora + 100 + COLA_TURNO_MS })
  assert.deepEqual(fin.sonidos, ['fin'])
  assert.equal(fin.momento, 'fin')
})
