// Cuántas veces salió cada consigna en partidas anteriores, para sortear
// primero las que menos salieron.

import { guardarLocal, leerLocal } from '@/app/lib/almacenLocal'
import { normalizar } from '@/app/lib/formato'
import type { LetraRosco } from './juego'

const CLAVE = 'rosco-usos'

// Clave: letra + respuesta normalizada.
export type Usos = Record<string, number>

function claveUso({ letra, respuesta }: Pick<LetraRosco, 'letra' | 'respuesta'>): string {
  return `${letra.trim().toUpperCase()}|${normalizar(respuesta)}`
}

export function usosDe(usos: Usos, consigna: Pick<LetraRosco, 'letra' | 'respuesta'>): number {
  return usos[claveUso(consigna)] ?? 0
}

export function cargarUsos(): Usos {
  return Object.fromEntries(
    Object.entries(leerLocal(CLAVE) ?? {}).filter(([, cantidad]) => Number.isFinite(cantidad))
  )
}

export function registrarUsos(roscos: LetraRosco[][]): void {
  const usos = cargarUsos()
  for (const consigna of roscos.flat()) {
    usos[claveUso(consigna)] = usosDe(usos, consigna) + 1
  }
  guardarLocal(CLAVE, usos)
}
