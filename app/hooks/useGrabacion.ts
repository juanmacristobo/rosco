'use client'

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'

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
  type Respaldo,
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

// Graba la partida que se ve en el canvas y muestra el video al terminar. Si quedó
// uno de la última vez, al abrir se muestra; con `mostrarUltimo` en false solo se
// avisa con `hayUltimo`, y se abre con verUltimo().
export function useGrabacion(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  mostrarUltimo = true
) {
  const pantalla = usePantallaEncendida()
  const grabadoraRef = useRef<Grabadora | null>(null)
  const finRef = useRef<number | undefined>(undefined)

  // Video que se cortó y todavía está guardado en trozos.
  const cortadoRef = useRef<GrabacionGuardada | null>(null)

  const [estado, setEstado] = useState<EstadoGrabacion>('inactivo')
  const [sinMicrofono, setSinMicrofono] = useState(false)
  const [errorMicrofono, setErrorMicrofono] = useState<string | null>(null)
  const [errorGrabacion, setErrorGrabacion] = useState<string | null>(null)
  const [revision, setRevision] = useState<VideoEnRevision | null>(null)
  const [buscando, setBuscando] = useState(true)
  const [hayUltimo, setHayUltimo] = useState(false)

  function revisar(video: GrabacionGuardada, aviso: string | null = null) {
    const { blob, nombre, mimeType, duracionMs } = video
    // Sin los códecs: con ellos, algunas apps no aceptan el archivo compartido.
    const archivo = new File([blob], nombre, { type: mimeType.split(';')[0] })
    const url = URL.createObjectURL(archivo)
    setHayUltimo(true)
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

  function revisarRecuperado(video: GrabacionGuardada, cortado: boolean) {
    const url = revisar(video, avisoRecuperado(video, cortado))
    // El cortado pasa a ser "la última grabación", como si hubiera terminado bien.
    if (cortado) void respaldar(video, url)
    cortadoRef.current = null
  }

  async function verUltimo() {
    const respaldo = await buscarRespaldo()
    if (respaldo) revisarRecuperado(respaldo.video, respaldo.cortado)
    else setHayUltimo(false)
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

    // Los trozos del video nuevo pisan a los del cortado: antes se guarda entero.
    if (cortadoRef.current) void respaldarVideo(cortadoRef.current)
    cortadoRef.current = null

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
    setHayUltimo(false)
    cerrarRevision()
  }

  // Deja de mostrar el video, pero la copia de respaldo queda.
  function cerrarRevision() {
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

  const recibirUltimo = useEffectEvent(({ video, cortado }: NonNullable<Respaldo>) => {
    if (mostrarUltimo) {
      revisarRecuperado(video, cortado)
      return
    }
    setHayUltimo(true)
    if (cortado) cortadoRef.current = video
  })

  // Al abrir la app se busca el video que haya quedado de la última vez.
  useEffect(() => {
    let cancelado = false
    void buscarRespaldo().then((respaldo) => {
      if (cancelado) return
      if (respaldo) recibirUltimo(respaldo)
      setBuscando(false)
    })
    return () => {
      cancelado = true
    }
  }, [])

  return {
    grabador,
    estado,
    sinMicrofono,
    errorMicrofono,
    errorGrabacion,
    revision,
    // true hasta saber si quedó un video de la última vez.
    buscando,
    hayUltimo,
    verUltimo,
    detener,
    descartar,
    cerrarRevision,
    olvidarErrorMicrofono: () => setErrorMicrofono(null),
  }
}
