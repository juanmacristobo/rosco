'use client'

import type { CSSProperties, ReactNode } from 'react'

import { VARIANTES_BOTON, type VarianteBoton } from './estilos'

export function BotonFlotante({
  variante,
  posicion,
  tamano,
  estilo,
  onClick,
  disabled,
  ariaBusy,
  ariaLabel,
  children,
}: {
  variante: VarianteBoton
  posicion?: CSSProperties
  tamano?: CSSProperties
  estilo?: CSSProperties
  onClick?: () => void
  disabled?: boolean
  ariaBusy?: boolean
  ariaLabel?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={ariaBusy}
      aria-label={ariaLabel}
      title={ariaLabel}
      style={{
        ...VARIANTES_BOTON[variante],
        ...posicion,
        ...tamano,
        ...estilo,
      }}
    >
      {children}
    </button>
  )
}
