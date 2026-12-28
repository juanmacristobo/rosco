'use client'

import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react'

import { establecerTipoSesionAudio } from '../lib/grabacion'
import type { FaseJuego } from '../lib/juego'
import { crearSonidos, type Sonidos } from '../lib/sonidos'
import type { GrabacionParaJuego } from './useJuego'

// Reemplaza a la grabación cuando se juega sin cámara: no pide permisos ni
// graba nada, solo mantiene los efectos en el parlante y la pantalla prendida.
export function usePartidaSinCamara({
  abierta,
  faseJuego,
  sonidosRef,
  pedirWakeLock,
  soltarWakeLock,
}: {
  abierta: boolean
  faseJuego: FaseJuego
  sonidosRef: RefObject<Sonidos | null>
  pedirWakeLock: () => Promise<void>
  soltarWakeLock: () => void
}): GrabacionParaJuego {
  const ctxRef = useRef<AudioContext | null>(null)

  // Se llama dentro del toque del usuario: iOS lo exige para que haya sonido.
  const prepararSonidos = useCallback(() => {
    try {
      if (!ctxRef.current) {
        establecerTipoSesionAudio('playback')
        const ctx = new AudioContext()
        ctxRef.current = ctx
        // La salida del video queda sin conectar: no hay grabación.
        sonidosRef.current = crearSonidos(ctx, ctx.createGain())
      }
      void ctxRef.current.resume().catch(() => undefined)
    } catch {
      // Sin audio se juega igual.
    }
  }, [sonidosRef])

  // Al salir del modo se suelta todo, así la grabación arranca de cero.
  useEffect(() => {
    if (!abierta) return
    return () => {
      const ctx = ctxRef.current
      ctxRef.current = null
      if (ctx) {
        sonidosRef.current = null
        void ctx.close().catch(() => undefined)
      }
      soltarWakeLock()
    }
  }, [abierta, sonidosRef, soltarWakeLock])

  // Al volver a la app, el sistema soltó la pantalla y puede haber cortado el audio.
  const enCurso = abierta && faseJuego !== 'listo' && faseJuego !== 'fin'
  useEffect(() => {
    if (!enCurso) return
    const alVolver = () => {
      if (document.visibilityState !== 'visible') return
      void pedirWakeLock()
      void ctxRef.current?.resume().catch(() => undefined)
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [enCurso, pedirWakeLock])

  return useMemo(
    () => ({
      pedirWakeLock,
      empezarGrabacion: async () => prepararSonidos(),
      pausarGrabacionPorTurno: () => {},
      reanudarGrabacionPorTurno: () => {
        prepararSonidos()
        void pedirWakeLock()
      },
      programarFinGrabacion: soltarWakeLock,
      cancelarFinGrabacion: soltarWakeLock,
      tiempoGrabadoMs: () => null,
    }),
    [pedirWakeLock, prepararSonidos, soltarWakeLock]
  )
}
