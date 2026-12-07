import { categoriasDe, normalizar, type EntradaBanco } from './banco'
import { ALFABETO } from './config'
import type { LetraRosco } from './juego'
import { claveUso, type UsosBanco } from './usoBanco'

export type LetraFaltante = {
  letra: string
  disponibles: number
}

export type ResultadoSorteo =
  // completadas: letras en las que no alcanzó con las categorías elegidas y
  // se completó con otras.
  | { ok: true; roscos: LetraRosco[][]; completadas: string[] }
  | { ok: false; faltantes: LetraFaltante[] }

// Fisher-Yates sobre una copia: no modifica la lista original.
export function mezclar<T>(
  lista: readonly T[],
  aleatorio: () => number = Math.random
): T[] {
  const copia = [...lista]

  for (let indice = copia.length - 1; indice > 0; indice -= 1) {
    const destino = Math.floor(aleatorio() * (indice + 1))
    const temporal = copia[indice]
    copia[indice] = copia[destino]
    copia[destino] = temporal
  }

  return copia
}

function entradasUnicasPorLetra(
  banco: readonly EntradaBanco[],
  letra: string
): EntradaBanco[] {
  const vistas = new Set<string>()
  const unicas: EntradaBanco[] = []

  // El banco puede venir ordenado con las de las categorías elegidas primero:
  // ante respuestas repetidas se queda la primera.
  for (const entrada of banco) {
    if (entrada.letra.trim().toUpperCase() !== letra) continue

    const clave = entrada.respuestaNorm.trim()
    if (vistas.has(clave)) continue

    vistas.add(clave)
    unicas.push(entrada)
  }

  return unicas
}

// Un rosco por jugador, sin respuestas repetidas dentro de cada letra.
export function sortearRoscos(
  banco: readonly EntradaBanco[],
  cantidadJugadores: number,
  aleatorio: () => number = Math.random,
  // Si se pasa, primero salen las consignas que menos se usaron; entre las
  // que tienen la misma cantidad de usos el orden sigue siendo al azar.
  usos: UsosBanco = {},
  // Vacío: todo el banco. Si no, primero las entradas de estas categorías y,
  // si una letra no alcanza, se completa con las demás.
  categorias: readonly string[] = []
): ResultadoSorteo {
  const cantidad = Math.max(0, Math.floor(cantidadJugadores))
  const roscos: LetraRosco[][] = Array.from({ length: cantidad }, () => [])
  const faltantes: LetraFaltante[] = []
  const completadas: string[] = []
  const claves = new Set(categorias.map(normalizar))
  const enCategorias = (entrada: EntradaBanco) =>
    claves.size === 0 ||
    categoriasDe(entrada).some((categoria) => claves.has(normalizar(categoria)))
  const ordenado = [
    ...banco.filter(enCategorias),
    ...banco.filter((entrada) => !enCategorias(entrada)),
  ]

  const usosDe = (entrada: EntradaBanco) =>
    usos[claveUso(entrada.letra, entrada.respuesta)] ?? 0
  // sort es estable: mantiene el azar de mezclar entre los empates.
  const ordenar = (lista: EntradaBanco[]) =>
    mezclar(lista, aleatorio).sort((a, b) => usosDe(a) - usosDe(b))

  for (const letra of ALFABETO) {
    const unicas = entradasUnicasPorLetra(ordenado, letra)

    if (unicas.length < cantidad) {
      faltantes.push({ letra, disponibles: unicas.length })
      continue
    }

    const elegidas = unicas.filter(enCategorias)
    const otras = unicas.filter((entrada) => !enCategorias(entrada))
    if (elegidas.length < cantidad) completadas.push(letra)
    const mezcladas = [...ordenar(elegidas), ...ordenar(otras)]

    for (let jugador = 0; jugador < cantidad; jugador += 1) {
      const entrada = mezcladas[jugador]
      roscos[jugador].push({
        letra,
        tipo: entrada.tipo,
        pista: entrada.pista,
        respuesta: entrada.respuesta,
        estado: 'pendiente',
      })
    }
  }

  if (faltantes.length > 0) return { ok: false, faltantes }

  return { ok: true, roscos, completadas }
}
