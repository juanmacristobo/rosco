// Arma el clip del resumen en el teléfono, sin dependencias: reproduce el
// video completo en un <video> escondido, salta a cada tramo y lo vuelve a
// grabar con MediaRecorder (imagen por canvas y sonido por Web Audio). Tarda
// lo mismo que dura el resumen.
//
// El MediaRecorder no se pausa entre tramos: en cada pausa la imagen y el sonido
// se pueden cortar en puntos distintos y quedar corridos en lo que sigue.
// Mientras se salta al tramo siguiente queda congelado el último cuadro.

import { elegirMimeType } from './formatoVideo'
import { duracionTramos, type Tramo } from './momentos'

const ANCHO_MAXIMO = 1280
const CARTEL_INICIAL_MS = 1_500
const BITRATE_RESUMEN = 4_000_000
// Margen al final para que entre el último sonido, que llega apenas después.
const COLA_FINAL_MS = 200
const ESPERA_AUDIO_MS = 1_000

type Cancelacion = { cancelado: boolean }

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
async function duracionVideoMs(video: HTMLVideoElement): Promise<number> {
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

type AlProgresar = (hechoMs: number, totalMs: number) => void

type ResultadoResumen = { blob: Blob; mimeType: string }

// Sonido del video a la grabación, sin pasar por el parlante. null si no hay
// Web Audio: el resumen sale sin sonido.
type Audio = { ctx: AudioContext; pistas: MediaStreamTrack[]; listo: Promise<void> }

function conectarAudio(video: HTMLVideoElement): Audio | null {
  try {
    const ctx = new AudioContext()
    const destino = ctx.createMediaStreamDestination()
    ctx.createMediaElementSource(video).connect(destino)
    return { ctx, pistas: destino.stream.getAudioTracks(), listo: ctx.resume().catch(() => {}) }
  } catch {
    video.muted = true
    return null
  }
}

// El canvas que se graba: muestra el cartel, el video o el último cuadro.
class Lienzo {
  modo: 'cartel' | 'video' | 'congelado' = 'cartel'
  readonly canvas = document.createElement('canvas')
  private readonly ctx: CanvasRenderingContext2D
  private raf = 0

  constructor(private readonly video: HTMLVideoElement) {
    const escala = Math.min(1, ANCHO_MAXIMO / (video.videoWidth || ANCHO_MAXIMO))
    // Medidas pares: algunos códecs no aceptan otras.
    this.canvas.width = Math.round(((video.videoWidth || 1920) * escala) / 2) * 2
    this.canvas.height = Math.round(((video.videoHeight || 1080) * escala) / 2) * 2
    const ctx = this.canvas.getContext('2d')
    if (!ctx) throw new Error('No se pudo preparar el dibujo.')
    this.ctx = ctx
  }

  dibujar = () => {
    this.raf = requestAnimationFrame(this.dibujar)
    const { width, height } = this.canvas
    if (this.modo === 'cartel') this.dibujarCartel()
    else if (this.modo === 'video') this.ctx.drawImage(this.video, 0, 0, width, height)
    // Redibuja lo que ya hay, para que la grabación siga recibiendo cuadros.
    else this.ctx.drawImage(this.canvas, 0, 0)
  }

  detener() {
    cancelAnimationFrame(this.raf)
  }

  private dibujarCartel() {
    const { ctx } = this
    const { width, height } = this.canvas
    const fecha = new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, width, height)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffd60a'
    ctx.font = `bold ${Math.round(height * 0.12)}px sans-serif`
    ctx.fillText('ROSCO', width / 2, height * 0.45)
    ctx.fillStyle = '#ffffff'
    ctx.font = `bold ${Math.round(height * 0.05)}px sans-serif`
    ctx.fillText(`Resumen · ${fecha}`, width / 2, height * 0.6)
  }
}

