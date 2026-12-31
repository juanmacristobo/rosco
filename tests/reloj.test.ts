import assert from 'node:assert/strict'
import { test } from 'node:test'

import { actualizarAnimaciones } from '@/app/lib/dibujo/animaciones'
import { datosDeJuego } from '@/app/lib/dibujo/datos'
import { aplicar, jugador, partidaJugando } from './ejemplos'

test('el anillo del reloj baja parejo y no vuelve para atrás', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana'), jugador('Beto'))
  const valores: number[] = []
  let actual = juego
  for (let ms = 0; ms <= 4_000; ms += 100) {
    actual = aplicar(actual, { tipo: 'TICK', ahora: ahora + ms })
    const datos = datosDeJuego(actual, ahora + ms)
    assert.equal(datos.segundosTotales, 10)
    valores.push(actualizarAnimaciones(datos, ahora + ms).reloj.segundosAnillo)
  }
  const saltos = valores.slice(1).map((valor, indice) => valores[indice] - valor)
  assert.equal(valores[0], 10)
  assert.ok(saltos.every((salto) => salto >= 0 && salto < 0.25))
  assert.ok(Math.abs(valores[valores.length - 1] - 7) < 0.2)
})

test('al cambiar de jugador el anillo salta a su tiempo', () => {
  const { juego, ahora } = partidaJugando(jugador('Ana'), jugador('Beto', 'ABC', { tiempoRestanteMs: 60_000 }))
  const datos = datosDeJuego({ ...juego, turno: 1 }, ahora)
  assert.equal(datos.segundosTotales, 60)
  assert.equal(actualizarAnimaciones(datos, ahora + 5_000).reloj.segundosAnillo, 60)
})
