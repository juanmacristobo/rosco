'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import {
  detenerStream,
  mensajeError,
  pedirVideo,
  type FacingMode,
} from '@/app/lib/grabacion/camara'

const ESPERA_GIRO_MS = 300

// La cámara, conectada a un <video> escondido del que se dibuja cada cuadro.
export function useCamara() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const facingModeRef = useRef<FacingMode>('environment')
  // Se está abriendo o cambiando: los toques repetidos se ignoran.
  const ocupadaRef = useRef(false)

  const [activa, setActiva] = useState(false)
  const [iniciando, setIniciando] = useState(false)
  const [cambiando, setCambiando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const soltar = useCallback(() => {
    detenerStream(streamRef.current)
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  async function conectar(facingMode: FacingMode) {
    soltar()
    const stream = await pedirVideo(facingMode)
    const video = videoRef.current
    if (!video) {
      detenerStream(stream)
      throw new Error('No se encontró el elemento de video.')
    }

    streamRef.current = stream
    video.srcObject = stream
    await video.play().catch(() => {
      throw new Error('El navegador no pudo reproducir el video de la cámara.')
    })
    facingModeRef.current = facingMode
  }

  // Conecta la cámara y anota cómo salió. `setOcupada` prende el aviso en pantalla.
  async function abrir(facingMode: FacingMode, setOcupada: (ocupada: boolean) => void) {
    if (ocupadaRef.current) return
    ocupadaRef.current = true
    setOcupada(true)
    setError(null)
    try {
      await conectar(facingMode)
      setActiva(true)
    } catch (causa) {
      soltar()
      setActiva(false)
      setError(mensajeError(causa, 'cámara'))
    } finally {
      ocupadaRef.current = false
      setOcupada(false)
    }
  }

  function empezar() {
    if (activa) return
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        'Tu navegador no permite acceder a la cámara. Abre la página con HTTPS o en localhost.'
      )
      return
    }
    void abrir(facingModeRef.current, setIniciando)
  }

  function cambiar() {
    if (!activa) return
    const otra = facingModeRef.current === 'environment' ? 'user' : 'environment'
    void abrir(otra, setCambiando)
  }

  // Para pasar a jugar sin cámara.
  function apagar() {
    if (ocupadaRef.current) return
    soltar()
    setActiva(false)
  }

  useEffect(() => soltar, [soltar])

  // iOS puede pausar el <video> al girar el teléfono: si la cámara sigue activa,
  // se vuelve a reproducir.
  useEffect(() => {
    const video = videoRef.current
    if (!activa || !video) return
    let espera: number | undefined

    const reproducir = () => {
      if (ocupadaRef.current || !streamRef.current) return
      if (video.paused || video.readyState < 2) void video.play().catch(() => {})
    }
    const alGirar = () => {
      window.clearTimeout(espera)
      espera = window.setTimeout(reproducir, ESPERA_GIRO_MS)
    }

    video.addEventListener('pause', reproducir)
    window.addEventListener('orientationchange', alGirar)
    window.addEventListener('resize', alGirar)
    return () => {
      window.clearTimeout(espera)
      video.removeEventListener('pause', reproducir)
      window.removeEventListener('orientationchange', alGirar)
      window.removeEventListener('resize', alGirar)
    }
  }, [activa])

  return { videoRef, activa, iniciando, cambiando, error, empezar, cambiar, apagar }
}
