import { useEffect, useState, type RefObject } from 'react'

import { leerDiagnostico } from '@/app/lib/diagnostico'
import { elegirMimeType } from '@/app/lib/grabacion/formatoVideo'
import { medirAlmacenamiento } from '@/app/lib/grabacion/respaldo'
import { leerTipoSesionAudio } from '@/app/lib/grabacion/sesionAudio'
import { NOMBRES_SONIDOS } from '@/app/lib/grabacion/sonidos'
import type { FaseJuego } from '@/app/lib/juego/juego'

const siNo = (valor?: boolean | string) => (valor ? 'on' : 'off')

function describirCamara(video: HTMLVideoElement | null, fase: FaseJuego): string {
  const { videoWidth: ancho = 0, videoHeight: alto = 0 } = video ?? {}
  const facingMode = pistaDe(video)?.getSettings().facingMode ?? '—'
  const relacion = alto ? (ancho / alto).toFixed(2) : '0.00'
  const { recorder } = leerDiagnostico()
  return `${ancho} x ${alto} · AR ${relacion} · ${facingMode} · ${elegirMimeType() || 'sin mime'} · rec:${recorder} · fase:${fase}`
}

function pistaDe(video: HTMLVideoElement | null): MediaStreamTrack | undefined {
  return (video?.srcObject as MediaStream | null | undefined)?.getVideoTracks()[0]
}

function describirGiro(video: HTMLVideoElement | null, vertical: boolean): string {
  const { ultimoGiro, fps } = leerDiagnostico()
  const segundos = ultimoGiro > 0 ? (performance.now() - ultimoGiro) / 1000 : 0
  const pista = pistaDe(video)
  return [
    `rot: ${vertical ? 'vertical' : 'horizontal'}`,
    `hace ${segundos.toFixed(1)}s`,
    `fps:${fps}`,
    `video:${(video?.paused ?? true) ? 'pausa' : 'play'} rs:${video?.readyState ?? 0}`,
    `pista:${pista?.readyState ?? '—'}${pista?.muted ? ' muted' : ''}`,
  ].join(' · ')
}

function describirAudio(): string {
  const { microfono, frecuenciaAudio, salida } = leerDiagnostico()
  return [
    `audio: ${microfono.sampleRate ?? 0}Hz`,
    `${microfono.channelCount ?? 0}ch`,
    `ec:${siNo(microfono.echoCancellation)}`,
    `ns:${siNo(microfono.noiseSuppression)}`,
    `agc:${siNo(microfono.autoGainControl)}`,
    `ctx:${frecuenciaAudio ?? '—'}Hz`,
    `sesión:${leerTipoSesionAudio()}`,
    `salida:${salida}`,
  ].join(' · ')
}

function describirResto(): string[] {
  const { pantallaEncendida, avisoPausa, almacenamiento, sonidos } = leerDiagnostico()
  const { persistido, usoMB, cuotaMB } = almacenamiento
  return [
    `wakeLock: ${pantallaEncendida ? 'activo' : 'inactivo'}${avisoPausa ? ` · ${avisoPausa}` : ''}`,
    `persist: ${persistido} · uso: ${usoMB} MB / cuota: ${cuotaMB} MB`,
    `sonidos: ${NOMBRES_SONIDOS.map((nombre) => `${nombre}:${sonidos[nombre] ?? '—'}`).join(' · ')}`,
  ]
}

// Datos internos para revisar problemas en el teléfono. Se abre con ?debug=1.
export function EtiquetaDiagnostico({
  fase,
  vertical,
  videoRef,
}: {
  fase: FaseJuego
  vertical: boolean
  videoRef: RefObject<HTMLVideoElement | null>
}) {
  const [lineas, setLineas] = useState<string[]>([])

  useEffect(() => {
    void medirAlmacenamiento()
  }, [])

  useEffect(() => {
    const actualizar = () => {
      const video = videoRef.current
      setLineas([
        describirCamara(video, fase),
        describirGiro(video, vertical),
        describirAudio(),
        ...describirResto(),
      ])
    }
    const id = window.setInterval(actualizar, 1000)
    return () => window.clearInterval(id)
  }, [fase, vertical, videoRef])

  return (
    <div
      style={{
        position: 'absolute',
        top: 8,
        left: 8,
        zIndex: 2,
        padding: '4px 6px',
        borderRadius: 4,
        background: 'rgba(0, 0, 0, 0.55)',
        color: '#fff',
        fontFamily: 'monospace',
        fontSize: 11,
        lineHeight: 1.3,
        whiteSpace: 'pre-line',
        pointerEvents: 'none',
      }}
    >
      {lineas.join('\n')}
    </div>
  )
}
