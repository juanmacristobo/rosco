// Preguntas que se le ofrecen al dueño en /elegir, de a una, para que decida si entran
// al banco.

import { normalizar } from '@/app/lib/formato'
import type { EntradaBanco, EntradaNueva } from './entradas'

// delPrograma: la palabra salió en el Pasapalabra argentino. La pista es propia.
export type Candidata = EntradaNueva & { delPrograma?: boolean }

export function claveCandidata({ letra, respuesta }: Pick<EntradaNueva, 'letra' | 'respuesta'>) {
  return `${letra}|${normalizar(respuesta)}`
}

// Las que faltan decidir: ni elegidas ni rechazadas antes, ni ya en el banco.
export function candidatasPendientes(
  candidatas: readonly Candidata[],
  banco: readonly EntradaBanco[],
  decididas: readonly string[]
): Candidata[] {
  const fuera = new Set([...decididas, ...banco.map(claveCandidata)])
  return candidatas.filter((candidata) => !fuera.has(claveCandidata(candidata)))
}
