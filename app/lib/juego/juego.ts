// Las reglas del rosco. Todo es puro y serializable: cada acción recibe el
// momento en que pasó y devuelve el juego nuevo, sin tocar el anterior.

import {
  COLA_TURNO_MS,
  CUENTA_REGRESIVA_MS,
  DELTA_MAX_TICK_MS,
  TIEMPO_POR_JUGADOR_MS,
} from '@/app/lib/config'

export type EstadoLetra = 'pendiente' | 'correcta' | 'error' | 'pasapalabra'
export type TipoPista = 'empieza' | 'contiene'

export type LetraRosco = {
  letra: string
  tipo: TipoPista
  pista: string
  respuesta: string
  estado: EstadoLetra
}

// Lo que hace falta para empezar.
export type JugadorInicial = {
  nombre: string
  rosco: LetraRosco[]
  tiempoRestanteMs?: number
  // Modo equipos: el jugador es un equipo y responde un integrante por letra,
  // rotando. En individual no están.
  integrantes?: string[]
}

export type Jugador = JugadorInicial & {
  tiempoRestanteMs: number
  letraActual: number
  terminado: boolean
  // Posición del integrante que responde.
  responde?: number
}

// listo → cuentaRegresiva → jugando → cola → esperandoTurno → cuentaRegresiva…
// La cola son los segundos que se siguen grabando después de cada turno.
export type FaseJuego =
  | 'listo'
  | 'cuentaRegresiva'
  | 'jugando'
  | 'cola'
  | 'esperandoTurno'
  | 'fin'

export type Juego = {
  fase: FaseJuego
  jugadores: Jugador[]
  iniciales: JugadorInicial[]
  turno: number
  proximoTurno: number | null
  // Última vez que se descontó el reloj.
  ultimoTs: number | null
  // Cuándo termina la cuenta regresiva o la cola.
  finFaseTs: number | null
}

export type Jugada = 'CORRECTA' | 'ERROR' | 'PASAPALABRA'

export type AccionJuego =
  | { tipo: 'INICIAR' | 'SIGUIENTE_TURNO' | 'TICK' | Jugada; ahora: number }
  | { tipo: 'CONFIGURAR'; jugadores: JugadorInicial[] }
  | { tipo: 'RETOMAR'; juego: Juego }
  | { tipo: 'REINICIAR' }

export type FilaResultado = {
  nombre: string
  aciertos: number
  errores: number
  tiempoRestanteMs: number
  integrantes?: string[]
}

export type ResultadoJuego = {
  filas: FilaResultado[]
  ganador: string | null
  empate: boolean
}

const ESTADO_DE_JUGADA: Record<Jugada, EstadoLetra> = {
  CORRECTA: 'correcta',
  ERROR: 'error',
  PASAPALABRA: 'pasapalabra',
}

// ---------- Consultas ----------

export function enCurso(juego: Juego): boolean {
  return juego.fase !== 'listo' && juego.fase !== 'fin'
}

export function jugadorEnTurno(juego: Juego): Jugador | undefined {
  return juego.jugadores[juego.turno]
}

// La consigna que se está jugando, o undefined si el jugador ya terminó.
export function consignaActual(juego: Juego): LetraRosco | undefined {
  const jugador = jugadorEnTurno(juego)
  return jugador && !jugador.terminado ? jugador.rosco[jugador.letraActual] : undefined
}

// Integrante que responde la letra actual (modo equipos), o null.
export function quienResponde(jugador: Jugador | undefined): string | null {
  if (!jugador?.integrantes?.length) return null
  return jugador.integrantes[(jugador.responde ?? 0) % jugador.integrantes.length]
}

export function segundosRestantes(jugador: Jugador | undefined): number {
  return Math.ceil((jugador?.tiempoRestanteMs ?? 0) / 1000)
}

// Lo que no se acertó: primero las falladas y después las que quedaron sin responder.
export function letrasParaRepasar({ rosco }: Jugador): LetraRosco[] {
  return [
    ...rosco.filter(({ estado }) => estado === 'error'),
    ...rosco.filter(({ estado }) => estado === 'pendiente' || estado === 'pasapalabra'),
  ]
}

