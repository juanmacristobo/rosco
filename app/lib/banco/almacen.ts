// Banco de palabras guardado en el teléfono.

import { escribir, leer, STORE_BANCO } from '@/app/lib/indexedDB'
import type { EntradaBanco } from './entradas'

export async function cargarBanco(): Promise<EntradaBanco[]> {
  return (await leer<EntradaBanco[]>(STORE_BANCO, (store) => store.getAll())) ?? []
}

// Agrega o actualiza entradas sin tocar el resto del banco.
export function guardarEntradas(entradas: EntradaBanco[]): Promise<boolean> {
  return escribir([STORE_BANCO], (store) => {
    for (const entrada of entradas) store.put(entrada)
  })
}

export function borrarEntrada(id: string): Promise<boolean> {
  return escribir([STORE_BANCO], (store) => store.delete(id))
}

export function reemplazarBanco(entradas: EntradaBanco[]): Promise<boolean> {
  return escribir([STORE_BANCO], (store) => {
    store.clear()
    for (const entrada of entradas) store.put(entrada)
  })
}
