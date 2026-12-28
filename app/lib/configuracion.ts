// Lo que se eligió en "Preparar partida", para ofrecerlo la próxima vez.

import { guardarLocal, leerLocal } from './almacenLocal'
import { limpiarCategorias } from './banco/categorias'
import {
  MAX_JUGADORES,
  TIEMPO_MAX_SEGUNDOS,
  TIEMPO_MIN_SEGUNDOS,
  TIEMPO_POR_JUGADOR_MS,
} from './config'

export type ModoJuego = 'individual' | 'equipos'

export type Equipo = {
  nombre: string
  integrantes: string[]
}

export type Configuracion = {
  // Jugadores del modo individual.
  nombres: string[]
  segundos: number
  // Vacío: todas las categorías.
  categorias: string[]
  modo: ModoJuego
  // Siempre 2, aunque se juegue individual (así no se pierden al cambiar).
  equipos: Equipo[]
}

const CLAVE = 'rosco-config'
const SEGUNDOS_POR_DEFECTO = TIEMPO_POR_JUGADOR_MS / 1000
const NOMBRES_DE_EQUIPOS = ['Equipo A', 'Equipo B']
export const MAX_INTEGRANTES = 8
export const MAX_LARGO_NOMBRE_EQUIPO = 40

export function nombrePorDefecto(indice: number): string {
  return `Jugador ${indice + 1}`
}

export function limitarSegundos(segundos: number): number {
  if (!Number.isFinite(segundos)) return SEGUNDOS_POR_DEFECTO
  return Math.min(TIEMPO_MAX_SEGUNDOS, Math.max(TIEMPO_MIN_SEGUNDOS, Math.round(segundos)))
}

// Un equipo puede jugar con al menos 1 integrante.
export function equiposValidos(equipos: Equipo[]): boolean {
  return equipos.every((equipo) => equipo.nombre.trim() !== '' && equipo.integrantes.length > 0)
}

// Los textos de una lista, recortados y sin vacíos.
function leerTextos(datos: unknown): string[] {
  if (!Array.isArray(datos)) return []
  return datos
    .filter((valor): valor is string => typeof valor === 'string')
    .map((valor) => valor.trim())
    .filter(Boolean)
}

function leerEquipos(datos: unknown): Equipo[] {
  return NOMBRES_DE_EQUIPOS.map((porDefecto, indice) => {
    const crudo = (Array.isArray(datos) ? datos[indice] : null) as Partial<Equipo> | null
    const [nombre = porDefecto] = leerTextos([crudo?.nombre])
    return {
      nombre: nombre.slice(0, MAX_LARGO_NOMBRE_EQUIPO),
      integrantes: leerTextos(crudo?.integrantes)
        .map((integrante) => integrante.slice(0, MAX_LARGO_NOMBRE_EQUIPO))
        .slice(0, MAX_INTEGRANTES),
    }
  })
}

// Completa lo que falte y descarta lo que no sirva.
function sanear(datos: Partial<Configuracion> | null): Configuracion {
  const nombres = leerTextos(datos?.nombres).slice(0, MAX_JUGADORES)
  return {
    nombres: nombres.length > 0 ? nombres : [nombrePorDefecto(0), nombrePorDefecto(1)],
    segundos: limitarSegundos(datos?.segundos ?? SEGUNDOS_POR_DEFECTO),
    categorias: limpiarCategorias(datos?.categorias),
    modo: datos?.modo === 'equipos' ? 'equipos' : 'individual',
    equipos: leerEquipos(datos?.equipos),
  }
}

export function cargarConfiguracion(): Configuracion {
  return sanear(leerLocal(CLAVE) as Partial<Configuracion> | null)
}

export function guardarConfiguracion(configuracion: Configuracion): void {
  guardarLocal(CLAVE, sanear(configuracion))
}

// true si ya se preparó al menos una partida en este dispositivo.
export function hayConfiguracionGuardada(): boolean {
  return leerLocal(CLAVE) !== null
}

// Nombres de quienes juegan un rosco: los jugadores o los equipos.
export function participantesDe({ modo, nombres, equipos }: Configuracion): string[] {
  return modo === 'equipos' ? equipos.map((equipo) => equipo.nombre) : nombres
}
