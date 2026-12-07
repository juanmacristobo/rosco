import { normalizar } from './banco'
import type { LetraRosco } from './juego'

// Cuántas veces salió cada consigna en partidas anteriores, para sortear
// primero las que menos salieron. Clave: letra + respuesta normalizada.
export const CLAVE_USOS = 'rosco-usos'

export type UsosBanco = Record<string, number>

export function claveUso(letra: string, respuesta: string): string {
  return `${letra.trim().toUpperCase()}|${normalizar(respuesta)}`
}

export function cargarUsos(): UsosBanco {
  if (typeof window === 'undefined') return {}

  try {
    const datos: unknown = JSON.parse(window.localStorage.getItem(CLAVE_USOS) ?? '{}')
    if (!datos || typeof datos !== 'object') return {}
    const usos: UsosBanco = {}
    for (const [clave, valor] of Object.entries(datos)) {
      if (typeof valor === 'number' && Number.isFinite(valor)) usos[clave] = valor
    }
    return usos
  } catch {
    return {}
  }
}

export function registrarUsos(roscos: LetraRosco[][]): void {
  try {
    const usos = cargarUsos()
    for (const rosco of roscos) {
      for (const letra of rosco) {
        const clave = claveUso(letra.letra, letra.respuesta)
        usos[clave] = (usos[clave] ?? 0) + 1
      }
    }
    window.localStorage.setItem(CLAVE_USOS, JSON.stringify(usos))
  } catch {
    // Sin localStorage el sorteo sigue siendo al azar.
  }
}
