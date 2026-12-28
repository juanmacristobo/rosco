// Preguntas que mandan los amigos desde /sumar. Cualquiera puede mandarlas; solo
// el dueño las ve, las aprueba o las borra.

import { limpiarCategorias } from '@/app/lib/banco/categorias'
import type { EntradaNueva } from '@/app/lib/banco/entradas'
import { tokenVigente } from './sesion'
import { pedir, textoDeError } from './supabase'

export type PropuestaNueva = EntradaNueva & { categorias: string[]; autor: string }
export type Propuesta = PropuestaNueva & { id: string }

const TABLA = '/rest/v1/propuestas'

// Los mismos límites que tiene la tabla.
export const MAX_LARGO_PISTA = 300
export const MAX_LARGO_RESPUESTA = 60
export const MAX_LARGO_AUTOR = 40

// Devuelve qué falló, o null si se mandó.
export async function enviarPropuesta(propuesta: PropuestaNueva): Promise<string | null> {
  const { letra, tipo, pista, respuesta, categorias, autor } = propuesta
  try {
    await pedir(TABLA, {
      metodo: 'POST',
      // Quien propone no puede leer la tabla: no se pide la fila de vuelta.
      encabezados: { Prefer: 'return=minimal' },
      cuerpo: {
        letra,
        tipo,
        pista: pista.trim(),
        respuesta: respuesta.trim(),
        categorias: limpiarCategorias(categorias),
        autor: autor.trim().slice(0, MAX_LARGO_AUTOR),
      },
    })
    return null
  } catch (error) {
    return textoDeError(error)
  }
}

export async function bajarPropuestas(): Promise<
  { ok: true; propuestas: Propuesta[] } | { ok: false; error: string }
> {
  try {
    const token = await tokenVigente()
    if (!token) return { ok: false, error: 'Entrá como dueño para ver las propuestas.' }
    const respuesta = await pedir(`${TABLA}?select=*&order=created_at`, { token })
    return { ok: true, propuestas: (await respuesta.json()) as Propuesta[] }
  } catch (error) {
    return { ok: false, error: textoDeError(error) }
  }
}

// Devuelve qué falló, o null si se borró.
export async function borrarPropuesta(id: string): Promise<string | null> {
  try {
    const token = await tokenVigente()
    if (!token) return 'Entrá como dueño.'
    await pedir(`${TABLA}?id=eq.${encodeURIComponent(id)}`, { metodo: 'DELETE', token })
    return null
  } catch (error) {
    return textoDeError(error)
  }
}