// Pasa los tramos uno atrás del otro mientras se graba el lienzo.
async function reproducirTramos(
  video: HTMLVideoElement,
  lienzo: Lienzo,
  tramos: Tramo[],
  alProgresar: AlProgresar,
  cancelacion: Cancelacion
): Promise<void> {
  const total = duracionTramos(tramos)
  let hecho = 0
  for (const { desde, hasta } of tramos) {
    if (cancelacion.cancelado) return
    await irA(video, desde / 1000)
    lienzo.modo = 'video'
    await video.play()
    // Se graba hasta el final del tramo (o del video).
    while (!cancelacion.cancelado && !video.ended && video.currentTime * 1000 < hasta) {
      alProgresar(hecho + Math.max(0, video.currentTime * 1000 - desde), total)
      await esperar(50)
    }
    video.pause()
    lienzo.modo = 'congelado'
    hecho += hasta - desde
    alProgresar(hecho, total)
  }
}

// Lo primero que hace (sin awaits) es preparar el video y el audio, que en iOS
// necesitan el toque del usuario.
async function armarResumen(
  urlVideo: string,
  elegir: (duracionMs: number) => Tramo[],
  alProgresar: AlProgresar,
  cancelacion: Cancelacion
): Promise<ResultadoResumen> {
  const video = document.createElement('video')
  video.playsInline = true
  video.preload = 'auto'
  video.src = urlVideo
  const audio = conectarAudio(video)
  // Desbloquea la reproducción dentro del toque.
  video.play().then(() => video.pause()).catch(() => {})

  let lienzo: Lienzo | null = null
  let recorder: MediaRecorder | null = null

  try {
    if (video.readyState < 1) await esperarEvento(video, 'loadedmetadata')
    const tramos = elegir(await duracionVideoMs(video))
    if (tramos.length === 0) throw new Error('El video está vacío.')

    lienzo = new Lienzo(video)
    lienzo.dibujar()

    const stream = lienzo.canvas.captureStream(30)
    for (const pista of audio?.pistas ?? []) stream.addTrack(pista)

    const preferido = elegirMimeType()
    recorder = new MediaRecorder(stream, {
      ...(preferido ? { mimeType: preferido } : {}),
      videoBitsPerSecond: BITRATE_RESUMEN,
    })
    const partes: Blob[] = []
    recorder.ondataavailable = ({ data }) => {
      if (data.size > 0) partes.push(data)
    }
    const terminado = esperarFin(recorder)

    // El sonido tiene que estar andando antes de grabar: si arranca después que
    // la imagen, queda corrido en todo el clip.
    await Promise.race([audio?.listo, esperar(ESPERA_AUDIO_MS)])

    recorder.start(1_000)
    await esperar(CARTEL_INICIAL_MS)
    await reproducirTramos(video, lienzo, tramos, alProgresar, cancelacion)
    await esperar(COLA_FINAL_MS)
    recorder.stop()
    await terminado
    if (cancelacion.cancelado) throw new Error('cancelado')

    const mimeType = recorder.mimeType || preferido || 'video/mp4'
    return { blob: new Blob(partes, { type: mimeType }), mimeType }
  } finally {
    lienzo?.detener()
    if (recorder && recorder.state !== 'inactive') recorder.stop()
    video.pause()
    video.removeAttribute('src')
    video.load()
    void audio?.ctx.close()
  }
}

function esperarFin(recorder: MediaRecorder): Promise<void> {
  return new Promise((resolver) => {
    recorder.onstop = () => resolver()
  })
}

export type TrabajoResumen = {
  promesa: Promise<ResultadoResumen>
  alProgresar: (oyente: AlProgresar) => void
  cancelar: () => void
}

// Hay que llamarla directo desde el toque del usuario: arranca enseguida y deja
// escuchar el avance.
export function empezarResumen(
  urlVideo: string,
  elegir: (duracionMs: number) => Tramo[]
): TrabajoResumen {
  const cancelacion: Cancelacion = { cancelado: false }
  let oyente: AlProgresar = () => {}
  const promesa = armarResumen(urlVideo, elegir, (hecho, total) => oyente(hecho, total), cancelacion)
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
