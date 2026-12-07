// Preferencias de sonido, guardadas en localStorage (rosco-preferencias).

export type ModoEfectos = 'parlanteYVideo' | 'soloVideo' | 'apagados'

export type Preferencias = {
  efectos: ModoEfectos
  // Anunciar el turno en voz alta por el parlante (no queda en el video).
  voz: boolean
}

export const CLAVE_PREFERENCIAS = 'rosco-preferencias'

const MODOS: ModoEfectos[] = ['parlanteYVideo', 'soloVideo', 'apagados']

export const PREFERENCIAS_POR_DEFECTO: Preferencias = {
  efectos: 'parlanteYVideo',
  voz: false,
}

export function siguienteModoEfectos(modo: ModoEfectos): ModoEfectos {
  return MODOS[(MODOS.indexOf(modo) + 1) % MODOS.length]
}

export function cargarPreferencias(): Preferencias {
  if (typeof window === 'undefined') return PREFERENCIAS_POR_DEFECTO

  try {
    const crudo = window.localStorage.getItem(CLAVE_PREFERENCIAS)
    if (!crudo) return PREFERENCIAS_POR_DEFECTO
    const datos = JSON.parse(crudo) as Partial<Preferencias> | null

    return {
      efectos: MODOS.includes(datos?.efectos as ModoEfectos)
        ? (datos?.efectos as ModoEfectos)
        : PREFERENCIAS_POR_DEFECTO.efectos,
      voz: typeof datos?.voz === 'boolean' ? datos.voz : PREFERENCIAS_POR_DEFECTO.voz,
    }
  } catch {
    return PREFERENCIAS_POR_DEFECTO
  }
}

export function guardarPreferencias(preferencias: Preferencias): void {
  try {
    window.localStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(preferencias))
  } catch {
    // Sin localStorage la preferencia dura hasta cerrar la app.
  }
}
