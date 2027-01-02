import assert from 'node:assert/strict'
import { test } from 'node:test'

import { COLA_TURNO_MS, CUENTA_REGRESIVA_MS, DELTA_MAX_TICK_MS } from '@/app/lib/config'
import {
  consignaActual,
  crearJuego,
  jugadorEnTurno,
  letrasParaRepasar,
  prepararRetomar,
  quienResponde,
  resultados,
} from '@/app/lib/juego/juego'
import { aplicar, jugador, partidaJugando } from './ejemplos'

test('la partida empieza después de la cuenta regresiva', () => {
  const iniciado = aplicar(crearJuego([jugador('Ana')]), { tipo: 'INICIAR', ahora: 0 })
  assert.equal(iniciado.fase, 'cuentaRegresiva')
  const antes = aplicar(iniciado, { tipo: 'TICK', ahora: CUENTA_REGRESIVA_MS - 1 })
  assert.equal(antes.fase, 'cuentaRegresiva')
  assert.equal(aplicar(antes, { tipo: 'TICK', ahora: CUENTA_REGRESIVA_MS }).fase, 'jugando')
})

test('acertar sigue el turno; errar o pasar se lo da al siguiente', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana'), jugador('Beto'))
  const acierto = aplicar(juego, { tipo: 'CORRECTA', ahora })
  assert.equal(acierto.fase, 'jugando')
  assert.equal(consignaActual(acierto)?.letra, 'B')

  for (const tipo of ['ERROR', 'PASAPALABRA'] as const) {
    const cola = aplicar(juego, { tipo, ahora })
    assert.equal(cola.fase, 'cola')
    const espera = aplicar(cola, { tipo: 'TICK', ahora: ahora + COLA_TURNO_MS })
    assert.equal(espera.fase, 'esperandoTurno')
    assert.equal(jugadorEnTurno(espera)?.nombre, 'Beto')
  }
})

test('las letras con pasapalabra vuelven en la segunda vuelta', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana', 'AB'))
  const segunda = aplicar(
    juego,
    { tipo: 'PASAPALABRA', ahora },
    { tipo: 'TICK', ahora: 10_000 },
    { tipo: 'SIGUIENTE_TURNO', ahora: 10_000 },
    { tipo: 'TICK', ahora: 20_000 },
    { tipo: 'CORRECTA', ahora: 20_000 }
  )
  assert.equal(consignaActual(segunda)?.letra, 'A')
})

test('el reloj solo corre jugando y tiene un tope por descuento', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana'))
  assert.equal(jugadorEnTurno(juego)?.tiempoRestanteMs, 10_000)
  const medio = aplicar(juego, { tipo: 'TICK', ahora: ahora + 400 })
  assert.equal(jugadorEnTurno(medio)?.tiempoRestanteMs, 9_600)
  const dormido = aplicar(juego, { tipo: 'TICK', ahora: ahora + 60_000 })
  assert.equal(jugadorEnTurno(dormido)?.tiempoRestanteMs, 10_000 - DELTA_MAX_TICK_MS)
})

test('si el tiempo se agota, la última jugada no cuenta y la partida termina', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana', 'AB', { tiempoRestanteMs: 500 }))
  const cola = aplicar(juego, { tipo: 'CORRECTA', ahora: ahora + 500 })
  assert.equal(cola.fase, 'cola')
  assert.equal(cola.jugadores[0].rosco[0].estado, 'pendiente')
  assert.equal(aplicar(cola, { tipo: 'TICK', ahora: ahora + 500 + COLA_TURNO_MS }).fase, 'fin')
})

test('en equipos responde un integrante distinto por letra', () => {
  const equipo = jugador('Rojo', 'ABC', { integrantes: ['Ana', 'Beto'] })
  const { juego, ahora } = partidaJugando(equipo)
  assert.equal(quienResponde(jugadorEnTurno(juego)), 'Ana')
  const segunda = aplicar(juego, { tipo: 'CORRECTA', ahora })
  assert.equal(quienResponde(jugadorEnTurno(segunda)), 'Beto')
  const tercera = aplicar(segunda, { tipo: 'CORRECTA', ahora })
  assert.equal(quienResponde(jugadorEnTurno(tercera)), 'Ana')
})

test('gana quien tiene más aciertos y, si empatan, a quien le sobra más tiempo', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana'), jugador('Beto'))
  assert.equal(resultados(juego).empate, true)
  assert.equal(resultados(aplicar(juego, { tipo: 'CORRECTA', ahora })).ganador, 'Ana')
  assert.equal(resultados(aplicar(juego, { tipo: 'TICK', ahora: ahora + 100 })).ganador, 'Beto')
})

test('retomar deja la partida esperando a quien le tocaba', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana'), jugador('Beto'))
  const conAcierto = aplicar(juego, { tipo: 'CORRECTA', ahora })
  const retomada = prepararRetomar(conAcierto)
  assert.equal(retomada?.fase, 'esperandoTurno')
  assert.equal(retomada?.turno, 0)
  assert.equal(retomada?.jugadores[0].rosco[0].estado, 'correcta')

  assert.equal(prepararRetomar(aplicar(juego, { tipo: 'ERROR', ahora }))?.turno, 1)
  assert.equal(prepararRetomar(crearJuego([jugador('Ana')])), null)
})

test('reiniciar vuelve al principio con los mismos roscos', () => {
  const iniciales = [jugador('Ana'), jugador('Beto')]
  const { juego, ahora } = partidaJugando(...iniciales)
  const reiniciado = aplicar(juego, { tipo: 'ERROR', ahora }, { tipo: 'REINICIAR' })
  assert.deepEqual(reiniciado, crearJuego(iniciales))
})

test('el repaso junta las falladas y después las que quedaron sin responder', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana', 'ABCD'))
  const conPasapalabra = aplicar(
    juego,
    { tipo: 'PASAPALABRA', ahora },
    { tipo: 'TICK', ahora: 10_000 },
    { tipo: 'SIGUIENTE_TURNO', ahora: 10_000 },
    { tipo: 'TICK', ahora: 20_000 },
    { tipo: 'CORRECTA', ahora: 20_000 },
    { tipo: 'ERROR', ahora: 20_000 }
  )
  const letras = letrasParaRepasar(conPasapalabra.jugadores[0]).map(({ letra }) => letra)
  assert.deepEqual(letras, ['C', 'A', 'D'])
})
