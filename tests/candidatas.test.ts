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

for (const nombre of ['propuestas', 'banco-programas']) {
  test(`las preguntas de ${nombre} son válidas y no repiten las demás`, () => {
    const preguntas = leer(nombre)
    const claves = preguntas.map(claveCandidata)
    const demas = ['banco-familia', 'banco-dificil', 'banco-personalizado', 'propuestas', 'banco-programas']
      .filter((otro) => otro !== nombre)
      .flatMap(leer)
    const repetidas = new Set(demas.map(claveCandidata))

    assert.deepEqual(preguntas.map(validarEntrada).filter(Boolean), [])
    assert.equal(new Set(claves).size, claves.length)
    assert.deepEqual(claves.filter((clave) => repetidas.has(clave)), [])
  })
}
