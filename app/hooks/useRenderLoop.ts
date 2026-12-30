'use client'

import { useEffect, useEffectEvent, type RefObject } from 'react'

import { FPS_DIBUJO } from '@/app/lib/config'
import { anotarDiagnostico } from '@/app/lib/diagnostico'
import type { DatosDibujo } from '@/app/lib/dibujo/datos'
import { dibujarFrame } from '@/app/lib/dibujo/dibujarFrame'
import type { Disposicion } from '@/app/lib/dibujo/disposiciones'

const INTERVALO_MS = 1000 / FPS_DIBUJO
// Margen para no saltear cuadros por diferencias chicas entre los rAF.
const TOLERANCIA_MS = 4

// Dibuja la partida en el canvas a un ritmo fijo mientras esté activo.
export function useRenderLoop({
  activo,
  canvasRef,
  videoRef,
  disposicion,
  avanzar,
}: {
  activo: boolean
  canvasRef: RefObject<HTMLCanvasElement | null>
  videoRef: RefObject<HTMLVideoElement | null>
  disposicion: Disposicion
  // Avanza el juego hasta este momento y devuelve qué dibujar (null: nada).
  avanzar: (ahora: number) => DatosDibujo | null
}) {
  const alAvanzar = useEffectEvent(avanzar)

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!activo || !ctx) return

    let raf = 0
    let ultimoDibujo = -Infinity
    let cuadros = 0
    let inicioConteo = performance.now()

    const dibujar = () => {
      raf = requestAnimationFrame(dibujar)
      const ahora = performance.now()
      if (ahora - ultimoDibujo < INTERVALO_MS - TOLERANCIA_MS) return
      // Se avanza de a intervalos fijos para mantener un ritmo parejo, salvo que
      // se haya atrasado mucho.
      const atrasado = ahora - ultimoDibujo > INTERVALO_MS * 2
      ultimoDibujo = atrasado ? ahora : ultimoDibujo + INTERVALO_MS

      const datos = alAvanzar(ahora)
      if (datos) dibujarFrame(ctx, videoRef.current, datos, disposicion)

      cuadros += 1
      const transcurrido = ahora - inicioConteo
      if (transcurrido >= 1000) {
        anotarDiagnostico({ fps: Math.round((cuadros * 1000) / transcurrido) })
        cuadros = 0
        inicioConteo = ahora
      }
    }

    raf = requestAnimationFrame(dibujar)
    return () => {
      cancelAnimationFrame(raf)
      anotarDiagnostico({ fps: 0 })
    }
  }, [activo, canvasRef, videoRef, disposicion])
}
