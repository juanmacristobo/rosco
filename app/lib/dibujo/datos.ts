import {
  consignaActual,
  jugadorEnTurno,
  numeroCuentaRegresiva,
  quienResponde,
  resultados,
  segundosRestantes,
  type EstadoLetra,
  type FaseJuego,
  type Juego,
  type ResultadoJuego,
} from '@/app/lib/juego/juego'

export type MarcadorJugador = {
  nombre: string
  segundos: number
  enTurno: boolean
}

// Lo que se ve en un cuadro. Es también lo que se manda a la tele (sin la pista):
// nunca lleva respuestas.
export type DatosDibujo = {
  estados: EstadoLetra[]
  // -1 si no hay ninguna.
  letraActiva: number
  jugador: string
  // Modo equipos: integrante que responde la letra actual.
  responde: string | null
  segundos: number
  // Con cuántos empezó.
  segundosTotales: number
  pista: string
  fase: FaseJuego
  marcador: MarcadorJugador[]
  cartel: string | null
  cuentaRegresiva: number | null
  resultados: ResultadoJuego | null
}

function textoPista(juego: Juego): string {
  const consigna = consignaActual(juego)
  // Entre turnos no se muestra la próxima pista: nadie tiene que poder pensarla
  // mientras el reloj está parado.
  if (!consigna || juego.fase === 'cola' || juego.fase === 'esperandoTurno') return ''
  const tipo = consigna.tipo === 'empieza' ? 'Empieza' : 'Contiene'
  return `${tipo} con la ${consigna.letra}: ${consigna.pista}`
}

export function datosDeJuego(juego: Juego, ahora: number): DatosDibujo {
  const jugador = jugadorEnTurno(juego)
  const nombre = jugador?.nombre ?? ''
  const anunciaTurno = juego.fase === 'cuentaRegresiva' || juego.fase === 'esperandoTurno'

  return {
    estados: jugador?.rosco.map((letra) => letra.estado) ?? [],
    letraActiva: jugador && !jugador.terminado ? jugador.letraActual : -1,
    jugador: nombre,
    responde: quienResponde(jugador),
    segundos: segundosRestantes(jugador),
    segundosTotales: (juego.iniciales[juego.turno]?.tiempoRestanteMs ?? 0) / 1000,
    pista: textoPista(juego),
    fase: juego.fase,
    marcador: juego.jugadores.map((actual, indice) => ({
      nombre: actual.nombre,
      segundos: segundosRestantes(actual),
      enTurno: indice === juego.turno,
    })),
    cartel: anunciaTurno ? `TURNO DE ${nombre.toUpperCase()}` : null,
    cuentaRegresiva: numeroCuentaRegresiva(juego, ahora),
    resultados: juego.fase === 'fin' ? resultados(juego) : null,
  }
}
