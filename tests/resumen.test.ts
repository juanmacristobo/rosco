import assert from 'node:assert/strict'
import { test } from 'node:test'

import { duracionTramos, elegirTramos, type Momento } from '@/app/lib/grabacion/momentos'

const VIDEO_MS = 300_000
const FINAL = { desde: 294_000, hasta: VIDEO_MS }

test('un video corto entra completo', () => {
  assert.deepEqual(elegirTramos([], 30_000), [{ desde: 0, hasta: 30_000 }])
  assert.deepEqual(elegirTramos([], 0), [])
})

test('sin momentos anotados se muestran el principio y el final', () => {
  assert.deepEqual(elegirTramos([], VIDEO_MS), [{ desde: 0, hasta: 10_000 }, FINAL])
})

test('los errores tienen prioridad y nunca se pasa del máximo', () => {
  const momentos: Momento[] = Array.from({ length: 40 }, (_, indice) => ({
    ms: 5_000 + indice * 7_000,
    tipo: indice % 10 === 0 ? 'error' : 'correcta',
  }))
  const tramos = elegirTramos(momentos, VIDEO_MS)
  assert.ok(duracionTramos(tramos) <= 40_000)
  assert.deepEqual(tramos.at(-1), FINAL)
  for (const { ms } of momentos.filter(({ tipo }) => tipo === 'error')) {
    assert.ok(tramos.some(({ desde, hasta }) => desde <= ms && ms <= hasta))
  }
})
