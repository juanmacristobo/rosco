import { FPS_GRABACION } from '@/app/lib/config'

export type FacingMode = 'environment' | 'user'

export function detenerStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

// Explica por qué no se pudo usar la cámara o el micrófono.
export function mensajeError(error: unknown, dispositivo: 'cámara' | 'micrófono'): string {
  const { name: nombre, message: detalle } = (error ?? {}) as Partial<Error>
  const [el, un] = dispositivo === 'cámara' ? ['la', 'una'] : ['el', 'un']

  switch (nombre) {
    case 'NotAllowedError':
    case 'SecurityError':
      return `Permiso de ${dispositivo} denegado. Revisa los permisos del navegador.`
    case 'NotFoundError':
      return `No se encontró ${un} ${dispositivo} en este dispositivo.`
    case 'NotReadableError':
      return `No se pudo iniciar ${el} ${dispositivo}. Puede estar en uso por otra aplicación.`
    case 'OverconstrainedError':
      return `La configuración solicitada no es compatible con ${el} ${dispositivo}.`
    case 'AbortError':
      return `Se interrumpió el acceso a ${el} ${dispositivo}. Inténtalo de nuevo.`
    default:
      return `No se pudo acceder a ${el} ${dispositivo}${detalle ? `: ${detalle}` : '.'}`
  }
}

export function pedirVideo(facingMode: FacingMode): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: facingMode },
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      // Más cuadros de cámara que los que se graban no sirven y gastan batería.
      frameRate: { ideal: FPS_GRABACION },
    },
    audio: false,
  })
}
