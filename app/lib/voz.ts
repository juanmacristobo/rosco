// Anuncios en voz alta con speechSynthesis. Suenan solo por el parlante:
// esa voz no se puede mezclar en la grabación.

let vozElegida: SpeechSynthesisVoice | null | undefined

function elegirVoz(): SpeechSynthesisVoice | null {
  if (vozElegida !== undefined && vozElegida !== null) return vozElegida
  const voces = window.speechSynthesis.getVoices()
  vozElegida =
    voces.find((voz) => voz.lang === 'es-AR') ??
    voces.find((voz) => voz.lang.startsWith('es-')) ??
    voces.find((voz) => voz.lang.startsWith('es')) ??
    null
  return vozElegida
}

export function anunciar(texto: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return

  try {
    const sintesis = window.speechSynthesis
    sintesis.cancel()
    const frase = new SpeechSynthesisUtterance(texto)
    const voz = elegirVoz()
    if (voz) frase.voice = voz
    frase.lang = voz?.lang ?? 'es-AR'
    frase.rate = 1
    sintesis.speak(frase)
  } catch {
    // Sin voz el juego sigue igual.
  }
}
