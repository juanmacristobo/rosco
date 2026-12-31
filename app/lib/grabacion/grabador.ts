import type { ModoEfectos } from '@/app/lib/preferencias'
import type { NombreSonido } from './sonidos'

// Lo que el juego le pide a quien lo acompaña: la grabación con cámara o, si se
// juega sin cámara, solo los sonidos y la pantalla prendida.
export type Grabador = {
  iniciar: () => void
  // Entre turnos.
  pausar: () => void
  reanudar: () => void
  // Terminó la partida.
  terminar: () => void
  // Se reinició antes de que se cerrara la grabación.
  cancelarFin: () => void
  // Tiempo del video, sin las pausas. null si no hay video.
  tiempoGrabadoMs: () => number | null
  sonar: (sonido: NombreSonido) => void
  // La música de fondo, mientras corre el turno.
  musica: (suena: boolean) => void
  ajustarEfectos: (modo: ModoEfectos, conAuriculares?: boolean) => void
}
