'use client'

import type { ModoEfectos } from '../lib/preferencias'
import { BotonFlotante } from './BotonFlotante'

const TEXTO_EFECTOS: Record<ModoEfectos, string> = {
  parlanteYVideo: 'Efectos: 🔊 + video',
  soloVideo: 'Efectos: solo video',
  apagados: 'Efectos: 🔇',
}
import { ESTILO_CONTROLES_GRABACION } from './estilos'

export function ControlesGrabacion({
  cambiando,
  iniciando,
  grabando,
  onCambiarCamara,
  onDetener,
  modoEfectos,
  voz,
  onCambiarEfectos,
  onCambiarVoz,
}: {
  cambiando: boolean
  iniciando: boolean
  grabando: boolean
  onCambiarCamara: () => void
  onDetener: () => void
  modoEfectos: ModoEfectos
  voz: boolean
  onCambiarEfectos: () => void
  onCambiarVoz: () => void
}) {
  return (
    <div style={ESTILO_CONTROLES_GRABACION}>
      <BotonFlotante
        variante="chicoClaro"
        onClick={onCambiarEfectos}
        estilo={{ marginRight: 'auto' }}
      >
        {TEXTO_EFECTOS[modoEfectos]}
      </BotonFlotante>

      <BotonFlotante variante="chicoClaro" onClick={onCambiarVoz}>
        {voz ? 'Voz: sí' : 'Voz: no'}
      </BotonFlotante>

      <BotonFlotante
        variante="chicoClaro"
        onClick={onCambiarCamara}
        disabled={cambiando || iniciando}
        ariaBusy={cambiando}
        estilo={{ opacity: cambiando || iniciando ? 0.6 : 1 }}
      >
        {cambiando ? 'Cambiando…' : 'Cambiar cámara'}
      </BotonFlotante>

      {grabando && (
        <BotonFlotante variante="chicoDetener" onClick={onDetener}>
          Detener
        </BotonFlotante>
      )}
    </div>
  )
}
