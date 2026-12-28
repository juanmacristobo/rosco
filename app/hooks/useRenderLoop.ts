'use client'

import { useEffect, useRef, type RefObject } from 'react'

import { FPS_DIBUJO } from '../lib/config'
import { dibujarFrame, type DatosDibujo, type Disposicion } from '../lib/dibujo'

const INTERVALO_DIBUJO_MS = 1000 / FPS_DIBUJO
// Margen para no saltear cuadros por diferencias chicas entre los rAF.
const TOLERANCIA_DIBUJO_MS = 4
import { quienResponde, resultados, type AccionJuego, type Juego } from '../lib/juego'

function construirDatosDibujo(juego: Juego, ahora: number): DatosDibujo {
  const jugador = juego.jugadores[juego.turno]
  const letra = jugador && !jugador.terminado ? jugador.rosco[jugador.letraActual] : undefined
  // Entre turnos no se muestra la próxima pista: nadie tiene que poder pensarla
  // mientras el reloj está parado.
  const entreTurnos = juego.fase === 'cola' || juego.fase === 'esperandoTurno'
  const cuentaRegresiva =
    juego.fase === 'cuentaRegresiva' && juego.finFaseTs !== null
      ? Math.max(1, Math.ceil((juego.finFaseTs - ahora) / 1000))
      : null

  return {
    estados: jugador ? jugador.rosco.map((item) => item.estado) : [],
    letraActiva: jugador && !jugador.terminado ? jugador.letraActual : -1,
    jugador: jugador?.nombre ?? '',
    responde: quienResponde(jugador),
    segundos: Math.ceil((jugador?.tiempoRestanteMs ?? 0) / 1000),
    pista: letra && !entreTurnos
      ? `${letra.tipo === 'empieza' ? 'Empieza' : 'Contiene'} con la ${letra.letra}: ${letra.pista}`
      : '',
    fase: juego.fase,
    marcador: juego.jugadores.map((actual, indice) => ({
      nombre: actual.nombre,
      segundos: Math.ceil(actual.tiempoRestanteMs / 1000),
      enTurno: indice === juego.turno,
    })),
    cartel:
      juego.fase === 'cuentaRegresiva' || juego.fase === 'esperandoTurno'
        ? `TURNO DE ${(jugador?.nombre ?? '').toUpperCase()}`
        : null,
    cuentaRegresiva,
    resultados: juego.fase === 'fin' ? resultados(juego) : null,
  }
}

export function useRenderLoop({
  activa,
  pausado,
  canvasRef,
  videoRef,
  rafRef,
  dispatchRef,
  juegoRef,
  publicarRef,
  disposicion,
}: {
  activa: boolean
  // Con una pantalla que tapa todo el canvas (revisión, banco, preparación) no
  // se dibuja: no se ve ni se graba nada.
  pausado: boolean
  canvasRef: RefObject<HTMLCanvasElement | null>
  videoRef: RefObject<HTMLVideoElement | null>
  rafRef: RefObject<number | null>
  dispatchRef: RefObject<(accion: AccionJuego) => void>
  juegoRef: RefObject<Juego>
  // Modo TV: recibe lo que se dibuja en cada frame.
  publicarRef?: RefObject<(datos: DatosDibujo) => void>
  disposicion?: Disposicion
}) {
  // DEBUG TEMPORAL: FPS reales. El contador se incrementa en cada frame sin
  // provocar renders; el valor se recalcula una vez por segundo.
  const fpsRef = useRef(0)
  const framesRef = useRef(0)
  const inicioFpsRef = useRef(0)

  useEffect(() => {
    if (!activa || pausado) return

    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    framesRef.current = 0
    inicioFpsRef.current = performance.now()
    fpsRef.current = 0
    let ultimoDibujo = -Infinity

    const dibujar = () => {
      const ahora = performance.now()
      rafRef.current = requestAnimationFrame(dibujar)

      if (ahora - ultimoDibujo < INTERVALO_DIBUJO_MS - TOLERANCIA_DIBUJO_MS) return
      // Se avanza de a intervalos fijos para mantener un ritmo parejo.
      ultimoDibujo =
        ahora - ultimoDibujo > INTERVALO_DIBUJO_MS * 2
          ? ahora
          : ultimoDibujo + INTERVALO_DIBUJO_MS

      dispatchRef.current({ tipo: 'TICK', ahora })
      const datos = construirDatosDibujo(juegoRef.current, ahora)
      dibujarFrame(ctx, video, datos, disposicion)
      publicarRef?.current(datos)

      framesRef.current += 1
      const transcurrido = ahora - inicioFpsRef.current
      if (transcurrido >= 1000) {
        fpsRef.current = Math.round((framesRef.current * 1000) / transcurrido)
        framesRef.current = 0
        inicioFpsRef.current = ahora
      }
    }

    rafRef.current = requestAnimationFrame(dibujar)

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      fpsRef.current = 0
      framesRef.current = 0
    }
  }, [activa, pausado, canvasRef, videoRef, rafRef, dispatchRef, juegoRef, publicarRef, disposicion])

  return { fpsRef }
}
