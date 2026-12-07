'use client'

import { useEffect, useState, type CSSProperties } from 'react'

import type { TrabajoResumen } from '../lib/clipResumen'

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

type Estado =
  | { tipo: 'armando'; hechoMs: number; totalMs: number }
  | { tipo: 'listo'; archivo: File; url: string }
  | { tipo: 'error'; mensaje: string }

function extension(mime: string) {
  return mime.includes('mp4') ? 'mp4' : 'webm'
}

// El trabajo arranca en el toque de "Hacer resumen" (iOS necesita ese toque
// para reproducir el video con sonido); acá solo se muestra el avance.
export function DialogoResumen({
  trabajo,
  onCerrar,
}: {
  trabajo: TrabajoResumen
  onCerrar: () => void
}) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'armando', hechoMs: 0, totalMs: 0 })

  useEffect(() => {
    let activo = true
    let url: string | null = null
    trabajo.alProgresar((hechoMs, totalMs) => {
      if (activo) setEstado({ tipo: 'armando', hechoMs, totalMs })
    })
    trabajo.promesa
      .then(({ blob, mimeType }) => {
        if (!activo) return
        const fecha = new Date().toISOString().slice(0, 10)
        const archivo = new File([blob], `rosco-resumen-${fecha}.${extension(mimeType)}`, {
          type: mimeType,
        })
        url = URL.createObjectURL(blob)
        setEstado({ tipo: 'listo', archivo, url })
      })
      .catch((error: unknown) => {
        if (!activo) return
        setEstado({
          tipo: 'error',
          mensaje: error instanceof Error ? error.message : 'No se pudo armar el resumen.',
        })
      })
    return () => {
      activo = false
      trabajo.cancelar()
      if (url) URL.revokeObjectURL(url)
    }
  }, [trabajo])

  const puedeCompartir =
    estado.tipo === 'listo' &&
    typeof navigator.share === 'function' &&
    navigator.canShare?.({ files: [estado.archivo] }) === true

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Resumen"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background: 'rgba(0, 0, 0, 0.88)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 640,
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
        <h2 style={{ margin: 0, fontSize: 20 }}>Resumen para compartir</h2>

        {estado.tipo === 'armando' && (
          <>
            <p style={{ margin: 0, color: '#c7c7cc', fontSize: 15, lineHeight: 1.4 }}>
              Armando el clip con los errores, los pasapalabras y el final. Tarda lo mismo que dura
              el resumen: dejá la pantalla prendida y la app abierta.
            </p>
            <div style={{ height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${estado.totalMs > 0 ? Math.min(100, (estado.hechoMs / estado.totalMs) * 100) : 0}%`,
                  background: '#30d158',
                  transition: 'width 0.2s linear',
                }}
              />
            </div>
            <p style={{ margin: 0, fontSize: 14, color: '#c7c7cc' }}>
              {estado.totalMs > 0
                ? `${Math.floor(estado.hechoMs / 1000)} de ${Math.round(estado.totalMs / 1000)} segundos`
                : 'Preparando…'}
            </p>
            <button type="button" onClick={onCerrar} style={ESTILO_BOTON}>
              Cancelar
            </button>
          </>
        )}

        {estado.tipo === 'listo' && (
          <>
            <video
              controls
              playsInline
              src={estado.url}
              style={{ width: '100%', maxHeight: '50vh', borderRadius: 10, background: '#000' }}
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {puedeCompartir ? (
                <button
                  type="button"
                  onClick={() => {
                    navigator.share({ files: [estado.archivo], title: 'Resumen del Rosco' }).catch(() => {})
                  }}
                  style={{ ...ESTILO_BOTON, background: '#f5f5f7', color: '#111' }}
                >
                  Compartir
                </button>
              ) : (
                <a
                  href={estado.url}
                  download={estado.archivo.name}
                  style={{
                    ...ESTILO_BOTON,
                    display: 'grid',
                    placeItems: 'center',
                    textDecoration: 'none',
                    background: '#f5f5f7',
                    color: '#111',
                  }}
                >
                  Descargar
                </a>
              )}
              <button type="button" onClick={onCerrar} style={ESTILO_BOTON}>
                Cerrar
              </button>
            </div>
          </>
        )}

        {estado.tipo === 'error' && (
          <>
            <p role="alert" style={{ margin: 0, color: '#ff6961', fontSize: 15 }}>
              No se pudo armar el resumen: {estado.mensaje}
            </p>
            <button type="button" onClick={onCerrar} style={ESTILO_BOTON}>
              Cerrar
            </button>
          </>
        )}
      </div>
    </div>
  )
}
