// Arma el clip del resumen en el teléfono, sin dependencias: reproduce el
// video completo en un <video> escondido, salta a cada tramo y lo vuelve a
// grabar con MediaRecorder (imagen por canvas y sonido por Web Audio). Tarda
// lo mismo que dura el resumen.
//
// El MediaRecorder no se pausa entre tramos: en cada pausa la imagen y el sonido
// se pueden cortar en puntos distintos y quedar corridos en lo que sigue.
// Mientras se salta al tramo siguiente queda congelado el último cuadro.

import { elegirMimeType } from './grabacion'
import { duracionTramos, type Tramo } from './resumen'

const ANCHO_MAXIMO = 1280
const CARTEL_INICIAL_MS = 1_500
const BITRATE_RESUMEN = 4_000_000
// Margen al final para que entre el último sonido, que llega apenas después.
const COLA_FINAL_MS = 200
const ESPERA_AUDIO_MS = 1_000

export type Cancelacion = { cancelado: boolean }

function esperarEvento(objetivo: EventTarget, evento: string, limiteMs = 10_000): Promise<void> {
  return new Promise((resolver, rechazar) => {
    const id = window.setTimeout(() => {
      objetivo.removeEventListener(evento, listo)
      rechazar(new Error(`El video no respondió (${evento}).`))
    }, limiteMs)
    function listo() {
      window.clearTimeout(id)
      objetivo.removeEventListener(evento, listo)
      resolver()
    }
    objetivo.addEventListener(evento, listo)
  })
}

function esperar(ms: number) {
  return new Promise<void>((resolver) => window.setTimeout(resolver, ms))
}

// Los webm de MediaRecorder a veces dicen duración Infinity hasta que se
// busca más allá del final.
export async function duracionVideoMs(video: HTMLVideoElement): Promise<number> {
  if (Number.isFinite(video.duration) && video.duration > 0) return video.duration * 1000
  const cambio = esperarEvento(video, 'durationchange', 5_000).catch(() => {})
  video.currentTime = 1e7
  await cambio
  const duracion = Number.isFinite(video.duration) ? video.duration * 1000 : 0
  video.currentTime = 0
  return duracion
}

async function irA(video: HTMLVideoElement, segundos: number) {
  if (Math.abs(video.currentTime - segundos) < 0.05) return
  const listo = esperarEvento(video, 'seeked')
  video.currentTime = segundos
  await listo
}

function dibujarCartel(ctx: CanvasRenderingContext2D, ancho: number, alto: number, titulo: string, subtitulo: string) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, ancho, alto)
  ctx.fillStyle = '#ffd60a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `bold ${Math.round(alto * 0.12)}px sans-serif`
  ctx.fillText(titulo, ancho / 2, alto * 0.45)
  ctx.fillStyle = '#ffffff'
  ctx.font = `bold ${Math.round(alto * 0.05)}px sans-serif`
  ctx.fillText(subtitulo, ancho / 2, alto * 0.6)
}

export type ResultadoResumen = { blob: Blob; mimeType: string }

