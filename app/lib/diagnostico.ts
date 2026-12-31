// Datos internos que muestra la etiqueta de ?debug=1. Cada parte anota lo suyo y
// la etiqueta los lee una vez por segundo, así que anotar no redibuja nada.

export type Diagnostico = {
  fps: number
  // performance.now() del último giro del teléfono; 0 si no giró.
  ultimoGiro: number
  pantallaEncendida: boolean
  recorder: RecordingState
  avisoPausa: string | null
  microfono: MediaTrackSettings
  frecuenciaAudio: number | null
  // Por qué parlante suena (solo se elige en iOS, con el micrófono abierto).
  salida: string
  // De dónde sale cada efecto: archivo o sintético.
  sonidos: Record<string, string>
  almacenamiento: { persistido: string; usoMB: string; cuotaMB: string }
}

const datos: Diagnostico = {
  fps: 0,
  ultimoGiro: 0,
  pantallaEncendida: false,
  recorder: 'inactive',
  avisoPausa: null,
  microfono: {},
  frecuenciaAudio: null,
  salida: '—',
  sonidos: {},
  almacenamiento: { persistido: '—', usoMB: '—', cuotaMB: '—' },
}

export function anotarDiagnostico(cambios: Partial<Diagnostico>): void {
  Object.assign(datos, cambios)
}

export function leerDiagnostico(): Diagnostico {
  return { ...datos }
}
