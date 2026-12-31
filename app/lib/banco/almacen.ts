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

// Cambia el banco entero en un solo paso: lo que se guarde mientras tanto espera, así
// no se pisa. Devuelve cómo quedó, o null si no se pudo guardar.
export async function actualizarBanco(
  calcular: (actuales: EntradaBanco[]) => EntradaBanco[]
): Promise<EntradaBanco[] | null> {
  let resultado: EntradaBanco[] = []
  const guardado = await escribir([STORE_BANCO], (store) => {
    const lectura: IDBRequest<EntradaBanco[]> = store.getAll()
    lectura.onsuccess = () => {
      resultado = calcular(lectura.result)
      store.clear()
      for (const entrada of resultado) store.put(entrada)
    }
  })
  return guardado ? resultado : null
}

export function reemplazarBanco(entradas: EntradaBanco[]): Promise<boolean> {
  return escribir([STORE_BANCO], (store) => {
    store.clear()
    for (const entrada of entradas) store.put(entrada)
  })
}
