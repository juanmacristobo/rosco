import type { CSSProperties, ReactNode, RefObject } from 'react'

import { CANVAS_ALTO, CANVAS_ANCHO } from '@/app/lib/config'

const ESTILO_CANVAS: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'contain',
  zIndex: 0,
}

// Con display: none, iOS deja de actualizar la imagen: por eso mide 1 px.
const ESTILO_VIDEO: CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: 1,
  height: 1,
  opacity: 0,
  pointerEvents: 'none',
}

// El canvas donde se ve la partida (es lo que se graba) y, encima, los controles.
export function Escenario({
  canvasRef,
  videoRef,
  fondo,
  children,
}: {
  canvasRef: RefObject<HTMLCanvasElement | null>
  videoRef: RefObject<HTMLVideoElement | null>
  fondo: string
  children: ReactNode
}) {
  return (
    <main
      style={{
        position: 'relative',
        width: '100%',
        height: '100dvh',
        background: fondo,
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_ANCHO}
        height={CANVAS_ALTO}
        style={{ ...ESTILO_CANVAS, background: fondo }}
      />
      <video ref={videoRef} playsInline muted style={ESTILO_VIDEO} />
      {children}
    </main>
  )
}
