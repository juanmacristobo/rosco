import { guardarLocal, leerLocal } from './almacenLocal'

export type ModoEfectos = 'parlanteYVideo' | 'soloVideo' | 'apagados'

export type Preferencias = {
  // Dónde suenan los efectos.
  efectos: ModoEfectos
  // Jugar sin cámara ni grabación.
  sinCamara: boolean
}

const CLAVE = 'rosco-preferencias'
const MODOS: ModoEfectos[] = ['parlanteYVideo', 'soloVideo', 'apagados']

// Sin video, los efectos solo pueden sonar en el parlante o estar apagados.
export function siguienteModoEfectos(modo: ModoEfectos, sinCamara: boolean): ModoEfectos {
  if (sinCamara) return modo === 'parlanteYVideo' ? 'apagados' : 'parlanteYVideo'
  return MODOS[(MODOS.indexOf(modo) + 1) % MODOS.length]
}

export function cargarPreferencias(): Preferencias {
  const datos = leerLocal(CLAVE) as Partial<Preferencias> | null
  return {
    efectos: MODOS.find((modo) => modo === datos?.efectos) ?? 'parlanteYVideo',
    sinCamara: datos?.sinCamara === true,
  }
}

export function guardarPreferencias(preferencias: Preferencias): void {
  guardarLocal(CLAVE, preferencias)
}
