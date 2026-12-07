'use client'

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'

import { siguienteModoEfectos, type ModoEfectos } from '../lib/preferencias'
import { BotonFlotante } from './BotonFlotante'
import { ESTILO_CONTROLES_GRABACION } from './estilos'

const NOMBRE_EFECTOS: Record<ModoEfectos, string> = {
  parlanteYVideo: 'Efectos: parlante y video',
  soloVideo: 'Efectos: solo en el video',
  apagados: 'Efectos apagados',
}

const ESTILO_REDONDO: CSSProperties = {
  width: 40,
  height: 40,
  padding: 0,
  display: 'grid',
  placeItems: 'center',
}

const ESTILO_CARTEL: CSSProperties = {
  position: 'absolute',
  left: 'calc(env(safe-area-inset-left, 0px) + 16px)',
  bottom: 'calc(env(safe-area-inset-bottom, 0px) + 72px)',
  padding: '6px 12px',
  borderRadius: 999,
  background: 'rgba(0, 0, 0, 0.75)',
  color: '#fff',
  fontSize: 13,
  fontWeight: 700,
  pointerEvents: 'none',
}

function Icono({ children }: { children: ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const PARLANTE = <path d="M4 9h4l5-4v14l-5-4H4z" />

function IconoEfectos({ modo }: { modo: ModoEfectos }) {
  if (modo === 'parlanteYVideo') {
    return (
      <Icono>
        {PARLANTE}
        <path d="M16.5 8.5a5 5 0 0 1 0 7" />
        <path d="M19 6a8.5 8.5 0 0 1 0 12" />
      </Icono>
    )
  }
  if (modo === 'soloVideo') {
    // Cámara de video: los efectos quedan solo en la grabación.
    return (
      <Icono>
        <rect x="3" y="6.5" width="12" height="11" rx="2" />
        <path d="M15 10.5l6-3.5v10l-6-3.5z" />
      </Icono>
    )
  }
  return (
    <Icono>
      {PARLANTE}
      <path d="M17 9.5l5 5M22 9.5l-5 5" />
    </Icono>
  )
}

function IconoVoz({ activa }: { activa: boolean }) {
  return (
    <Icono>
      <path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-4 3.5V16H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" />
      {activa ? (
        <path d="M8.5 10.5h7" />
      ) : (
        <path d="M3 3l18 18" />
      )}
    </Icono>
  )
}

function IconoCambiarCamara() {
  return (
    <Icono>
      <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
      <path d="M9.5 13a2.5 2.5 0 0 1 4.5-1.5M14.5 14a2.5 2.5 0 0 1-4.5 1.5" />
      <path d="M14 10v1.5h-1.5M10 17v-1.5h1.5" />
    </Icono>
  )
}

export function ControlesGrabacion({
  cambiando,
  iniciando,
  grabando,
  onCambiarCamara,
  onDetener,
  modoEfectos,
  voz,
  onCambiarEfectos,
  onCambiarVoz,
}: {
  cambiando: boolean
  iniciando: boolean
  grabando: boolean
  onCambiarCamara: () => void
  onDetener: () => void
  modoEfectos: ModoEfectos
  voz: boolean
  onCambiarEfectos: () => void
  onCambiarVoz: () => void
}) {
  // Cartel corto que dice qué quedó elegido después de tocar un ícono.
  const [cartel, setCartel] = useState<string | null>(null)

  useEffect(() => {
    if (!cartel) return
    const id = window.setTimeout(() => setCartel(null), 1800)
    return () => window.clearTimeout(id)
  }, [cartel])

  const nombreVoz = voz ? 'Voz del turno: sí' : 'Voz del turno: no'

  return (
    <div style={ESTILO_CONTROLES_GRABACION}>
      {cartel && (
        <div role="status" style={ESTILO_CARTEL}>
          {cartel}
        </div>
      )}

      <BotonFlotante
        variante="chicoClaro"
        onClick={() => {
          onCambiarEfectos()
          setCartel(NOMBRE_EFECTOS[siguienteModoEfectos(modoEfectos)])
        }}
        ariaLabel={NOMBRE_EFECTOS[modoEfectos]}
        estilo={ESTILO_REDONDO}
      >
        <IconoEfectos modo={modoEfectos} />
      </BotonFlotante>

      <BotonFlotante
        variante="chicoClaro"
        onClick={() => {
          onCambiarVoz()
          setCartel(voz ? 'Voz del turno: no' : 'Voz del turno: sí')
        }}
        ariaLabel={nombreVoz}
        estilo={{ ...ESTILO_REDONDO, marginRight: 'auto', opacity: voz ? 1 : 0.7 }}
      >
        <IconoVoz activa={voz} />
      </BotonFlotante>

      <BotonFlotante
        variante="chicoClaro"
        onClick={onCambiarCamara}
        disabled={cambiando || iniciando}
        ariaBusy={cambiando}
        ariaLabel="Cambiar cámara"
        estilo={{ ...ESTILO_REDONDO, opacity: cambiando || iniciando ? 0.6 : 1 }}
      >
        <IconoCambiarCamara />
      </BotonFlotante>

      {grabando && (
        <BotonFlotante variante="chicoDetener" onClick={onDetener}>
          Detener
        </BotonFlotante>
      )}
    </div>
  )
}
