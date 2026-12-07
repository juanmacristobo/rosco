import { ALFABETO } from './config'
import type { TipoPista } from './juego'

export type EntradaBanco = {
  id: string
  letra: string
  tipo: TipoPista
  pista: string
  respuesta: string
  respuestaNorm: string
  // Puede tener varias o ninguna. Las entradas viejas no tienen el campo.
  categorias?: string[]
  // true si es igual a la entrada de la nube (ver lib/nube.ts). Las entradas
  // nuevas o editadas no la tienen hasta que se suben.
  sincronizada?: boolean
}

export type EntradaNueva = {
  letra: string
  tipo: TipoPista
  pista: string
  respuesta: string
  categorias?: string[]
}

export type ResultadoFusion = {
  entradas: EntradaBanco[]
  duplicadas: number
  // Duplicadas que sumaron categorías nuevas a la entrada que ya existía.
  actualizadas: number
}

// Categorías que se ofrecen siempre. Se pueden crear otras escribiendo el
// nombre en el Banco.
export const CATEGORIAS_BASE = [
  'Farándula',
  'Pop y música',
  'Orgullo',
  'Argentina',
  'Cultura general',
]

const MAX_CATEGORIAS = 6
const MAX_LARGO_CATEGORIA = 30

// Recorta, saca vacías y repetidas (sin importar mayúsculas ni tildes) y
// respeta la forma de escribir de las categorías base.
export function limpiarCategorias(categorias: unknown): string[] {
  if (!Array.isArray(categorias)) return []
  const vistas = new Set<string>()
  const limpias: string[] = []
  for (const cruda of categorias) {
    if (typeof cruda !== 'string') continue
    const texto = cruda.trim().slice(0, MAX_LARGO_CATEGORIA)
    if (!texto) continue
    const clave = normalizar(texto)
    if (vistas.has(clave)) continue
    vistas.add(clave)
    limpias.push(CATEGORIAS_BASE.find((base) => normalizar(base) === clave) ?? texto)
    if (limpias.length >= MAX_CATEGORIAS) break
  }
  return limpias
}

export function categoriasDe(entrada: Pick<EntradaBanco, 'categorias'>): string[] {
  return entrada.categorias ?? []
}

// Todas las categorías: las base primero y después las que aparecen en el banco.
export function listarCategorias(banco: readonly EntradaBanco[]): string[] {
  const delBanco = banco.flatMap(categoriasDe).sort((a, b) => a.localeCompare(b, 'es'))
  return unicas([...CATEGORIAS_BASE, ...delBanco])
}

function unicas(lista: string[]): string[] {
  const vistas = new Set<string>()
  return lista.filter((categoria) => {
    const clave = normalizar(categoria)
    if (vistas.has(clave)) return false
    vistas.add(clave)
    return true
  })
}

// Minúsculas, sin tildes (incluida la ñ) y sin espacios en los extremos.
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function validarEntrada(
  letra: string,
  tipo: TipoPista,
  pista: string,
  respuesta: string
): string | null {
  const letraMayuscula = letra.trim().toUpperCase()

  if (!ALFABETO.includes(letraMayuscula)) {
    return 'La letra debe ser una letra del rosco (A-Z).'
  }

  if (tipo !== 'empieza' && tipo !== 'contiene') {
    return 'El tipo debe ser "empieza" o "contiene".'
  }

  if (!pista.trim()) {
    return 'La pista no puede estar vacía.'
  }

  if (!respuesta.trim()) {
    return 'La respuesta no puede estar vacía.'
  }

  const letraNormalizada = normalizar(letraMayuscula)
  const respuestaNormalizada = normalizar(respuesta)

  if (
    tipo === 'empieza' &&
    !respuestaNormalizada.startsWith(letraNormalizada)
  ) {
    return `La respuesta debe empezar con la letra ${letraMayuscula}.`
  }

  if (tipo === 'contiene' && !respuestaNormalizada.includes(letraNormalizada)) {
    return `La respuesta debe contener la letra ${letraMayuscula}.`
  }

  return null
}

export function claveDuplicado(
  entrada: Pick<EntradaBanco, 'letra' | 'tipo' | 'respuestaNorm'>
): string {
  return `${entrada.letra}|${entrada.tipo}|${entrada.respuestaNorm}`
}

// Fusiona sin duplicar por letra + tipo + respuesta normalizada. Ante un
// duplicado se conserva la entrada que ya existía.
export function fusionarEntradas(
  existentes: EntradaBanco[],
  nuevas: EntradaBanco[]
): ResultadoFusion {
  const entradas = existentes.slice()
  const claves = new Set(entradas.map(claveDuplicado))
  let duplicadas = 0
  let actualizadas = 0

  for (const entrada of nuevas) {
    const clave = claveDuplicado(entrada)
    if (claves.has(clave)) {
      duplicadas += 1
      // Si el duplicado trae categorías que la existente no tiene, se suman.
      const indice = entradas.findIndex((existente) => claveDuplicado(existente) === clave)
      const existente = entradas[indice]
      if (existente) {
        const antes = categoriasDe(existente)
        const juntas = limpiarCategorias([...antes, ...categoriasDe(entrada)])
        if (juntas.length > antes.length) {
          entradas[indice] = { ...existente, categorias: juntas, sincronizada: false }
          actualizadas += 1
        }
      }
      continue
    }

    claves.add(clave)
    entradas.push(entrada)
  }

  return { entradas, duplicadas, actualizadas }
}

// El id se recibe desde afuera para que la función siga siendo pura y para
// generar los crypto.randomUUID() únicamente en eventos del cliente.
export function crearEntrada(datos: EntradaNueva, id: string): EntradaBanco {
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

// Formato de exportación/importación: sin id ni respuestaNorm.
export function serializarBanco(entradas: EntradaBanco[]): string {
  const planas = entradas.map(({ letra, tipo, pista, respuesta, categorias }) => ({
    letra,
    tipo,
    pista,
    respuesta,
    ...(categorias && categorias.length > 0 ? { categorias } : {}),
  }))

  return JSON.stringify(planas, null, 2)
}

export function nombreArchivoBanco(fecha: Date = new Date()): string {
  const pad = (numero: number) => String(numero).padStart(2, '0')
  const dia = `${fecha.getFullYear()}${pad(fecha.getMonth() + 1)}${pad(
    fecha.getDate()
  )}`

  return `banco-rosco-${dia}.json`
}
