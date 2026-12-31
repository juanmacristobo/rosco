'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

import { RESULTADOS_GRABADOS_MS } from '@/app/lib/config'
import type { GrabacionGuardada } from '@/app/lib/grabacion/almacen'
import { mensajeError } from '@/app/lib/grabacion/camara'
import type { Grabador } from '@/app/lib/grabacion/grabador'
import { Grabadora } from '@/app/lib/grabacion/grabadora'
import { limpiarMomentos } from '@/app/lib/grabacion/momentos'
import {
  buscarRespaldo,
  descartarRespaldo,
  empezarRespaldo,
  respaldarTramo,
  respaldarVideo,
} from '@/app/lib/grabacion/respaldo'
import { usePantallaEncendida } from './usePantallaEncendida'

// Un video listo para mirar, compartir o descartar.
export type VideoEnRevision = {
  archivo: File
  url: string
  mimeType: string
  duracionMs: number
  // De dónde salió, si no se acaba de grabar.
  aviso: string | null
  respaldo: 'guardando' | 'ok' | 'error' | null
}

type EstadoGrabacion = 'inactivo' | 'grabando' | 'pausado'

function avisoRecuperado({ creadoEn }: GrabacionGuardada, cortado: boolean): string {
  const fecha = new Date(creadoEn).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  return cortado
    ? `Recuperamos una grabación que se cortó (${fecha}). Puede faltarle el final. Guardalo antes de seguir: después vas a poder retomar la partida.`
    : `Recuperamos tu última grabación (${fecha})`
}

// Graba la partida que se ve en el canvas y muestra el video al terminar. Con
// `activa` en false todavía no busca el video de la última vez.
export function useGrabacion(canvasRef: RefObject<HTMLCanvasElement | null>, activa = true) {
  const pantalla = usePantallaEncendida()
  const grabadoraRef = useRef<Grabadora | null>(null)
  const finRef = useRef<number | undefined>(undefined)

  const [estado, setEstado] = useState<EstadoGrabacion>('inactivo')
  const [sinMicrofono, setSinMicrofono] = useState(false)
  const [errorMicrofono, setErrorMicrofono] = useState<string | null>(null)
  const [errorGrabacion, setErrorGrabacion] = useState<string | null>(null)
  const [revision, setRevision] = useState<VideoEnRevision | null>(null)
  const [buscando, setBuscando] = useState(true)

  function revisar(video: GrabacionGuardada, aviso: string | null = null) {
    const { blob, nombre, mimeType, duracionMs } = video
    // Sin los códecs: con ellos, algunas apps no aceptan el archivo compartido.
    const archivo = new File([blob], nombre, { type: mimeType.split(';')[0] })
    const url = URL.createObjectURL(archivo)
    setRevision({ archivo, url, mimeType, duracionMs, aviso, respaldo: null })
    return url
  }

  async function respaldar(video: GrabacionGuardada, url: string) {
    const anotar = (respaldo: VideoEnRevision['respaldo']) =>
      // Si se descartó mientras se guardaba, no hay nada que anotar.
      setRevision((actual) => (actual?.url === url ? { ...actual, respaldo } : actual))
    anotar('guardando')
    anotar((await respaldarVideo(video)) ? 'ok' : 'error')
  }

  // ---------- Grabación ----------

  function soltar() {
    window.clearTimeout(finRef.current)
    pantalla.apagar()
    grabadoraRef.current?.cerrar()
    grabadoraRef.current = null
    setEstado('inactivo')
  }

  async function iniciar() {
    const canvas = canvasRef.current
    if (!canvas || grabadoraRef.current) return

    pantalla.encender()
    setErrorGrabacion(null)
    setErrorMicrofono(null)
    setSinMicrofono(false)

    let grabadora: Grabadora | null = null
    try {
      grabadora = new Grabadora()
      grabadoraRef.current = grabadora
      const { errorMicrofono: error } = await grabadora.iniciar(canvas, {
        alEmpezar: empezarRespaldo,
        alRecibirTramo: respaldarTramo,
        alFallar: () => setErrorGrabacion('Ocurrió un error al grabar el video.'),
        alTerminar: (video) => {
          soltar()
          void respaldar(video, revisar(video))
        },
      })
      limpiarMomentos()
      if (error) {
        setSinMicrofono(true)
        setErrorMicrofono(mensajeError(error, 'micrófono'))
      }
      setEstado('grabando')
    } catch (error) {
      // Si se soltó mientras se preparaba, no es un error.
      if (grabadora && grabadoraRef.current !== grabadora) return
      // La partida sigue sin grabar, con la pantalla prendida.
      grabadora?.cerrar()
      grabadoraRef.current = null
      const detalle = error instanceof Error ? `: ${error.message}` : '.'
      setErrorGrabacion(`No se pudo iniciar la grabación${detalle}`)
    }
  }

  function detener() {
    window.clearTimeout(finRef.current)
    if (!grabadoraRef.current?.grabando) {
      soltar()
      return
    }
    pantalla.apagar()
    grabadoraRef.current.detener()
  }

  function descartar() {
    descartarRespaldo()
    setRevision(null)
    setErrorGrabacion(null)
    setSinMicrofono(false)
  }

  const grabador: Grabador = {
    iniciar: () => void iniciar(),
    pausar: () => {
      if (grabadoraRef.current?.pausar()) setEstado('pausado')
    },
    reanudar: () => {
      // Partida retomada: no hay grabación en pausa, así que empieza un video nuevo.
      if (!grabadoraRef.current) void iniciar()
      else if (grabadoraRef.current.reanudar()) setEstado('grabando')
    },
    // Se graban también unos segundos de los resultados.
    terminar: () => {
      if (!grabadoraRef.current?.grabando) soltar()
      else finRef.current = window.setTimeout(detener, RESULTADOS_GRABADOS_MS)
    },
    cancelarFin: () => window.clearTimeout(finRef.current),
    tiempoGrabadoMs: () => grabadoraRef.current?.tiempoMs() ?? null,
    sonar: (sonido) => grabadoraRef.current?.sonidos.reproducir(sonido),
    musica: (suena) => grabadoraRef.current?.sonidos.musica(suena),
    ajustarEfectos: (modo, conAuriculares) =>
      grabadoraRef.current?.sonidos.ajustarModo(modo, conAuriculares),
  }

  // ---------- Ciclo de vida ----------

  useEffect(
    () => () => {
      window.clearTimeout(finRef.current)
      grabadoraRef.current?.cerrar()
      grabadoraRef.current = null
    },
    []
  )

  const url = revision?.url
  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])

  // Al abrir la app, se ofrece el video que haya quedado de la última vez.
  useEffect(() => {
    if (!activa) return
    let cancelado = false
    void buscarRespaldo().then((respaldo) => {
      if (cancelado) return
      if (respaldo) {
        const { video, cortado } = respaldo
        const urlRecuperada = revisar(video, avisoRecuperado(video, cortado))
        // El cortado pasa a ser "la última grabación", como si hubiera terminado bien.
        if (cortado) void respaldar(video, urlRecuperada)
      }
      setBuscando(false)
    })
    return () => {
      cancelado = true
    }
  }, [activa])

  return {
    grabador,
    estado,
    sinMicrofono,
    errorMicrofono,
    errorGrabacion,
    revision,
    // true hasta saber si quedó un video de la última vez.
    buscando,
    detener,
    descartar,
    olvidarErrorMicrofono: () => setErrorMicrofono(null),
  }
}
