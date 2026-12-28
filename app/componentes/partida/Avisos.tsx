import type { CSSProperties } from 'react'

import { consignaActual, type Juego } from '@/app/lib/juego/juego'
import { desdeBorde } from './posiciones'

const ESTILO_RESPUESTA: CSSProperties = {
  position: 'absolute',
  top: desdeBorde('top', 56),
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 5,
  padding: '6px 12px',
  borderRadius: 8,
  background: 'rgba(0, 0, 0, 0.68)',
  color: '#fff',
  fontSize: 16,
  fontWeight: 700,
  letterSpacing: 0.5,
  whiteSpace: 'nowrap',
  pointerEvents: 'none',
}

// Sin cámara: adentro del rosco, debajo de la pista.
const ESTILO_RESPUESTA_SIN_CAMARA: CSSProperties = {
  ...ESTILO_RESPUESTA,
  top: 'calc(50% + min(13dvh, 7.3vw))',
  maxWidth: 'min(58dvh, 32vw)',
  boxSizing: 'border-box',
  background: 'rgba(255, 255, 255, 0.14)',
  fontSize: 18,
  lineHeight: 1.15,
  textAlign: 'center',
  whiteSpace: 'normal',
}

// La respuesta, para quien maneja el juego. No sale en el video ni en la tele.
export function RespuestaOperador({ juego, sinCamara }: { juego: Juego; sinCamara: boolean }) {
  const consigna = consignaActual(juego)
  if (!consigna || (juego.fase !== 'cuentaRegresiva' && juego.fase !== 'jugando')) return null
  return (
    <div style={sinCamara ? ESTILO_RESPUESTA_SIN_CAMARA : ESTILO_RESPUESTA}>
      {`${consigna.letra} · ${consigna.respuesta}`.toUpperCase()}
    </div>
  )
}

export function AvisoSinMicrofono() {
  return (
    <div
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: desdeBorde('bottom', 100),
        zIndex: 2,
        padding: '8px 12px',
        borderRadius: 10,
        background: 'rgba(0, 0, 0, 0.7)',
        color: '#fff',
        fontSize: 14,
        textAlign: 'center',
        pointerEvents: 'none',
      }}
    >
      Grabando sin micrófono: el video no tendrá audio.
    </div>
  )
}

export function MensajesError({ errores }: { errores: (string | null)[] }) {
  const mensajes = errores.filter(Boolean)
  if (mensajes.length === 0) return null
  return (
    <div
      role="alert"
      style={{
        position: 'absolute',
        top: desdeBorde('top', 16),
        left: 16,
        right: 16,
        zIndex: 1,
        display: 'grid',
        gap: 8,
        padding: '12px 16px',
        borderRadius: 12,
        background: 'rgba(0, 0, 0, 0.8)',
        color: '#fff',
        fontSize: 16,
        lineHeight: 1.4,
      }}
    >
      {mensajes.map((mensaje) => (
        <p key={mensaje} style={{ margin: 0 }}>
          {mensaje}
        </p>
      ))}
    </div>
  )
}
