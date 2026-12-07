'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import QRCode from 'qrcode'

import type { EstadoConexion } from '../lib/tv'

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

const TEXTO_ESTADO: Record<EstadoConexion, string> = {
  conectando: 'Conectando…',
  conectado: 'Transmitiendo',
  desconectado: 'Sin conexión, reintentando…',
}

export function DialogoTV({
  sala,
  estado,
  detalle,
  onEmpezar,
  onDetener,
  onCerrar,
}: {
  sala: string | null
  estado: EstadoConexion
  detalle?: string | null
  onEmpezar: () => void
  onDetener: () => void
  onCerrar: () => void
}) {
  const [qr, setQr] = useState<{ sala: string; imagen: string } | null>(null)
  const url = sala ? `${window.location.origin}/tv?sala=${sala}` : ''
  const origen = typeof window === 'undefined' ? '' : window.location.host

  useEffect(() => {
    if (!sala) return
    let cancelado = false
    QRCode.toDataURL(`${window.location.origin}/tv?sala=${sala}`, { margin: 2, width: 400 })
      .then((imagen) => {
        if (!cancelado) setQr({ sala, imagen })
      })
      .catch(() => {})
    return () => {
      cancelado = true
    }
  }, [sala])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Modo TV"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background: 'rgba(0, 0, 0, 0.8)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 560,
          maxHeight: '100%',
          overflowY: 'auto',
          boxSizing: 'border-box',
          padding: 18,
          borderRadius: 14,
          background: '#1c1c1e',
          color: '#f5f5f7',
          display: 'grid',
          gap: 12,
          textAlign: 'center',
        }}
      >
        <h2 style={{ margin: 0, fontSize: 20 }}>Ver el rosco en la tele</h2>

        {!sala ? (
          <>
            <p style={{ margin: 0, color: '#c7c7cc', fontSize: 15, lineHeight: 1.45 }}>
              En la tele, la compu o una tablet abrí <b>{origen}/tv</b> y poné el código que te
              voy a dar. Se ve el rosco, el reloj y la pista, nunca la respuesta.
            </p>
            <p style={{ margin: 0, color: '#8e8e93', fontSize: 13, lineHeight: 1.4 }}>
              Otra opción: duplicar la pantalla del iPhone con AirPlay (Centro de control →
              Duplicar pantalla), pero se ven también los botones y la respuesta.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={onEmpezar}
                style={{ ...ESTILO_BOTON, background: '#f5f5f7', color: '#111' }}
              >
                Empezar a transmitir
              </button>
              <button type="button" onClick={onCerrar} style={ESTILO_BOTON}>
                Cerrar
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              {qr?.sala === sala && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qr.imagen}
                  alt="Código QR para abrir la tele"
                  width={170}
                  height={170}
                  style={{ width: 170, height: 170, borderRadius: 10, background: '#fff' }}
                />
              )}
              <div style={{ display: 'grid', gap: 4 }}>
                <span style={{ color: '#c7c7cc', fontSize: 14 }}>Código de la sala</span>
                <span style={{ fontSize: 52, fontWeight: 800, letterSpacing: 8 }}>{sala}</span>
                <span style={{ color: '#c7c7cc', fontSize: 13, wordBreak: 'break-all' }}>{url}</span>
                <span
                  role="status"
                  style={{ color: estado === 'conectado' ? '#30d158' : '#ff9f0a', fontSize: 15, fontWeight: 700 }}
                >
                  {TEXTO_ESTADO[estado]}
                </span>
                {detalle && estado !== 'conectado' && (
                  <span style={{ color: '#ff6961', fontSize: 13 }}>{detalle}</span>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={onDetener} style={{ ...ESTILO_BOTON, color: '#ff6961' }}>
                Dejar de transmitir
              </button>
              <button type="button" onClick={onCerrar} style={{ ...ESTILO_BOTON, background: '#f5f5f7', color: '#111' }}>
                Listo
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
