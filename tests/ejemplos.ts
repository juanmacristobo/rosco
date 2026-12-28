// Datos chicos para armar cada prueba.

import { crearEntrada, type EntradaBanco } from '@/app/lib/banco/entradas'
import { ALFABETO, CUENTA_REGRESIVA_MS } from '@/app/lib/config'
import {
  crearJuego,
  reducirJuego,
  type AccionJuego,
  type Juego,
  type JugadorInicial,
} from '@/app/lib/juego/juego'

export function jugador(nombre: string, letras = 'ABC', extra = {}): JugadorInicial {
  return {
    nombre,
    rosco: [...letras].map((letra) => ({
      letra,
      tipo: 'empieza',
      pista: `Pista ${letra}`,
      respuesta: `${letra}${nombre}`,
      estado: 'pendiente',
    })),
    tiempoRestanteMs: 10_000,
    ...extra,
  }
}

export function aplicar(juego: Juego, ...acciones: AccionJuego[]): Juego {
  return acciones.reduce(reducirJuego, juego)
}

// Una partida en la que el primer jugador ya está respondiendo. Devuelve también
// el momento en el que empezó a correr su reloj.
export function partidaJugando(...jugadores: JugadorInicial[]) {
  const ahora = CUENTA_REGRESIVA_MS
  const juego = aplicar(
    crearJuego(jugadores),
    { tipo: 'INICIAR', ahora: 0 },
    { tipo: 'TICK', ahora }
  )
  return { juego, ahora }
}

export function entrada(
  letra: string,
  respuesta: string,
  extra: Partial<EntradaBanco> = {}
): EntradaBanco {
  const nueva = crearEntrada({ letra, tipo: 'empieza', pista: `Pista de ${respuesta}`, respuesta })
  return { ...nueva, id: respuesta, ...extra }
}

// Un banco con `cantidad` consignas por letra.
export function bancoCompleto(cantidad: number, categorias: string[] = []): EntradaBanco[] {
  return ALFABETO.flatMap((letra) =>
    Array.from({ length: cantidad }, (_, indice) =>
      entrada(letra, `${letra}${categorias.join('')}${indice}`, { categorias })
    )
  )
}
