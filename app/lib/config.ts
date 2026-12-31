export const ALFABETO: string[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

export const CANVAS_ANCHO = 1920
export const CANVAS_ALTO = 1080

// Juego
export const MAX_JUGADORES = 4
export const TIEMPO_POR_JUGADOR_MS = 150_000
export const TIEMPO_MIN_SEGUNDOS = 30
export const TIEMPO_MAX_SEGUNDOS = 600
export const DELTA_MAX_TICK_MS = 1_000
export const CUENTA_REGRESIVA_MS = 3_000
export const COLA_TURNO_MS = 3_000
export const RESULTADOS_GRABADOS_MS = 3_000

// Sonidos
// En el video las voces llegan por el micrófono, bastante bajas: con más ganancia
// los efectos las tapan. El resumen copia el sonido del video tal cual.
export const GANANCIA_SONIDOS_GRABACION = 0.06
export const GANANCIA_SONIDOS_PARLANTE = 0.35
// Cuando el micrófono cancela el eco, el parlante no se cuela en el video y puede
// sonar fuerte: el volumen lo regula cada uno con los botones del teléfono.
export const GANANCIA_SONIDOS_PARLANTE_SIN_ECO = 0.9
export const SEGUNDOS_ALERTA_FINAL = 10

// Grabación
export const FPS_GRABACION = 30
// El canvas se dibuja a lo sumo a este ritmo. requestAnimationFrame va a 60 Hz
// (120 Hz en iPhones con ProMotion): dibujar más seguido que lo que se graba
// solo calienta el teléfono.
export const FPS_DIBUJO = FPS_GRABACION
export const BITRATE_VIDEO = 5_000_000
export const BITRATE_AUDIO = 128_000
export const AUDIO_CONSTRAINTS = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
  sampleRate: { ideal: 48000 },
}
