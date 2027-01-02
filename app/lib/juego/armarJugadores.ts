import type { EntradaBanco } from '@/app/lib/banco/entradas'
import {
  cargarConfiguracion,
  equiposValidos,
  participantesDe,
  type Configuracion,
} from '@/app/lib/configuracion'
import type { JugadorInicial, LetraRosco } from './juego'
import { sortearRoscos } from './sorteo'
import { cargarUsos } from './usos'

export function armarJugadores(
  configuracion: Configuracion,
  roscos: LetraRosco[][]
): JugadorInicial[] {
  return participantesDe(configuracion).map((nombre, indice) => ({
    nombre,
    rosco: roscos[indice],
    tiempoRestanteMs: configuracion.segundos * 1000,
    ...(configuracion.modo === 'equipos'
      ? { integrantes: configuracion.equipos[indice].integrantes }
      : {}),
  }))
}

type PartidaArmada = { ok: true; jugadores: JugadorInicial[] } | { ok: false; aviso: string }

// Un rosco nuevo por participante, o el motivo por el que no se pudo.
function sortearPara(
  banco: readonly EntradaBanco[],
  cantidad: number,
  enEquipos: boolean,
  categorias: string[]
): { ok: true; roscos: LetraRosco[][] } | { ok: false; aviso: string } {
  if (banco.length === 0) {
    return { ok: false, aviso: 'El banco está vacío. Cargá palabras en el Banco.' }
  }

  const sorteo = sortearRoscos(banco, cantidad, { usos: cargarUsos(), categorias })
  if (sorteo.ok) return sorteo

  const letras = sorteo.faltantes.map((falta) => falta.letra).join(', ')
  return {
    ok: false,
    aviso: `Faltan palabras para ${cantidad} ${enEquipos ? 'equipos' : 'jugadores'} en: ${letras}. Sumalas en el Banco o prepará la partida con menos jugadores.`,
  }
}

// Arma una partida con los jugadores y el tiempo de la última vez y un sorteo
// nuevo, sin pasar por la vista previa. Es sincrónica (el banco se carga antes)
// para que la cámara se abra dentro del mismo toque, como pide iOS.
export function armarPartidaRapida(banco: readonly EntradaBanco[]): PartidaArmada {
  const guardada = cargarConfiguracion()
  const enEquipos = guardada.modo === 'equipos' && equiposValidos(guardada.equipos)
  const configuracion: Configuracion = { ...guardada, modo: enEquipos ? 'equipos' : 'individual' }
  const cantidad = participantesDe(configuracion).length
  const sorteo = sortearPara(banco, cantidad, enEquipos, configuracion.categorias)
  return sorteo.ok ? { ok: true, jugadores: armarJugadores(configuracion, sorteo.roscos) } : sorteo
}

// La misma partida (jugadores, equipos y tiempo) con preguntas nuevas.
export function armarRevancha(
  banco: readonly EntradaBanco[],
  iniciales: readonly JugadorInicial[]
): PartidaArmada {
  const enEquipos = iniciales.some(({ integrantes }) => integrantes?.length)
  const { categorias } = cargarConfiguracion()
  const sorteo = sortearPara(banco, iniciales.length, enEquipos, categorias)
  if (!sorteo.ok) return sorteo
  return {
    ok: true,
    jugadores: iniciales.map((inicial, indice) => ({ ...inicial, rosco: sorteo.roscos[indice] })),
  }
}
