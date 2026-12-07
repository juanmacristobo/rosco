'use client'

import type { CSSProperties } from 'react'

// Reemplaza a window.confirm: en iOS Safari el cartel nativo puede no aparecer
// o trabar los toques después de rotar. Este se dibuja en HTML, así que no
// aparece en el video (solo se graba el canvas).

const ESTILO_FONDO: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 60,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding:
    'calc(env(safe-area-inset-top, 0px) + 16px) calc(env(safe-area-inset-right, 0px) + 16px) calc(env(safe-area-inset-bottom, 0px) + 16px) calc(env(safe-area-inset-left, 0px) + 16px)',
  background: 'rgba(0, 0, 0, 0.7)',
}

const ESTILO_CAJA: CSSProperties = {
  width: '100%',
  maxWidth: 420,
  maxHeight: '100%',
  overflowY: 'auto',
  boxSizing: 'border-box',
  padding: 20,
  borderRadius: 14,
  background: '#1c1c1e',
  color: '#f5f5f7',
  display: 'grid',
  gap: 16,
}

const ESTILO_BOTON: CSSProperties = {
  flex: 1,
  minHeight: 48,
  padding: '0 16px',
  border: 'none',
  borderRadius: 10,
  fontFamily: 'inherit',
  fontSize: 16,
  fontWeight: 700,
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
  cursor: 'pointer',
}

export function DialogoConfirmacion({
  mensaje,
  textoConfirmar,
  textoCancelar = 'Cancelar',
  peligro = false,
  onConfirmar,
  onCancelar,
}: {
  mensaje: string
  textoConfirmar: string
  textoCancelar?: string
  peligro?: boolean
  onConfirmar: () => void
  onCancelar: () => void
}) {
  return (
    <div style={ESTILO_FONDO} onClick={onCancelar}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={mensaje}
        style={ESTILO_CAJA}
        onClick={(event) => event.stopPropagation()}
      >
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.4 }}>{mensaje}</p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            onClick={onCancelar}
            style={{
              ...ESTILO_BOTON,
              background: 'rgba(255, 255, 255, 0.12)',
              color: '#f5f5f7',
            }}
          >
            {textoCancelar}
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            style={{
              ...ESTILO_BOTON,
              background: peligro ? '#d62839' : '#f5f5f7',
              color: peligro ? '#fff' : '#111',
            }}
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  )
}
