import assert from 'node:assert/strict'
import { test } from 'node:test'

import { ALFABETO } from '@/app/lib/config'
import { normalizar } from '@/app/lib/formato'
import { sortearRoscos } from '@/app/lib/juego/sorteo'
import { bancoCompleto } from './ejemplos'

test('cada jugador recibe un rosco completo, sin respuestas repetidas entre ellos', () => {
  const sorteo = sortearRoscos(bancoCompleto(3), 3)
  assert.ok(sorteo.ok)
  for (const rosco of sorteo.roscos) {
    assert.deepEqual(rosco.map(({ letra }) => letra), ALFABETO)
  }
  const respuestas = sorteo.roscos.flat().map(({ respuesta }) => respuesta)
  assert.equal(new Set(respuestas).size, respuestas.length)
})

test('avisa en qué letras no alcanza el banco', () => {
  const banco = bancoCompleto(2).filter(({ id }) => id !== 'K1')
  const sorteo = sortearRoscos(banco, 2)
  assert.deepEqual(sorteo, { ok: false, faltantes: [{ letra: 'K', disponibles: 1 }] })
})

test('salen primero las consignas menos usadas', () => {
  const usos = Object.fromEntries(
    ALFABETO.map((letra) => [`${letra}|${normalizar(`${letra}0`)}`, 5])
  )
  const sorteo = sortearRoscos(bancoCompleto(2), 1, { usos })
  assert.ok(sorteo.ok)
  assert.ok(sorteo.roscos[0].every(({ respuesta }) => respuesta.endsWith('1')))
})

test('usa las categorías elegidas y completa con otras donde no alcanza', () => {
  const cine = bancoCompleto(1, ['Cine']).filter(({ letra }) => letra !== 'Z')
  const sorteo = sortearRoscos([...bancoCompleto(4), ...cine], 1, { categorias: ['Cine'] })
  assert.ok(sorteo.ok)
  assert.deepEqual(sorteo.completadas, ['Z'])
  const deCine = sorteo.roscos[0].filter(({ respuesta }) => respuesta.includes('Cine'))
  assert.equal(deCine.length, ALFABETO.length - 1)
})

test('una categoría que ya no existe no cambia el sorteo', () => {
  const sorteo = sortearRoscos(bancoCompleto(2), 1, { categorias: ['Borrada'] })
  assert.ok(sorteo.ok)
  assert.deepEqual(sorteo.completadas, [])
})
