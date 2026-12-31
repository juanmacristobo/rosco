import assert from 'node:assert/strict'
import { test } from 'node:test'

import { fusionarEntradas, tipoSegun, validarEntrada } from '@/app/lib/banco/entradas'
import { entradasParaSubir, fusionarConNube, marcarSubidas } from '@/app/lib/nube/sincronizacion'
import { entrada } from './ejemplos'

test('la respuesta tiene que empezar con la letra o contenerla, sin importar tildes', () => {
  const datos = { letra: 'a', tipo: 'empieza', pista: 'Pista', respuesta: 'Árbol' } as const
  assert.equal(validarEntrada(datos), null)
  assert.match(validarEntrada({ ...datos, respuesta: 'Casa' }) ?? '', /empezar con la letra A/)
  assert.equal(validarEntrada({ ...datos, tipo: 'contiene', respuesta: 'Casa' }), null)
  assert.match(validarEntrada({ ...datos, letra: 'ñ' }) ?? '', /letra del rosco/)
})

test('al importar, un duplicado solo suma sus categorías', () => {
  const existente = entrada('A', 'Árbol', { categorias: ['Plantas'], sincronizada: true })
  const repetida = entrada('A', 'arbol', { categorias: ['Bosque'] })
  const fusion = fusionarEntradas([existente], [repetida, entrada('B', 'Barco')])

  assert.equal(fusion.agregadas, 1)
  assert.equal(fusion.duplicadas, 1)
  assert.equal(fusion.actualizadas, 1)
  assert.equal(fusion.entradas[0].id, existente.id)
  assert.deepEqual(fusion.entradas[0].categorias?.toSorted(), ['Bosque', 'Plantas'])
  assert.equal(fusion.entradas[0].sincronizada, false)
})

test('se sube lo nuevo y lo editado, no lo que la nube ya tiene', () => {
  const nube = [
    entrada('A', 'Avión', { id: 'editada', sincronizada: true }),
    entrada('B', 'Barco', { id: 'otroId', sincronizada: true }),
  ]
  const locales = [
    entrada('A', 'Auto', { id: 'editada', sincronizada: false }),
    entrada('B', 'Barco'),
    entrada('C', 'Casa'),
    entrada('D', 'Dado', { sincronizada: true }),
  ]
  assert.deepEqual(entradasParaSubir(locales, nube).map(({ id }) => id), ['editada', 'Casa'])
})

test('al bajar la nube se respeta lo local sin subir y lo que borró el dueño', () => {
  const nube = [
    entrada('A', 'Avión', { sincronizada: true, pista: 'Corregida' }),
    entrada('B', 'Barco', { id: 'deLaNube', sincronizada: true }),
    entrada('E', 'Elefante', { sincronizada: true }),
  ]
  const locales = [
    entrada('A', 'Avión', { sincronizada: true, pista: 'Vieja' }),
    entrada('B', 'Barco'),
    entrada('C', 'Casa'),
    entrada('D', 'Borrada en la nube', { sincronizada: true }),
  ]
  const fusion = fusionarConNube(locales, nube)
  assert.deepEqual(fusion.map(({ id }) => id), ['Avión', 'Casa', 'deLaNube', 'Elefante'])
  assert.equal(fusion[0].pista, 'Corregida')
})

test('lo que se edita mientras se sube queda pendiente para la próxima', () => {
  const subidas = [entrada('A', 'Avión'), entrada('B', 'Barco')]
  const actuales = [entrada('A', 'Avión'), entrada('B', 'Barco', { categorias: ['Viajes'] })]
  assert.deepEqual(
    marcarSubidas(actuales, subidas).map(({ sincronizada }) => sincronizada ?? false),
    [true, false]
  )
})

test('el tipo sale de dónde está la letra en la palabra', () => {
  assert.equal(tipoSegun('A', 'Árbol'), 'empieza')
  assert.equal(tipoSegun('A', 'guitarra'), 'contiene')
  assert.equal(tipoSegun('A', 'reloj'), null)
})
