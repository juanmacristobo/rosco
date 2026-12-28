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

// Arma una partida con los jugadores y el tiempo de la última vez y un sorteo
// nuevo, sin pasar por la vista previa. Es sincrónica (el banco se carga antes)
// para que la cámara se abra dentro del mismo toque, como pide iOS.
export function armarPartidaRapida(
  banco: readonly EntradaBanco[]
): { ok: true; jugadores: JugadorInicial[] } | { ok: false; aviso: string } {
  if (banco.length === 0) {
    return { ok: false, aviso: 'El banco está vacío. Cargá palabras en el Banco.' }
  }

  const guardada = cargarConfiguracion()
  const enEquipos = guardada.modo === 'equipos' && equiposValidos(guardada.equipos)
  const configuracion: Configuracion = { ...guardada, modo: enEquipos ? 'equipos' : 'individual' }
  const cantidad = participantesDe(configuracion).length
  const sorteo = sortearRoscos(banco, cantidad, {
    usos: cargarUsos(),
    categorias: configuracion.categorias,
  })

  if (!sorteo.ok) {
    const letras = sorteo.faltantes.map((falta) => falta.letra).join(', ')
    return {
      ok: false,
      aviso: `Faltan palabras para ${cantidad} ${enEquipos ? 'equipos' : 'jugadores'} en: ${letras}. Sumalas en el Banco o prepará la partida con menos jugadores.`,
    }
  }

  return { ok: true, jugadores: armarJugadores(configuracion, sorteo.roscos) }
}
