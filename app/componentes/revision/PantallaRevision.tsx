import { useState, type CSSProperties } from 'react'

import { desdeBorde } from '@/app/componentes/partida/posiciones'
import { TOQUE } from '@/app/componentes/ui/estilos'
import type { VideoEnRevision } from '@/app/hooks/useGrabacion'
import { compartirArchivo, descargarUrl, sePuedeCompartir } from '@/app/lib/archivos'
import { formatearTiempo } from '@/app/lib/formato'
import { empezarResumen, type TrabajoResumen } from '@/app/lib/grabacion/clipResumen'
import { cargarMomentos, elegirTramos } from '@/app/lib/grabacion/momentos'
import { DialogoResumen } from './DialogoResumen'

const BORDES = ['top', 'right', 'bottom', 'left'] as const

const ESTILO_AVISO: CSSProperties = {
  margin: 0,
  padding: '10px 14px',
  borderRadius: 10,
  background: 'rgba(255, 255, 255, 0.12)',
  color: '#fff',
  fontSize: 15,
  lineHeight: 1.4,
}

const ESTILO_BOTON: CSSProperties = {
  ...TOQUE,
  minHeight: 60,
  border: 'none',
  borderRadius: 999,
  background: 'rgba(255, 255, 255, 0.92)',
  color: '#000',
  fontSize: 18,
  fontWeight: 700,
}

const TEXTO_RESPALDO = {
  guardando: 'Guardando copia de respaldo…',
  ok: '✓ Copia de respaldo guardada',
  error: '⚠ No se pudo guardar la copia de respaldo',
}

function sePuedeResumir(): boolean {
  return typeof MediaRecorder !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype
}

function DatosDelVideo({ video, resolucion }: { video: VideoEnRevision; resolucion: string }) {
  const megas = video.archivo.size / (1024 * 1024)
  const segundos = video.duracionMs / 1000
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px 16px',
        color: '#fff',
        fontFamily: 'monospace',
        fontSize: 13,
      }}
    >
      <span>Formato: {video.mimeType}</span>
      <span>Tamaño: {megas.toFixed(2)} MB</span>
      <span>Duración: {formatearTiempo(segundos)}</span>
      <span>Resolución: {resolucion}</span>
      <span>MB/min: {segundos > 0 ? ((megas * 60) / segundos).toFixed(2) : '—'}</span>
    </div>
  )
}

export function PantallaRevision({
  video,
  partida,
  onVolver,
  onDescartar,
}: {
  video: VideoEnRevision
  // Solo si el video es de una partida que recién terminó.
  partida?: { onRepasar: () => void; onRevancha: () => void }
  // Si está, se puede salir sin borrar el video.
  onVolver?: () => void
  onDescartar: () => void
}) {
  const { archivo, url, aviso, respaldo } = video
  const [resolucion, setResolucion] = useState('—')
  const [errorCompartir, setErrorCompartir] = useState<string | null>(null)
  const [resumen, setResumen] = useState<TrabajoResumen | null>(null)

  function compartir() {
    compartirArchivo(archivo, 'Rosco', (error) => {
      const detalle = error instanceof Error ? `: ${error.message}` : '.'
      setErrorCompartir(`No se pudo compartir el video${detalle}`)
    })
  }

  // Sin awaits: el video del resumen se desbloquea con este toque.
  function resumir() {
    setResumen(empezarResumen(url, (duracionMs) => elegirTramos(cargarMomentos(), duracionMs)))
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        padding: BORDES.map((lado) => desdeBorde(lado, 16)).join(' '),
        background: 'rgba(0, 0, 0, 0.95)',
        overflowY: 'auto',
      }}
    >
      {aviso && <p style={ESTILO_AVISO}>{aviso}</p>}
      {respaldo && (
        <p
          style={{
            margin: 0,
            color: respaldo === 'error' ? '#ffd60a' : '#fff',
            fontSize: 14,
            lineHeight: 1.4,
          }}
        >
          {TEXTO_RESPALDO[respaldo]}
        </p>
      )}

      <video
        controls
        playsInline
        src={url}
        onLoadedMetadata={({ currentTarget: { videoWidth, videoHeight } }) =>
          setResolucion(`${videoWidth} x ${videoHeight}`)
        }
        style={{
          flex: 1,
          // Con muchos botones, la pantalla se desplaza en vez de aplastar el video.
          minHeight: '40dvh',
          width: '100%',
          objectFit: 'contain',
          background: '#000',
          borderRadius: 12,
        }}
      />
      <DatosDelVideo video={video} resolucion={resolucion} />

      {errorCompartir && (
        <p role="alert" style={{ ...ESTILO_AVISO, background: 'rgba(214, 40, 57, 0.9)' }}>
          {errorCompartir}
        </p>
      )}

      {sePuedeCompartir(archivo) && (
        <button
          type="button"
          onClick={compartir}
          style={{
            ...ESTILO_BOTON,
            minHeight: 64,
            background: '#d62839',
            color: '#fff',
            fontSize: 20,
          }}
        >
          Compartir / Guardar
        </button>
      )}
      <button type="button" onClick={() => descargarUrl(url, archivo.name)} style={ESTILO_BOTON}>
        Descargar
      </button>
      {sePuedeResumir() && (
        <button type="button" onClick={resumir} style={ESTILO_BOTON}>
          Hacer resumen corto
        </button>
      )}
      {partida && (
        <div style={{ display: 'flex', gap: 12 }}>
          <button type="button" onClick={partida.onRepasar} style={{ ...ESTILO_BOTON, flex: 1 }}>
            Ver falladas
          </button>
          <button type="button" onClick={partida.onRevancha} style={{ ...ESTILO_BOTON, flex: 1 }}>
            Revancha
          </button>
        </div>
      )}
      {/* Sin la copia de respaldo, al salir se perdería. */}
      {onVolver && respaldo !== 'guardando' && respaldo !== 'error' && (
        <button type="button" onClick={onVolver} style={ESTILO_BOTON}>
          Volver (queda guardado hasta que grabes otro)
        </button>
      )}
      <button type="button" onClick={onDescartar} style={ESTILO_BOTON}>
        Descartar y grabar de nuevo
      </button>

      {resumen && <DialogoResumen trabajo={resumen} onCerrar={() => setResumen(null)} />}
    </div>
  )
}
