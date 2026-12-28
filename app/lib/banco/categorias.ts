import { normalizar } from '@/app/lib/formato'

// Categorías que se ofrecen siempre. En el Banco se pueden escribir otras.
export const CATEGORIAS_BASE = [
  'Farándula',
  'Pop y música',
  'Orgullo',
  'Argentina',
  'Cultura general',
]

const MAX_CATEGORIAS = 6
export const MAX_LARGO_CATEGORIA = 30

type ConCategorias = { categorias?: string[] }

// Las entradas viejas no tienen el campo.
export function categoriasDe(entrada: ConCategorias): string[] {
  return entrada.categorias ?? []
}

function sinRepetir(categorias: string[]): string[] {
  const vistas = new Set<string>()
  return categorias.filter((categoria) => {
    const clave = normalizar(categoria)
    if (vistas.has(clave)) return false
    vistas.add(clave)
    return true
  })
}

// Recorta, saca vacías y repetidas (sin importar mayúsculas ni tildes) y
// respeta la forma de escribir de las categorías base.
export function limpiarCategorias(categorias: unknown): string[] {
  if (!Array.isArray(categorias)) return []
  const textos = categorias
    .filter((categoria): categoria is string => typeof categoria === 'string')
    .map((categoria) => categoria.trim().slice(0, MAX_LARGO_CATEGORIA))
    .filter(Boolean)
    .map(
      (texto) =>
        CATEGORIAS_BASE.find((base) => normalizar(base) === normalizar(texto)) ?? texto
    )
  return sinRepetir(textos).slice(0, MAX_CATEGORIAS)
}

// Las base primero y después las que aparecen en el banco.
export function listarCategorias(banco: readonly ConCategorias[]): string[] {
  const delBanco = banco.flatMap(categoriasDe).sort((a, b) => a.localeCompare(b, 'es'))
  return sinRepetir([...CATEGORIAS_BASE, ...delBanco])
}

// Filtro por categorías. Sin ninguna elegida pasan todas las entradas.
export function filtroPorCategorias(elegidas: readonly string[]) {
  const claves = new Set(elegidas.map(normalizar))
  return (entrada: ConCategorias) =>
    claves.size === 0 ||
    categoriasDe(entrada).some((categoria) => claves.has(normalizar(categoria)))
}
