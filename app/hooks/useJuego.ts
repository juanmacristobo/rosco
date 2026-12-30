'use client'

import { useRef, useState } from 'react'

import type { Grabador } from '@/app/lib/grabacion/grabador'
import { registrarMomento } from '@/app/lib/grabacion/momentos'
import { crearJugadoresDemo } from '@/app/lib/juego/demo'
import { momentoDelCambio, sonidosDelCambio, type Cambio } from '@/app/lib/juego/efectos'
import { crearJuego, enCurso, reducirJuego, type AccionJuego, type Juego } from '@/app/lib/juego/juego'
import { borrarPartida, cargarPartidaPendiente, guardarPartida } from '@/app/lib/juego/partidaGuardada'
import { registrarUsos } from '@/app/lib/juego/usos'
import type { AvisoTV } from '@/app/lib/nube/canalTV'

const INTERVALO_GUARDADO_MS = 1000

// La grabación acompaña los cambios de fase.
function avisarAlGrabador(grabador: Grabador, { antes, despues }: Cambio) {
  if (antes.fase === despues.fase) return

  switch (despues.fase) {
    case 'cuentaRegresiva':
      if (antes.fase === 'listo') grabador.iniciar()
      else grabador.reanudar()
      break
    case 'esperandoTurno':
      // Desde 'listo' es una partida retomada: no hay nada que pausar.
      if (antes.fase === 'cola') grabador.pausar()
      break
    case 'fin':
      grabador.terminar()
      break
    case 'listo':
      grabador.cancelarFin()
      break
  }
}

// Lleva la partida: aplica las acciones y dispara lo que cada una provoca.
// `avisar` le cuenta a la tele los cambios de fase, los sonidos y los momentos.
export function useJuego(grabador: Grabador, avisar: (aviso: AvisoTV) => void) {
  // `juego` no se actualiza con cada tic del reloj (30 por segundo): ese lo dibuja
  // el canvas, con el juego que devuelve dispatch.
  const [juego, setJuego] = useState(() => crearJuego(crearJugadoresDemo()))
  const juegoRef = useRef(juego)
  const ahoraRef = useRef(0)
  const ultimoGuardadoRef = useRef(0)

  // Partida que quedó a medias en una sesión anterior (Safari se cerró).
  const [partidaPendiente, setPartidaPendiente] = useState(cargarPartidaPendiente)

  function guardar({ antes, despues, accion, ahora }: Cambio) {
    // Empezó una partida (nueva o retomada): la pendiente ya no se ofrece.
    if (antes.fase === 'listo' && enCurso(despues)) setPartidaPendiente(null)

    if (!enCurso(despues)) {
      // Terminó o se reinició: no queda nada para retomar.
      if (enCurso(antes)) borrarPartida()
      return
    }

    const soloReloj = accion.tipo === 'TICK' && antes.fase === despues.fase
    if (soloReloj && ahora - ultimoGuardadoRef.current < INTERVALO_GUARDADO_MS) return
    ultimoGuardadoRef.current = ahora
    guardarPartida(despues)
  }

  function dispatch(accion: AccionJuego): Juego {
    const antes = juegoRef.current
    const despues = reducirJuego(antes, accion)
    const previo = ahoraRef.current
    const ahora = 'ahora' in accion ? accion.ahora : previo
    const cambio: Cambio = { antes, despues, accion, ahora, previo }
    juegoRef.current = despues
    ahoraRef.current = ahora

    if (accion.tipo !== 'TICK' || antes.fase !== despues.fase) setJuego(despues)
    if (antes.fase === 'listo' && despues.fase === 'cuentaRegresiva') {
      registrarUsos(despues.jugadores.map((jugador) => jugador.rosco))
    }
    guardar(cambio)

    const momento = momentoDelCambio(cambio)
    const ms = momento && grabador.tiempoGrabadoMs()
    if (momento && ms !== null) registrarMomento({ ms, tipo: momento })

    // Primero el grabador: al iniciar es quien prepara los sonidos.
    avisarAlGrabador(grabador, cambio)
    const sonidos = sonidosDelCambio(cambio)
    sonidos.forEach(grabador.sonar)
    if (antes.fase !== despues.fase || sonidos.length > 0 || momento) {
      avisar({ fase: despues.fase, sonidos, momento })
    }
    return despues
  }

  return { juego, dispatch, partidaPendiente }
}
