// Las categorías las arma cada uno, en /palabras o en el Banco. No hay fijas.

import { normalizar } from '@/app/lib/formato'

const MAX_CATEGORIAS = 6
export const MAX_LARGO_CATEGORIA = 30

type ConCategorias = { categorias?: string[] }

// Las entradas viejas no tienen el campo.
export function categoriasDe(entrada: ConCategorias): string[] {
  return entrada.categorias ?? []
}

export function tieneCategoria(entrada: ConCategorias, categoria: string): boolean {
  return categoriasDe(entrada).some((una) => normalizar(una) === normalizar(categoria))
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

// Recorta y saca vacías y repetidas (sin importar mayúsculas ni tildes).
export function limpiarCategorias(categorias: unknown): string[] {
  if (!Array.isArray(categorias)) return []
  const textos = categorias
    .filter((categoria): categoria is string => typeof categoria === 'string')
    .map((categoria) => categoria.trim().slice(0, MAX_LARGO_CATEGORIA))
    .filter(Boolean)
  return sinRepetir(textos).slice(0, MAX_CATEGORIAS)
}

// Las que aparecen en el banco. `propias` van primero, aunque estén vacías.
export function listarCategorias(
  banco: readonly ConCategorias[],
  propias: readonly string[] = []
): string[] {
  const delBanco = banco.flatMap(categoriasDe).sort((a, b) => a.localeCompare(b, 'es'))
  return sinRepetir([...propias, ...delBanco])
}

// Saca de las elegidas las que ya no tiene ninguna palabra: elegirlas sería como
// no elegir nada.
export function categoriasVigentes(
  elegidas: readonly string[],
  disponibles: readonly string[]
): string[] {
  const claves = new Set(disponibles.map(normalizar))
  return elegidas.filter((elegida) => claves.has(normalizar(elegida)))
}

// Filtro por categorías. Sin ninguna elegida pasan todas las entradas.
export function filtroPorCategorias(elegidas: readonly string[]) {
  const claves = new Set(elegidas.map(normalizar))
  return (entrada: ConCategorias) =>
    claves.size === 0 ||
    categoriasDe(entrada).some((categoria) => claves.has(normalizar(categoria)))
}
