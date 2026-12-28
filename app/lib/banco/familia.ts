import bancoFamilia from '@/data/banco-familia.json'
import { guardarLocal, leerLocal } from '@/app/lib/almacenLocal'
import { cargarBanco, guardarEntradas } from './almacen'
import { crearEntrada, fusionarEntradas, type EntradaNueva } from './entradas'

const CLAVE_CARGADO = 'rosco-banco-familia'

let carga: Promise<void> | null = null

// Suma las palabras de la categoría Familia al banco local, una sola vez por
// dispositivo: si después se borra alguna, no vuelve a aparecer.
export function cargarBancoFamilia(): Promise<void> {
  carga ??= cargarUnaVez()
  return carga
}

async function cargarUnaVez(): Promise<void> {
  if (leerLocal(CLAVE_CARGADO) !== null) return

  const existentes = await cargarBanco()
  const nuevas = (bancoFamilia as EntradaNueva[]).map((entrada) => crearEntrada(entrada))
  const { entradas } = fusionarEntradas(existentes, nuevas)
  const previas = new Set(existentes)
  const cambios = entradas.filter((entrada) => !previas.has(entrada))

  if (await guardarEntradas(cambios)) guardarLocal(CLAVE_CARGADO, 1)
}
