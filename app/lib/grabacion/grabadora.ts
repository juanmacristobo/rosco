// Una grabación: junta el canvas, el micrófono y los efectos en un solo video.
// Se crea una por partida y no se reutiliza.

import { BITRATE_AUDIO, BITRATE_VIDEO, FPS_GRABACION } from '@/app/lib/config'
import { anotarDiagnostico } from '@/app/lib/diagnostico'
import { fechaCompacta, horaCompacta } from '@/app/lib/formato'
import { DURACION_TRAMO_MS, type GrabacionEnCurso, type GrabacionGuardada } from './almacen'
import { detenerStream, pedirMicrofono } from './camara'
import { elegirMimeType, extensionDe } from './formatoVideo'
import { crearSalidaIOS, esIOS, type SalidaIOS } from './salidaIOS'
import { establecerTipoSesionAudio } from './sesionAudio'
import { crearSonidos, type Sonidos } from './sonidos'

type Avisos = {
  alEmpezar: (datos: GrabacionEnCurso) => void
  alRecibirTramo: (tramo: Blob) => void
  alTerminar: (video: GrabacionGuardada) => void
  alFallar: () => void
}

function datosDeVideo(mimeType: string): GrabacionEnCurso {
  const ahora = new Date()
  return {
    mimeType,
    creadoEn: ahora.getTime(),
    nombre: `rosco-${fechaCompacta(ahora)}-${horaCompacta(ahora)}.${extensionDe(mimeType)}`,
  }
}

export class Grabadora {
  readonly sonidos: Sonidos
  private readonly ctx: AudioContext
  private readonly mezcla: MediaStreamAudioDestinationNode
  private readonly salidaIOS: SalidaIOS | null
  private microfono: MediaStream | null = null
  private imagen: MediaStream | null = null
  private recorder: MediaRecorder | null = null
  private cerrada = false
  // Tiempo de los tramos ya grabados y comienzo del actual (null: en pausa).
  private acumuladoMs = 0
  private inicioTramo: number | null = null

  // Hay que crearla dentro del toque: si no, iOS no deja sonar los efectos.
  constructor() {
    establecerTipoSesionAudio('play-and-record')
    this.ctx = new AudioContext()
    this.mezcla = this.ctx.createMediaStreamDestination()
    this.salidaIOS = esIOS() ? crearSalidaIOS(this.ctx) : null
    this.sonidos = crearSonidos(this.ctx, this.mezcla, this.salidaIOS?.nodo)
    anotarDiagnostico({ frecuenciaAudio: this.ctx.sampleRate })
  }

  // Pide el micrófono y empieza a grabar. Si no hay micrófono graba igual, y
  // devuelve por qué falló.
  async iniciar(canvas: HTMLCanvasElement, avisos: Avisos): Promise<{ errorMicrofono: unknown }> {
    await this.ctx.resume()
    const errorMicrofono = await this.conectarMicrofono()
    if (this.cerrada) throw new Error('La grabación se canceló.')

    this.imagen = canvas.captureStream(FPS_GRABACION)
    if (this.microfono) this.imagen.addTrack(this.mezcla.stream.getAudioTracks()[0])
    this.recorder = this.crearRecorder(this.imagen, avisos)
    this.recorder.start(DURACION_TRAMO_MS)
    this.inicioTramo = performance.now()
    anotarDiagnostico({ recorder: 'recording', avisoPausa: null })
    return { errorMicrofono }
  }

  private async conectarMicrofono(): Promise<unknown> {
    try {
      const microfono = await pedirMicrofono()
      if (this.cerrada) {
        detenerStream(microfono)
        return null
      }
      this.microfono = microfono
      this.ctx.createMediaStreamSource(microfono).connect(this.mezcla)
      const ajustes = microfono.getAudioTracks()[0]?.getSettings() ?? {}
      this.sonidos.ajustarMicrofono(ajustes.echoCancellation === true)
      this.salidaIOS?.usarParlante()
      anotarDiagnostico({ microfono: ajustes })
      return null
    } catch (error) {
      return error
    }
  }

  private crearRecorder(stream: MediaStream, avisos: Avisos): MediaRecorder {
    const preferido = elegirMimeType()
    const recorder = new MediaRecorder(stream, {
      videoBitsPerSecond: BITRATE_VIDEO,
      audioBitsPerSecond: BITRATE_AUDIO,
      ...(preferido ? { mimeType: preferido } : {}),
    })
    const tramos: Blob[] = []
    avisos.alEmpezar(datosDeVideo(recorder.mimeType || preferido || 'video/mp4'))

    recorder.ondataavailable = ({ data }) => {
      if (data.size === 0) return
      tramos.push(data)
      avisos.alRecibirTramo(data)
    }
    recorder.onerror = avisos.alFallar
    recorder.onstop = () => {
      this.pararReloj()
      const datos = datosDeVideo(recorder.mimeType || preferido || 'video/webm')
      this.cerrar()
      establecerTipoSesionAudio('playback')
      avisos.alTerminar({
        ...datos,
        blob: new Blob(tramos, { type: datos.mimeType }),
        duracionMs: Math.round(this.acumuladoMs),
      })
    }
    return recorder
  }

  get grabando(): boolean {
    return this.recorder !== null && this.recorder.state !== 'inactive'
  }

  // null si todavía no empezó a grabar.
  tiempoMs(): number | null {
    if (!this.recorder) return null
    const actual = this.inicioTramo === null ? 0 : performance.now() - this.inicioTramo
    return this.acumuladoMs + actual
  }

  private pararReloj(): void {
    this.acumuladoMs = this.tiempoMs() ?? 0
    this.inicioTramo = null
  }

  // Devuelve si quedó en pausa. Si el navegador no puede, sigue grabando.
  pausar(): boolean {
    if (this.recorder?.state !== 'recording') return false
    try {
      this.recorder.pause()
      this.pararReloj()
      anotarDiagnostico({ recorder: 'paused', avisoPausa: null })
      return true
    } catch {
      anotarDiagnostico({ avisoPausa: 'pausa no disponible: sigue grabando' })
      return false
    }
  }

  // Devuelve si volvió a grabar.
  reanudar(): boolean {
    if (this.recorder?.state !== 'paused') return false
    try {
      this.recorder.resume()
      this.inicioTramo = performance.now()
      anotarDiagnostico({ recorder: 'recording', avisoPausa: null })
      return true
    } catch {
      anotarDiagnostico({ avisoPausa: 'no se pudo reanudar la grabación' })
      return false
    }
  }

  // El video llega después, por alTerminar.
  detener(): void {
    if (!this.grabando) return
    this.pararReloj()
    this.recorder?.stop()
  }

  // Suelta todo. Si todavía estaba grabando, el video se descarta.
  cerrar(): void {
    if (this.cerrada) return
    this.cerrada = true
    if (this.recorder) {
      this.recorder.ondataavailable = null
      this.recorder.onerror = null
      this.recorder.onstop = null
      if (this.grabando) this.recorder.stop()
    }
    detenerStream(this.microfono)
    detenerStream(this.imagen)
    this.salidaIOS?.cerrar()
    void this.ctx.close().catch(() => {})
    anotarDiagnostico({ recorder: 'inactive', avisoPausa: null })
  }
}
