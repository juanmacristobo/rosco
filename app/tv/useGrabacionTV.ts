'use client'

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'

import { useCamara } from '@/app/hooks/useCamara'
import { useGrabacion } from '@/app/hooks/useGrabacion'
import { AUDIO_CONSTRAINTS } from '@/app/lib/config'
import { detenerStream, mensajeError } from '@/app/lib/grabacion/camara'
import { probarFormatos } from '@/app/lib/grabacion/formatoVideo'
import { registrarMomento } from '@/app/lib/grabacion/momentos'
import type { FaseJuego } from '@/app/lib/juego/juego'
import type { AvisoTV, EstadoCompu } from '@/app/lib/nube/canalTV'

// Graba la partida con la cámara y el micrófono de esta computadora. No decide
// nada: sigue las fases que manda el teléfono.
export function useGrabacionTV(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const [activada, setActivada] = useState(false)
  // Ya se contestó por el micrófono y se sabe en qué formato grabar.
  const [preparada, setPreparada] = useState(false)
  const [conAuriculares, setConAuriculares] = useState(false)
  const [errorMicrofono, setErrorMicrofono] = useState<string | null>(null)
  const camara = useCamara()
  // El último video no se abre solo: taparía el juego justo al querer grabar.
  const grabacion = useGrabacion(canvasRef, false)
  const faseRef = useRef<FaseJuego | null>(null)
  const conMusicaRef = useRef(false)
  const { grabador } = grabacion

  const lista = activada && preparada && camara.activa && !grabacion.buscando && !grabacion.revision

  function acompanar(fase: FaseJuego) {
    switch (fase) {
      case 'cuentaRegresiva':
      case 'jugando':
        // Si no estaba grabando, empieza: también sirve con la partida ya empezada.
        grabador.reanudar()
        // El teléfono ya decidió si los efectos van prendidos.
        grabador.ajustarEfectos('parlanteYVideo', conAuriculares)
        break
      case 'esperandoTurno':
        grabador.pausar()
        break
      case 'fin':
        grabador.terminar()
        break
      case 'listo':
        // Se cortó la partida: queda el video de lo que se jugó.
        if (grabador.tiempoGrabadoMs() !== null) grabacion.detener()
        break
    }
  }

  function ponerMusica() {
    grabador.musica(faseRef.current === 'jugando' && conMusicaRef.current)
  }

  function seguir({ fase, sonidos, momento, conMusica }: AvisoTV) {
    const cambioFase = fase !== faseRef.current
    faseRef.current = fase
    if (conMusica !== undefined) conMusicaRef.current = conMusica
    if (!lista) return

    const ms = momento && grabador.tiempoGrabadoMs()
    if (momento && ms !== null) registrarMomento({ ms, tipo: momento })
    // Primero la fase: al empezar a grabar se preparan los sonidos.
    if (cambioFase) acompanar(fase)
    sonidos.forEach(grabador.sonar)
    ponerMusica()
  }

  // Quedó lista con la partida ya empezada.
  const alcanzar = useEffectEvent(() => {
    if (faseRef.current) acompanar(faseRef.current)
    ponerMusica()
  })
  useEffect(() => {
    if (lista) alcanzar()
  }, [lista])

  // Los permisos se piden ahora, para que no aparezcan con la partida empezada.
  async function preparar() {
    setErrorMicrofono(null)
    try {
      detenerStream(await navigator.mediaDevices.getUserMedia({ audio: AUDIO_CONSTRAINTS }))
    } catch (error) {
      setErrorMicrofono(mensajeError(error, 'micrófono'))
    }
    await probarFormatos().catch(() => {})
    setPreparada(true)
  }

  function activar(auriculares: boolean) {
    setConAuriculares(auriculares)
    setActivada(true)
    camara.empezar()
    if (!preparada) void preparar()
  }

  function estadoCompu(): EstadoCompu | null {
    if (!activada) return null
    if (camara.error || grabacion.errorGrabacion) return 'error'
    if (grabacion.revision) return 'revisando'
    if (!lista) return 'preparando'
    return grabacion.estado === 'inactivo' ? 'lista' : 'grabando'
  }

  return {
    ...grabacion,
    videoRef: camara.videoRef,
    estadoCompu: estadoCompu(),
    // Se ofrece hasta que la cámara ande: si falló, se puede volver a intentar.
    puedeActivar: !camara.activa && !camara.iniciando,
    errores: [camara.error, grabacion.errorMicrofono ?? errorMicrofono, grabacion.errorGrabacion],
    activar,
    seguir,
  }
}
