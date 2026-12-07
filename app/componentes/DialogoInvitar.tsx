'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import QRCode from 'qrcode'

const ESTILO_FONDO: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 60,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
  background: 'rgba(0, 0, 0, 0.8)',
}

const ESTILO_BOTON: CSSProperties = {
  flex: 1,
  minHeight: 48,
  padding: '0 16px',
  border: 'none',
  borderRadius: 10,
  background: 'rgba(255, 255, 255, 0.12)',
  color: '#f5f5f7',
  fontFamily: 'inherit',
  fontSize: 16,
  fontWeight: 700,
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
  cursor: 'pointer',
}

export function urlSumar(): string {
  return `${window.location.origin}/sumar`
}

// Link a /sumar para que los amigos propongan preguntas.
export function DialogoInvitar({ onCerrar }: { onCerrar: () => void }) {
  const [url] = useState(urlSumar)
  const [aviso, setAviso] = useState<string | null>(null)
  const [qr, setQr] = useState<string | null>(null)

  useEffect(() => {
    let cancelado = false
    QRCode.toDataURL(url, { margin: 2, width: 480, errorCorrectionLevel: 'M' })
      .then((datos) => {
        if (!cancelado) setQr(datos)
      })
      .catch(() => {
        // Sin QR queda el link para compartir.
      })
    return () => {
      cancelado = true
    }
  }, [url])
  const puedeCompartir = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  return (
    <div role="dialog" aria-modal="true" aria-label="Invitar a sumar preguntas" style={ESTILO_FONDO}>
      <div
        style={{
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
          gap: 14,
          justifyItems: 'center',
          textAlign: 'center',
        }}
      >
        <h2 style={{ margin: 0, fontSize: 20 }}>Sumá preguntas al Rosco</h2>
        <p style={{ margin: 0, color: '#c7c7cc', fontSize: 15, lineHeight: 1.4 }}>
          Que escaneen el QR con la cámara o mandales el link. Las preguntas te llegan acá para que las apruebes.
        </p>
        {qr && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qr}
            alt="Código QR del link para sumar preguntas"
            width={240}
            height={240}
            style={{ width: 240, height: 240, borderRadius: 10, background: '#fff' }}
          />
        )}
        <p style={{ margin: 0, fontSize: 17, fontWeight: 700, wordBreak: 'break-all' }}>{url}</p>

        {aviso && <p style={{ margin: 0, color: '#8fd19e', fontSize: 14 }}>{aviso}</p>}

        <div style={{ display: 'flex', gap: 8, width: '100%' }}>
          {puedeCompartir ? (
            <button
              type="button"
              onClick={() => {
                navigator.share({ title: 'Sumá una pregunta al Rosco', url }).catch(() => {})
              }}
              style={{ ...ESTILO_BOTON, background: '#f5f5f7', color: '#111' }}
            >
              Compartir link
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(url)
                  .then(() => setAviso('Link copiado.'))
                  .catch(() => setAviso('No se pudo copiar.'))
              }}
              style={{ ...ESTILO_BOTON, background: '#f5f5f7', color: '#111' }}
            >
              Copiar link
            </button>
          )}
          <button type="button" onClick={onCerrar} style={ESTILO_BOTON}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
