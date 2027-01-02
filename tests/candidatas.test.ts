import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { candidatasPendientes, claveCandidata, type Candidata } from '@/app/lib/banco/candidatas'
import { validarEntrada } from '@/app/lib/banco/entradas'
import { entrada } from './ejemplos'

const leer = (nombre: string) =>
  JSON.parse(readFileSync(new URL(`../data/${nombre}.json`, import.meta.url), 'utf8')) as Candidata[]

test('no se ofrece lo ya decidido ni lo que está en el banco', () => {
  const [a, b, c] = ['Árbol', 'Avión', 'Ancla'].map(
    (respuesta): Candidata => ({ letra: 'A', tipo: 'empieza', pista: 'Pista', respuesta })
  )
  const pendientes = candidatasPendientes([a, b, c], [entrada('A', 'arbol')], [claveCandidata(b)])
  assert.deepEqual(pendientes, [c])
})

test('las preguntas de /elegir son válidas y no repiten las de los bancos', () => {
  const propuestas = leer('propuestas')
  const bancos = ['banco-familia', 'banco-dificil', 'banco-personalizado'].flatMap(leer)
  const claves = propuestas.map(claveCandidata)
  const repetidas = new Set(bancos.map(claveCandidata))

  assert.deepEqual(propuestas.map(validarEntrada).filter(Boolean), [])
  assert.equal(new Set(claves).size, claves.length)
  assert.deepEqual(claves.filter((clave) => repetidas.has(clave)), [])
})