// Hay que llamarla directo desde el toque del usuario: lo primero que hace (sin
// awaits) es preparar el video y el audio, que en iOS necesitan ese toque.
export async function armarResumen(
  urlVideo: string,
  elegir: (duracionMs: number) => Tramo[],
  onProgreso: (hechoMs: number, totalMs: number) => void,
  cancelacion: Cancelacion
): Promise<ResultadoResumen> {
  const video = document.createElement('video')
  video.playsInline = true
  video.preload = 'auto'
  video.src = urlVideo

  // Sonido: del video a la grabación, sin pasar por el parlante.
  let ctxAudio: AudioContext | null = null
  let destino: MediaStreamAudioDestinationNode | null = null
  let audioListo: Promise<void> = Promise.resolve()
  try {
    ctxAudio = new AudioContext()
    destino = ctxAudio.createMediaStreamDestination()
    ctxAudio.createMediaElementSource(video).connect(destino)
    audioListo = ctxAudio.resume().catch(() => {})
  } catch {
    // Sin Web Audio el resumen sale sin sonido.
    ctxAudio = null
    destino = null
    video.muted = true
  }
  // Desbloquea la reproducción dentro del toque.
  video.play().then(() => video.pause()).catch(() => {})

  let raf = 0
  let recorder: MediaRecorder | null = null

  try {
    if (video.readyState < 1) await esperarEvento(video, 'loadedmetadata')
    const duracion = await duracionVideoMs(video)
    const tramos = elegir(duracion)
    if (tramos.length === 0) throw new Error('El video está vacío.')
    const total = duracionTramos(tramos)

    const escala = Math.min(1, ANCHO_MAXIMO / (video.videoWidth || ANCHO_MAXIMO))
    const ancho = Math.round((video.videoWidth || 1920) * escala / 2) * 2
    const alto = Math.round((video.videoHeight || 1080) * escala / 2) * 2
    const canvas = document.createElement('canvas')
    canvas.width = ancho
    canvas.height = alto
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('No se pudo preparar el dibujo.')

    let modo: 'cartel' | 'video' | 'congelado' = 'cartel'
    const fecha = new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })
    const dibujar = () => {
      raf = requestAnimationFrame(dibujar)
      if (modo === 'cartel') dibujarCartel(ctx, ancho, alto, 'ROSCO', `Resumen · ${fecha}`)
      else if (modo === 'video') ctx.drawImage(video, 0, 0, ancho, alto)
      // Redibuja lo que ya hay, para que la grabación siga recibiendo cuadros.
      else ctx.drawImage(canvas, 0, 0)
    }
    dibujar()

    const stream = canvas.captureStream(30)
    for (const pista of destino?.stream.getAudioTracks() ?? []) stream.addTrack(pista)

    const mimeType = elegirMimeType()
    recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: BITRATE_RESUMEN,
    })
    const partes: Blob[] = []
    recorder.ondataavailable = (evento) => {
      if (evento.data.size > 0) partes.push(evento.data)
    }
    const terminado = new Promise<void>((resolver) => {
      recorder!.onstop = () => resolver()
    })

    // El sonido tiene que estar andando antes de grabar: si arranca después que
    // la imagen, queda corrido en todo el clip.
    await Promise.race([audioListo, esperar(ESPERA_AUDIO_MS)])

    // Cartel inicial.
    recorder.start(1_000)
    await esperar(CARTEL_INICIAL_MS)

    let hecho = 0
    for (const tramo of tramos) {
      if (cancelacion.cancelado) break
      await irA(video, tramo.desde / 1000)
      modo = 'video'
      await video.play()
      // Se graba hasta el final del tramo (o del video).
      while (!cancelacion.cancelado && !video.ended && video.currentTime * 1000 < tramo.hasta) {
        onProgreso(hecho + Math.max(0, video.currentTime * 1000 - tramo.desde), total)
        await esperar(50)
      }
      video.pause()
      modo = 'congelado'
      hecho += tramo.hasta - tramo.desde
      onProgreso(hecho, total)
    }

    await esperar(COLA_FINAL_MS)
    recorder.stop()
    await terminado
    if (cancelacion.cancelado) throw new Error('cancelado')

    const tipo = recorder.mimeType || mimeType || 'video/mp4'
    return { blob: new Blob(partes, { type: tipo }), mimeType: tipo }
  } finally {
    cancelAnimationFrame(raf)
    if (recorder && recorder.state !== 'inactive') recorder.stop()
    video.pause()
    video.removeAttribute('src')
    video.load()
    void ctxAudio?.close()
  }
}

export type TrabajoResumen = {
  promesa: Promise<ResultadoResumen>
  alProgresar: (oyente: (hechoMs: number, totalMs: number) => void) => void
  cancelar: () => void
}

// Para llamar directo en el toque: arranca enseguida y deja escuchar el avance.
export function empezarResumen(
  urlVideo: string,
  elegir: (duracionMs: number) => Tramo[]
): TrabajoResumen {
  const cancelacion: Cancelacion = { cancelado: false }
  let oyente: ((hechoMs: number, totalMs: number) => void) | null = null
  const promesa = armarResumen(urlVideo, elegir, (hecho, total) => oyente?.(hecho, total), cancelacion)
  // Evita "promesa rechazada sin manejar" si nadie la espera (por ejemplo, al cancelar).
  promesa.catch(() => {})
  return {
    promesa,
    alProgresar: (nuevo) => {
      oyente = nuevo
    },
    cancelar: () => {
      cancelacion.cancelado = true
    },
  }
}
