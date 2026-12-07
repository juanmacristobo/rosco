import type { EntradaBanco } from './banco'
import { cargarConfiguracion, equiposValidos } from './configuracion'
import type { Jugador } from './juego'
import { sortearRoscos } from './sorteo'
import { cargarUsos } from './usoBanco'

export type ResultadoPartidaRapida =
  | { ok: true; jugadores: Jugador[] }
  | { ok: false; aviso: string }

// Arma una partida con los jugadores y el tiempo de la última vez y un sorteo
// nuevo del banco local, sin pasar por la vista previa. Es sincrónica (el
// banco se carga antes) para que la cámara se abra dentro del mismo toque, como
// pide iOS.
export function armarPartidaRapida(banco: readonly EntradaBanco[]): ResultadoPartidaRapida {
  const { nombres: individuales, segundos, categorias, modo, equipos } = cargarConfiguracion()
  const enEquipos = modo === 'equipos' && equiposValidos(equipos)
  const nombres = enEquipos ? equipos.map((equipo) => equipo.nombre) : individuales

  if (banco.length === 0) {
    return { ok: false, aviso: 'El banco está vacío. Cargá palabras en el Banco.' }
  }

  const resultado = sortearRoscos(banco, nombres.length, Math.random, cargarUsos(), categorias)

  if (!resultado.ok) {
    const letras = resultado.faltantes.map((falta) => falta.letra).join(', ')
    return {
      ok: false,
      aviso: `Faltan palabras para ${nombres.length} ${enEquipos ? 'equipos' : 'jugadores'} en: ${letras}. Sumalas en el Banco o prepará la partida con menos jugadores.`,
    }
  }

  return {
    ok: true,
    jugadores: nombres.map((nombre, indice) => ({
      nombre,
      rosco: resultado.roscos[indice],
      tiempoRestanteMs: segundos * 1000,
      letraActual: 0,
      terminado: false,
      ...(enEquipos ? { integrantes: equipos[indice].integrantes } : {}),
    })),
  }
}
