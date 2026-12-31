'use client'

import { useCallback, useEffect, useMemo, useRef } from 'react'

import type { Grabador } from '@/app/lib/grabacion/grabador'
import { establecerTipoSesionAudio } from '@/app/lib/grabacion/sesionAudio'
import { crearSonidos, type Sonidos } from '@/app/lib/grabacion/sonidos'
import { usePantallaEncendida } from './usePantallaEncendida'

// Reemplaza a la grabación cuando se juega sin cámara: no pide permisos ni
// graba nada, solo mantiene los efectos en el parlante y la pantalla prendida.
export function usePartidaSinCamara(abierta: boolean): Grabador {
  const { encender, apagar } = usePantallaEncendida()
  const audioRef = useRef<{ ctx: AudioContext; sonidos: Sonidos } | null>(null)

  // Se llama dentro del toque del usuario: iOS lo exige para que haya sonido.
  const seguir = useCallback(() => {
    try {
      if (!audioRef.current) {
        establecerTipoSesionAudio('playback')
        const ctx = new AudioContext()
        audioRef.current = { ctx, sonidos: crearSonidos(ctx) }
      }
      void audioRef.current.ctx.resume().catch(() => {})
    } catch {
      // Sin audio se juega igual.
    }
    encender()
  }, [encender])

  useEffect(() => {
    if (!abierta) return

    // En segundo plano el sistema puede haber cortado el audio.
    const alVolver = () => {
      if (document.visibilityState === 'visible') {
        void audioRef.current?.ctx.resume().catch(() => {})
      }
    }
    document.addEventListener('visibilitychange', alVolver)

    // Al salir del modo se suelta todo, así la grabación arranca de cero.
    return () => {
      document.removeEventListener('visibilitychange', alVolver)
      void audioRef.current?.ctx.close().catch(() => {})
      audioRef.current = null
      apagar()
    }
  }, [abierta, apagar])

  return useMemo(
    () => ({
      iniciar: seguir,
      pausar: () => {},
      reanudar: seguir,
      terminar: apagar,
      cancelarFin: apagar,
      tiempoGrabadoMs: () => null,
      sonar: (sonido) => audioRef.current?.sonidos.reproducir(sonido),
      musica: (suena) => audioRef.current?.sonidos.musica(suena),
      ajustarEfectos: (modo) => audioRef.current?.sonidos.ajustarModo(modo),
    }),
    [seguir, apagar]
  )
}
