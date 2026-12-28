// iOS decide por dónde suena la app según el tipo de sesión de audio: hay que
// avisarle cuándo se graba y cuándo solo se reproduce. Otros navegadores no la tienen.

type TipoSesionAudio = 'auto' | 'playback' | 'play-and-record'

type NavigatorConSesionAudio = Navigator & {
  audioSession?: { type: TipoSesionAudio }
}

export function leerTipoSesionAudio(): string {
  const nav = navigator as NavigatorConSesionAudio
  return nav.audioSession?.type ?? 'no soportado'
}

export function establecerTipoSesionAudio(tipo: TipoSesionAudio) {
  const nav = navigator as NavigatorConSesionAudio
  if (!nav.audioSession) return

  try {
    nav.audioSession.type = tipo
  } catch {
    // Algunos navegadores exponen la API pero no permiten cambiarla.
  }
}
