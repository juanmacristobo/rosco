import type { EstadoCompu } from '@/app/lib/nube/canalTV'

export const TEXTO_COMPU: Record<EstadoCompu, string> = {
  preparando: 'La compu se está preparando',
  lista: 'La compu está lista para grabar',
  grabando: 'La compu está grabando',
  revisando: 'La compu no graba: tiene un video abierto',
  error: 'La compu no está grabando',
}
