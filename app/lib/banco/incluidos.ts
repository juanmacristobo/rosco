import bancoFamilia from '@/data/banco-familia.json'
import bancoProgramas from '@/data/banco-programas.json'
import { guardarLocal, leerLocal } from '@/app/lib/almacenLocal'
import { cargarBanco, guardarEntradas } from './almacen'
import { crearEntrada, fusionarEntradas, type EntradaNueva } from './entradas'

const CLAVE_FAMILIA = 'rosco-banco-familia'
// Guarda cuántas palabras de banco-programas.json ya se sumaron. Las nuevas van
// siempre al final de ese archivo: así se suman solo esas.
const CLAVE_PROGRAMAS = 'rosco-banco-programas'

let carga: Promise<void> | null = null

// Suma al banco local las palabras que trae la app, una sola vez por
// dispositivo: si después se borra alguna, no vuelve a aparecer.
export function cargarBancosIncluidos(): Promise<void> {
  carga ??= cargarPendientes()
  return carga
}

async function cargarPendientes(): Promise<void> {
  const familia = leerLocal(CLAVE_FAMILIA) === null ? bancoFamilia : []
  const programas = bancoProgramas.slice(Number(leerLocal(CLAVE_PROGRAMAS)) || 0)
  if (familia.length + programas.length === 0) return

  const existentes = await cargarBanco()
  const nuevas = ([...familia, ...programas] as EntradaNueva[]).map((entrada) =>
    crearEntrada(entrada)
  )
  const { entradas } = fusionarEntradas(existentes, nuevas)
  const previas = new Set(existentes)
  const cambios = entradas.filter((entrada) => !previas.has(entrada))

  if (!(await guardarEntradas(cambios))) return
  guardarLocal(CLAVE_FAMILIA, 1)
  guardarLocal(CLAVE_PROGRAMAS, bancoProgramas.length)
}
