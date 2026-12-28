'use client'

import { ESTILO_RESPUESTA_OPERADOR, ESTILO_RESPUESTA_SIN_CAMARA } from './estilos'

export function CartelRespuestaOperador({
  respuesta,
  sinCamara,
}: {
  respuesta: string
  sinCamara: boolean
}) {
  return (
    <div style={sinCamara ? ESTILO_RESPUESTA_SIN_CAMARA : ESTILO_RESPUESTA_OPERADOR}>{respuesta}</div>
  )
}