// El número que se muestra en la cuenta regresiva, o null en otra fase.
export function numeroCuentaRegresiva(juego: Juego, ahora: number): number | null {
  if (juego.fase !== 'cuentaRegresiva' || juego.finFaseTs === null) return null
  return Math.max(1, Math.ceil((juego.finFaseTs - ahora) / 1000))
}

export function resultados(juego: Juego): ResultadoJuego {
  const contar = (jugador: Jugador, estado: EstadoLetra) =>
    jugador.rosco.filter((letra) => letra.estado === estado).length

  const filas = juego.jugadores
    .map((jugador) => ({
      nombre: jugador.nombre,
      aciertos: contar(jugador, 'correcta'),
      errores: contar(jugador, 'error'),
      tiempoRestanteMs: jugador.tiempoRestanteMs,
      ...(jugador.integrantes ? { integrantes: jugador.integrantes } : {}),
    }))
    .sort((a, b) => b.aciertos - a.aciertos || b.tiempoRestanteMs - a.tiempoRestanteMs)

  const [primero, segundo] = filas
  const empate =
    segundo !== undefined &&
    primero.aciertos === segundo.aciertos &&
    primero.tiempoRestanteMs === segundo.tiempoRestanteMs

  return { filas, ganador: empate || !primero ? null : primero.nombre, empate }
}

// ---------- Armado ----------

export function crearJuego(jugadores: JugadorInicial[]): Juego {
  const iniciales = jugadores.map(({ nombre, rosco, tiempoRestanteMs, integrantes }) => ({
    nombre,
    rosco: rosco.map((letra) => ({ ...letra, estado: 'pendiente' as const })),
    tiempoRestanteMs: tiempoRestanteMs ?? TIEMPO_POR_JUGADOR_MS,
    ...(integrantes?.length ? { integrantes } : {}),
  }))

  return {
    fase: 'listo',
    jugadores: iniciales.map(({ nombre, rosco, tiempoRestanteMs, integrantes }) => ({
      nombre,
      rosco,
      tiempoRestanteMs,
      letraActual: 0,
      terminado: false,
      ...(integrantes ? { integrantes, responde: 0 } : {}),
    })),
    iniciales,
    turno: 0,
    proximoTurno: null,
    ultimoTs: null,
    finFaseTs: null,
  }
}

// Prepara una partida guardada para seguirla: queda esperando el turno de
// quien estaba jugando (o del siguiente, si ese ya terminó). Los tiempos de
// performance.now() de la sesión anterior no sirven, así que se borran.
export function prepararRetomar(guardado: Juego): Juego | null {
  if (!enCurso(guardado)) return null

  let turno = guardado.fase === 'cola' ? guardado.proximoTurno : guardado.turno
  if (turno !== null && guardado.jugadores[turno]?.terminado !== false) {
    turno = buscarProximoTurno(guardado.jugadores, turno)
  }
  return turno === null ? null : esperarTurno(guardado, turno)
}

// ---------- Cambios de fase ----------

// Primer índice que cumple, dando la vuelta a la lista desde `desde`.
function buscarEnRonda<T>(
  lista: readonly T[],
  desde: number,
  cumple: (item: T) => boolean
): number | null {
  for (let salto = 0; salto < lista.length; salto += 1) {
    const indice = (desde + salto) % lista.length
    if (cumple(lista[indice])) return indice
  }
  return null
}

function buscarProximoTurno(jugadores: Jugador[], turno: number): number | null {
  return buscarEnRonda(jugadores, turno + 1, (jugador) => !jugador.terminado)
}

function empezarCuentaRegresiva(juego: Juego, ahora: number): Juego {
  return {
    ...juego,
    fase: 'cuentaRegresiva',
    proximoTurno: null,
    ultimoTs: null,
    finFaseTs: ahora + CUENTA_REGRESIVA_MS,
  }
}

function cerrarTurno(juego: Juego, ahora: number): Juego {
  return {
    ...juego,
    fase: 'cola',
    proximoTurno: buscarProximoTurno(juego.jugadores, juego.turno),
    ultimoTs: null,
    finFaseTs: ahora + COLA_TURNO_MS,
  }
}

function esperarTurno(juego: Juego, turno: number): Juego {
  return {
    ...juego,
    fase: 'esperandoTurno',
    turno,
    proximoTurno: null,
    ultimoTs: null,
    finFaseTs: null,
  }
}

