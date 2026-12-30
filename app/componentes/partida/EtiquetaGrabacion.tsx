import { useEffect, useEffectEvent, useState, type CSSProperties } from 'react'

import { formatearTiempo } from '@/app/lib/formato'
import { desdeBorde } from './posiciones'

const INTERVALO_MS = 250

export function EtiquetaGrabacion({
  pausada,
  tiempoGrabadoMs,
  style,
}: {
  pausada: boolean
  tiempoGrabadoMs: () => number | null
  style?: CSSProperties
}) {
  const [segundos, setSegundos] = useState(0)
  const actualizar = useEffectEvent(() => setSegundos((tiempoGrabadoMs() ?? 0) / 1000))

  useEffect(() => {
    const id = window.setInterval(() => actualizar(), INTERVALO_MS)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div
      style={{
        position: 'absolute',
        top: desdeBorde('top', 16),
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 3,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 12px',
        borderRadius: 999,
        background: 'rgba(0, 0, 0, 0.6)',
        color: '#fff',
        fontFamily: 'monospace',
        fontSize: 18,
        fontWeight: 700,
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {pausada ? (
        '⏸ PAUSA'
      ) : (
        <>
          <span style={{ color: '#ff3b30' }}>●</span> REC {formatearTiempo(segundos)}
        </>
      )}
    </div>
  )
}
