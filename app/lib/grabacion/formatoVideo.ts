import { BITRATE_VIDEO, CANVAS_ALTO, CANVAS_ANCHO, FPS_GRABACION } from '@/app/lib/config'
import { detenerStream } from './camara'

// Formatos de video, del preferido al último recurso. Safari graba en mp4.
const MIME_TYPES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
]

// En la compu, Chrome puede decir que graba un formato y fallar al empezar. El
// primero lleva el nivel de H.264 que corresponde a 1080p.
const MIME_TYPES_COMPU = ['video/mp4;codecs=avc1.42E028,mp4a.40.2', ...MIME_TYPES]
const PRUEBA_MS = 400

// El que ya se probó en este dispositivo.
let probado: string | null = null

// Graba un instante y dice si salió algo.
function graba(mimeType: string, canvas: HTMLCanvasElement, audio: MediaStreamTrack) {
  return new Promise<boolean>((resolver) => {
    try {
      const imagen = canvas.captureStream(FPS_GRABACION)
      const recorder = new MediaRecorder(new MediaStream([...imagen.getVideoTracks(), audio]), {
        mimeType,
        videoBitsPerSecond: BITRATE_VIDEO,
      })
      let bytes = 0
      recorder.ondataavailable = ({ data }) => {
        bytes += data.size
      }
      const terminar = (anduvo: boolean) => {
        detenerStream(imagen)
        resolver(anduvo)
      }
      recorder.onerror = () => terminar(false)
      recorder.onstop = () => terminar(bytes > 0)
      recorder.start()
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop()
      }, PRUEBA_MS)
    } catch {
      resolver(false)
    }
  })
}

// Busca un formato que de verdad ande, para que la partida no quede sin video.
export async function probarFormatos(): Promise<void> {
  if (probado !== null || typeof MediaRecorder === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_ANCHO
  canvas.height = CANVAS_ALTO
  const pincel = canvas.getContext('2d')
  const audio = new AudioContext()
  const pista = audio.createMediaStreamDestination().stream.getAudioTracks()[0]
  // Si la imagen no cambia, no hay cuadros para grabar.
  const id = window.setInterval(() => {
    if (!pincel) return
    pincel.fillStyle = `hsl(${performance.now() % 360} 50% 50%)`
    pincel.fillRect(0, 0, CANVAS_ANCHO, CANVAS_ALTO)
  }, 1000 / FPS_GRABACION)

  try {
    for (const mimeType of MIME_TYPES_COMPU) {
      if (MediaRecorder.isTypeSupported(mimeType) && (await graba(mimeType, canvas, pista))) {
        probado = mimeType
        return
      }
    }
  } finally {
    window.clearInterval(id)
    void audio.close().catch(() => {})
  }
}

// '' si el navegador no puede grabar.
export function elegirMimeType(): string {
  if (probado !== null) return probado
  if (typeof MediaRecorder === 'undefined') return ''
  return MIME_TYPES.find((tipo) => MediaRecorder.isTypeSupported(tipo)) ?? ''
}

export function extensionDe(mimeType: string): string {
  return mimeType.includes('mp4') ? 'mp4' : 'webm'
}
