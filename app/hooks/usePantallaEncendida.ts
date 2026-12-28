'use client'

import { useCallback, useEffect, useMemo, useRef } from 'react'

import { anotarDiagnostico } from '@/app/lib/diagnostico'

export type PantallaEncendida = {
  encender: () => void
  apagar: () => void
}

// Evita que la pantalla se apague sola. El sistema suelta el bloqueo cada vez
// que la app pasa a segundo plano, así que al volver se pide de nuevo.
export function usePantallaEncendida(): PantallaEncendida {
  const bloqueoRef = useRef<WakeLockSentinel | null>(null)
  const pidiendoRef = useRef(false)
  const queridaRef = useRef(false)

  const encender = useCallback(async () => {
    queridaRef.current = true
    if (!navigator.wakeLock || bloqueoRef.current || pidiendoRef.current) return

    pidiendoRef.current = true
    try {
      const bloqueo = await navigator.wakeLock.request('screen')
      // Se apagó mientras se pedía.
      if (!queridaRef.current) {
        await bloqueo.release()
        return
      }
      bloqueoRef.current = bloqueo
      anotarDiagnostico({ pantallaEncendida: true })
      bloqueo.addEventListener('release', () => {
        if (bloqueoRef.current !== bloqueo) return
        bloqueoRef.current = null
        anotarDiagnostico({ pantallaEncendida: false })
      })
    } catch {
      // Sin permiso o sin batería: se sigue igual.
    } finally {
      pidiendoRef.current = false
    }
  }, [])

  const apagar = useCallback(() => {
    queridaRef.current = false
    const bloqueo = bloqueoRef.current
    bloqueoRef.current = null
    anotarDiagnostico({ pantallaEncendida: false })
    void bloqueo?.release().catch(() => {})
  }, [])

  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible' && queridaRef.current) void encender()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      document.removeEventListener('visibilitychange', alVolver)
      apagar()
    }
  }, [encender, apagar])

  return useMemo(() => ({ encender: () => void encender(), apagar }), [encender, apagar])
}