// Pasa de fase cuando se cumple el tiempo de la cuenta regresiva o de la cola.
function avanzarFase(juego: Juego, ahora: number): Juego {
  if (juego.finFaseTs === null || ahora < juego.finFaseTs) return juego

  if (juego.fase === 'cuentaRegresiva') {
    return { ...juego, fase: 'jugando', ultimoTs: ahora, finFaseTs: null }
  }
  if (juego.fase !== 'cola') return juego
  if (juego.proximoTurno !== null) return esperarTurno(juego, juego.proximoTurno)
  return { ...juego, fase: 'fin', ultimoTs: null, finFaseTs: null }
}

// ---------- Turno ----------

function conJugadorEnTurno(juego: Juego, cambio: (jugador: Jugador) => Jugador): Juego {
  return {
    ...juego,
    jugadores: juego.jugadores.map((jugador, indice) =>
      indice === juego.turno ? cambio(jugador) : jugador
    ),
  }
}

// Cada descuento tiene un tope: si la app estuvo en segundo plano, no se come
// el tiempo de quien juega.
function descontarReloj(juego: Juego, ahora: number): Juego {
  const transcurrido = ahora - (juego.ultimoTs ?? ahora)
  const delta = Math.min(Math.max(0, transcurrido), DELTA_MAX_TICK_MS)

  return conJugadorEnTurno({ ...juego, ultimoTs: ahora }, (jugador) => {
    const tiempoRestanteMs = Math.max(0, jugador.tiempoRestanteMs - delta)
    return { ...jugador, tiempoRestanteMs, terminado: jugador.terminado || tiempoRestanteMs === 0 }
  })
}

// Marca la letra actual y pasa a la próxima sin resolver. En equipos, esa la
// responde otro integrante.
function responder(jugador: Jugador, estado: EstadoLetra): Jugador {
  const rosco = jugador.rosco.map((letra, indice) =>
    indice === jugador.letraActual ? { ...letra, estado } : letra
  )
  const siguiente = buscarEnRonda(
    rosco,
    jugador.letraActual + 1,
    (letra) => letra.estado === 'pendiente' || letra.estado === 'pasapalabra'
  )

  return {
    ...jugador,
    rosco,
    letraActual: siguiente ?? jugador.letraActual,
    terminado: siguiente === null,
    ...(jugador.integrantes
      ? { responde: ((jugador.responde ?? 0) + 1) % jugador.integrantes.length }
      : {}),
  }
}

// Mientras se juega, toda acción descuenta el reloj primero.
function jugar(juego: Juego, tipo: AccionJuego['tipo'], ahora: number): Juego {
  const conReloj = descontarReloj(juego, ahora)
  if (jugadorEnTurno(conReloj)?.tiempoRestanteMs === 0) return cerrarTurno(conReloj, ahora)
  if (tipo !== 'CORRECTA' && tipo !== 'ERROR' && tipo !== 'PASAPALABRA') return conReloj

  const respondido = conJugadorEnTurno(conReloj, (jugador) =>
    responder(jugador, ESTADO_DE_JUGADA[tipo])
  )
  const sigue = tipo === 'CORRECTA' && !jugadorEnTurno(respondido)?.terminado
  return sigue ? respondido : cerrarTurno(respondido, ahora)
}

export function reducirJuego(juego: Juego, accion: AccionJuego): Juego {
  switch (accion.tipo) {
    case 'REINICIAR':
      return crearJuego(juego.iniciales)
    case 'CONFIGURAR':
      return juego.fase === 'listo' ? crearJuego(accion.jugadores) : juego
    case 'RETOMAR':
      return juego.fase === 'listo' ? (prepararRetomar(accion.juego) ?? juego) : juego
  }

  if (juego.fase === 'jugando') return jugar(juego, accion.tipo, accion.ahora)

  switch (accion.tipo) {
    case 'INICIAR':
      return juego.fase === 'listo' ? empezarCuentaRegresiva(juego, accion.ahora) : juego
    case 'SIGUIENTE_TURNO':
      return juego.fase === 'esperandoTurno' ? empezarCuentaRegresiva(juego, accion.ahora) : juego
    case 'TICK':
      return avanzarFase(juego, accion.ahora)
    default:
      return juego
  }
}
