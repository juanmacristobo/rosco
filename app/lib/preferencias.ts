// Preferencias de sonido y de cámara, guardadas en localStorage (rosco-preferencias).

export type ModoEfectos = 'parlanteYVideo' | 'soloVideo' | 'apagados'

export type Preferencias = {
  efectos: ModoEfectos
  // Jugar sin cámara ni grabación.
  sinCamara: boolean
}

export const CLAVE_PREFERENCIAS = 'rosco-preferencias'

const MODOS: ModoEfectos[] = ['parlanteYVideo', 'soloVideo', 'apagados']

export const PREFERENCIAS_POR_DEFECTO: Preferencias = {
  efectos: 'parlanteYVideo',
  sinCamara: false,
}

export function siguienteModoEfectos(modo: ModoEfectos, sinCamara = false): ModoEfectos {
  // Sin video, los efectos solo pueden sonar en el parlante o estar apagados.
  if (sinCamara) return modo === 'parlanteYVideo' ? 'apagados' : 'parlanteYVideo'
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
      sinCamara: datos?.sinCamara === true,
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
