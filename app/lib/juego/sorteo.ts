import {
  categoriasVigentes,
  filtroPorCategorias,
  listarCategorias,
} from '@/app/lib/banco/categorias'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { ALFABETO } from '@/app/lib/config'
import type { LetraRosco } from './juego'
import { usosDe, type Usos } from './usos'

export type LetraFaltante = {
  letra: string
  disponibles: number
}

export type ResultadoSorteo =
  // completadas: letras en las que no alcanzó con las categorías elegidas y
  // se completó con otras.
  | { ok: true; roscos: LetraRosco[][]; completadas: string[] }
  | { ok: false; faltantes: LetraFaltante[] }

type OpcionesSorteo = {
  usos?: Usos
  // Vacío: todo el banco.
  categorias?: readonly string[]
  aleatorio?: () => number
}

// Fisher-Yates sobre una copia: no modifica la lista original.
export function mezclar<T>(lista: readonly T[], aleatorio: () => number = Math.random): T[] {
  const copia = [...lista]
  for (let indice = copia.length - 1; indice > 0; indice -= 1) {
    const destino = Math.floor(aleatorio() * (indice + 1))
    ;[copia[indice], copia[destino]] = [copia[destino], copia[indice]]
  }
  return copia
}

function sinRespuestasRepetidas(entradas: EntradaBanco[]): EntradaBanco[] {
  const vistas = new Set<string>()
  return entradas.filter(({ respuestaNorm }) => {
    if (vistas.has(respuestaNorm)) return false
    vistas.add(respuestaNorm)
    return true
  })
}

// Un rosco por jugador, sin respuestas repetidas dentro de cada letra. Salen
// primero las consignas de las categorías elegidas y, entre esas, las que menos
// se usaron; los empates se resuelven al azar.
export function sortearRoscos(
  banco: readonly EntradaBanco[],
  cantidadJugadores: number,
  { usos = {}, categorias = [], aleatorio = Math.random }: OpcionesSorteo = {}
): ResultadoSorteo {
  const esElegida = filtroPorCategorias(categoriasVigentes(categorias, listarCategorias(banco)))
  const ordenar = (entradas: EntradaBanco[]) =>
    // sort es estable: mantiene el azar de mezclar entre los empates.
    mezclar(entradas, aleatorio).sort((a, b) => usosDe(usos, a) - usosDe(usos, b))

  const roscos: LetraRosco[][] = Array.from({ length: cantidadJugadores }, () => [])
  const faltantes: LetraFaltante[] = []
  const completadas: string[] = []

  for (const letra of ALFABETO) {
    const deLaLetra = banco.filter((entrada) => entrada.letra === letra)
    // Las elegidas van primero: si una respuesta se repite, queda la de ellas.
    const unicas = sinRespuestasRepetidas([
      ...deLaLetra.filter(esElegida),
      ...deLaLetra.filter((entrada) => !esElegida(entrada)),
    ])

    if (unicas.length < cantidadJugadores) {
      faltantes.push({ letra, disponibles: unicas.length })
      continue
    }

    const elegidas = unicas.filter(esElegida)
    const otras = unicas.filter((entrada) => !esElegida(entrada))
    if (elegidas.length < cantidadJugadores) completadas.push(letra)

    const mazo = [...ordenar(elegidas), ...ordenar(otras)]
    roscos.forEach((rosco, jugador) => {
      const { tipo, pista, respuesta } = mazo[jugador]
      rosco.push({ letra, tipo, pista, respuesta, estado: 'pendiente' })
    })
  }

  return faltantes.length > 0 ? { ok: false, faltantes } : { ok: true, roscos, completadas }
}
