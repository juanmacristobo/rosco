import bancoFamilia from '../../data/banco-familia.json'
import { agregarEntradas, cargarBanco } from './almacenamiento'
import { crearEntrada, fusionarEntradas, type EntradaNueva } from './banco'

const CLAVE_CARGADO = 'rosco-banco-familia'

let cargando: Promise<void> | null = null

// Suma las palabras de la categoría Familia al banco local, una sola vez por
// dispositivo: si después se borra alguna, no vuelve a aparecer.
export function cargarBancoFamilia(): Promise<void> {
  cargando ??= cargarUnaVez()
  return cargando
}

async function cargarUnaVez(): Promise<void> {
  try {
    if (window.localStorage.getItem(CLAVE_CARGADO) !== null) return

    const existentes = await cargarBanco()
    const nuevas = (bancoFamilia as EntradaNueva[]).map((entrada) =>
      crearEntrada(entrada, crypto.randomUUID())
    )
    const { entradas } = fusionarEntradas(existentes, nuevas)
    const previas = new Set(existentes)
    const cambios = entradas.filter((entrada) => !previas.has(entrada))

    if (await agregarEntradas(cambios)) {
      window.localStorage.setItem(CLAVE_CARGADO, '1')
    }
  } catch {
    // Sin almacenamiento se intenta de nuevo la próxima vez que se abra.
  }
}
