import type { ReactNode } from 'react'

import { COLOR } from './estilos'

const margenSeguro = (lado: string) => `calc(env(safe-area-inset-${lado}, 0px) + 16px)`

// Cartel centrado sobre un fondo oscuro. Es HTML, así que no sale en el video
// (solo se graba el canvas).
export function Dialogo({
  etiqueta,
  titulo,
  anchoMax = 420,
  rol = 'dialog',
  onTocarFondo,
  children,
}: {
  etiqueta: string
  titulo?: string
  anchoMax?: number
  rol?: 'dialog' | 'alertdialog'
  onTocarFondo?: () => void
  children: ReactNode
}) {
  return (
    <div
      onClick={onTocarFondo}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: ['top', 'right', 'bottom', 'left'].map(margenSeguro).join(' '),
        background: 'rgba(0, 0, 0, 0.8)',
      }}
    >
      <div
        role={rol}
        aria-modal="true"
        aria-label={etiqueta}
        onClick={(event) => event.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: anchoMax,
          maxHeight: '100%',
          overflowY: 'auto',
          boxSizing: 'border-box',
          padding: 20,
          borderRadius: 14,
          background: COLOR.tarjeta,
          color: COLOR.texto,
          display: 'grid',
          gap: 14,
          textAlign: titulo ? 'center' : undefined,
        }}
      >
        {titulo && <h2 style={{ margin: 0, fontSize: 20 }}>{titulo}</h2>}
        {children}
      </div>
    </div>
  )
}
