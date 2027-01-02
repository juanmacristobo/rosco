import assert from 'node:assert/strict'
import { test } from 'node:test'

import { armarRevancha } from '@/app/lib/juego/armarJugadores'
import { bancoCompleto, jugador } from './ejemplos'

test('la revancha mantiene jugadores, equipos y tiempo, con otro rosco', () => {
  const iniciales = [
    jugador('Rojo', 'ABC', { integrantes: ['Ana', 'Beto'] }),
    jugador('Azul', 'ABC', { integrantes: ['Caro'] }),
  ]
  const revancha = armarRevancha(bancoCompleto(2), iniciales)
  assert.ok(revancha.ok)
  revancha.jugadores.forEach((nuevo, indice) => {
    assert.deepEqual({ ...nuevo, rosco: [] }, { ...iniciales[indice], rosco: [] })
    assert.notDeepEqual(nuevo.rosco, iniciales[indice].rosco)
  })
})

test('sin palabras suficientes, la revancha avisa', () => {
  const iniciales = [jugador('Ana'), jugador('Beto')]
  const revancha = armarRevancha(bancoCompleto(1), iniciales)
  assert.ok(!revancha.ok)
  assert.match(revancha.aviso, /2 jugadores/)
  assert.ok(!armarRevancha([], iniciales).ok)
})
