import type { ButtonHTMLAttributes, CSSProperties } from 'react'

import { TOQUE } from './estilos'

const JUGADA: CSSProperties = {
  ...TOQUE,
  border: 'none',
  borderRadius: 24,
  fontWeight: 800,
  boxShadow: '0 4px 18px rgba(0, 0, 0, 0.4)',
}

const CHICO: CSSProperties = {
  ...TOQUE,
  height: 32,
  padding: '0 10px',
  border: 'none',
  borderRadius: 999,
  background: 'rgba(255, 255, 255, 0.92)',
  color: '#000',
  fontSize: 12,
  fontWeight: 700,
  whiteSpace: 'nowrap',
  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.35)',
  pointerEvents: 'auto',
}

const VARIANTES = {
  // El botón común del navegador.
  nativo: { touchAction: 'manipulation' },
  opcion: {
    ...TOQUE,
    width: 200,
    height: 48,
    border: '1px solid rgba(255, 255, 255, 0.8)',
    borderRadius: 10,
    background: 'rgba(0, 0, 0, 0.55)',
    color: '#fff',
    fontSize: 17,
    fontWeight: 700,
  },
  // La acción que hace avanzar la partida.
  principal: {
    ...TOQUE,
    border: 'none',
    borderRadius: 24,
    background: '#ffffff',
    color: '#000',
    fontWeight: 800,
    boxShadow: '0 6px 24px rgba(0, 0, 0, 0.45)',
  },
  error: { ...JUGADA, background: 'rgba(214, 40, 57, 0.82)', color: '#ffffff' },
  pasapalabra: { ...JUGADA, background: 'rgba(244, 180, 0, 0.85)', color: '#1a1a1a' },
  correcta: {
    ...JUGADA,
    borderRadius: 28,
    background: 'rgba(34, 168, 69, 0.82)',
    color: '#ffffff',
    boxShadow: '0 6px 24px rgba(0, 0, 0, 0.4)',
  },
  chico: CHICO,
  detener: { ...CHICO, background: '#ffffff', color: '#d62839' },
} satisfies Record<string, CSSProperties>

// Botón que va sobre el juego. Los de los paneles y diálogos son Boton.
export function BotonFlotante({
  variante,
  style,
  ...resto
}: { variante: keyof typeof VARIANTES } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      title={resto['aria-label']}
      {...resto}
      style={{ ...VARIANTES[variante], ...style }}
    />
  )
}
