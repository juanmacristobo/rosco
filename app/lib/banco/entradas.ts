import { ALFABETO } from '@/app/lib/config'
import { normalizar } from '@/app/lib/formato'
import type { TipoPista } from '@/app/lib/juego/juego'
import { categoriasDe, limpiarCategorias } from './categorias'

export type EntradaNueva = {
  letra: string
  tipo: TipoPista
  pista: string
  respuesta: string
  categorias?: string[]
}

export type EntradaBanco = EntradaNueva & {
  id: string
  respuestaNorm: string
  // true si es igual a la entrada de la nube (ver lib/nube/sincronizacion.ts). Las
  // nuevas o editadas no la tienen hasta que se suben.
  sincronizada?: boolean
}

export type ResultadoFusion = {
  entradas: EntradaBanco[]
  agregadas: number
  duplicadas: number
  // Duplicadas que sumaron categorías nuevas a la entrada que ya existía.
  actualizadas: number
}

// "Empieza con A" o "Contiene la A".
export function textoTipo(tipo: TipoPista, letra: string): string {
  return tipo === 'empieza' ? `Empieza con ${letra}` : `Contiene la ${letra}`
}

// El tipo que le toca a una palabra según dónde tiene la letra, o null si no la tiene.
export function tipoSegun(letra: string, respuesta: string): TipoPista | null {
  const buscada = normalizar(letra)
  const texto = normalizar(respuesta)
  if (texto.startsWith(buscada)) return 'empieza'
  return texto.includes(buscada) ? 'contiene' : null
}

// Devuelve qué está mal, o null si la entrada sirve.
export function validarEntrada({ letra, tipo, pista, respuesta }: EntradaNueva): string | null {
  const mayuscula = letra.trim().toUpperCase()

  if (!ALFABETO.includes(mayuscula)) return 'La letra debe ser una letra del rosco (A-Z).'
  if (tipo !== 'empieza' && tipo !== 'contiene') {
    return 'El tipo debe ser "empieza" o "contiene".'
  }
  if (!pista.trim()) return 'La pista no puede estar vacía.'
  if (!respuesta.trim()) return 'La respuesta no puede estar vacía.'

  const buscada = normalizar(mayuscula)
  const respuestaNorm = normalizar(respuesta)
  if (tipo === 'empieza' && !respuestaNorm.startsWith(buscada)) {
    return `La respuesta debe empezar con la letra ${mayuscula}.`
  }
  if (tipo === 'contiene' && !respuestaNorm.includes(buscada)) {
    return `La respuesta debe contener la letra ${mayuscula}.`
  }
  return null
}

export function crearEntrada(datos: EntradaNueva, id: string = crypto.randomUUID()): EntradaBanco {
  const respuesta = datos.respuesta.trim()
  return {
    id,
    letra: datos.letra.trim().toUpperCase(),
    tipo: datos.tipo,
    pista: datos.pista.trim(),
    respuesta,
    respuestaNorm: normalizar(respuesta),
    categorias: limpiarCategorias(datos.categorias),
  }
}

// Dos entradas con la misma clave son la misma consigna.
export function claveDuplicado(
  entrada: Pick<EntradaBanco, 'letra' | 'tipo' | 'respuestaNorm'>
): string {
  return `${entrada.letra}|${entrada.tipo}|${entrada.respuestaNorm}`
}

// Suma entradas sin duplicar. Ante un duplicado queda la que ya existía, con las
// categorías de las dos.
export function fusionarEntradas(
  existentes: readonly EntradaBanco[],
  nuevas: readonly EntradaBanco[]
): ResultadoFusion {
  const entradas = [...existentes]
  const posiciones = new Map<string, number>()
  entradas.forEach((entrada, posicion) => {
    const clave = claveDuplicado(entrada)
    if (!posiciones.has(clave)) posiciones.set(clave, posicion)
  })
  let duplicadas = 0
  let actualizadas = 0

  for (const nueva of nuevas) {
    const clave = claveDuplicado(nueva)
    const posicion = posiciones.get(clave)
    if (posicion === undefined) {
      posiciones.set(clave, entradas.push(nueva) - 1)
      continue
    }

    duplicadas += 1
    const existente = entradas[posicion]
    const categorias = limpiarCategorias([...categoriasDe(existente), ...categoriasDe(nueva)])
    if (categorias.length > categoriasDe(existente).length) {
      entradas[posicion] = { ...existente, categorias, sincronizada: false }
      actualizadas += 1
    }
  }

  return { entradas, agregadas: nuevas.length - duplicadas, duplicadas, actualizadas }
}
