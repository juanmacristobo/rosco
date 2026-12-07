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

let pendiente: number | null = null

// demoraMs: para no pisarse con un efecto de sonido que suena en el mismo toque
// (en iOS el efecto puede cortar la voz).
export function anunciar(texto: string, demoraMs = 0): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return

  if (pendiente !== null) {
    window.clearTimeout(pendiente)
    pendiente = null
  }

  if (demoraMs > 0) {
    pendiente = window.setTimeout(() => {
      pendiente = null
      decir(texto)
    }, demoraMs)
    return
  }

  decir(texto)
}

function decir(texto: string) {
  try {
    const sintesis = window.speechSynthesis
    // En iOS, cancel() seguido de speak() a veces descarta la frase nueva:
    // se cancela solo si hay algo sonando.
    if (sintesis.speaking || sintesis.pending) sintesis.cancel()
    // Safari puede dejar la síntesis en pausa después de una interrupción.
    sintesis.resume()
    const frase = new SpeechSynthesisUtterance(texto)
    const voz = elegirVoz()
    if (voz) frase.voice = voz
    frase.lang = voz?.lang ?? 'es-AR'
    frase.rate = 1
    frase.volume = 1
    sintesis.speak(frase)
  } catch {
    // Sin voz el juego sigue igual.
  }
}
