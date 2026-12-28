import type { ButtonHTMLAttributes, CSSProperties } from 'react'

import { COLOR, TOQUE } from './estilos'

type Variante = 'claro' | 'oscuro' | 'peligro' | 'alerta'

const COLORES: Record<Variante, CSSProperties> = {
  claro: { background: COLOR.texto, color: COLOR.textoSobreClaro },
  oscuro: { background: COLOR.relleno, color: COLOR.texto },
  peligro: { background: COLOR.relleno, color: COLOR.peligro },
  // Para confirmar algo que no se puede deshacer.
  alerta: { background: '#d62839', color: '#fff' },
}

export function estiloBoton(variante: Variante): CSSProperties {
  return {
    ...TOQUE,
    ...COLORES[variante],
    minHeight: 48,
    padding: '0 16px',
    border: 'none',
    borderRadius: 10,
    fontFamily: 'inherit',
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
  }
}

// Botón de los paneles y diálogos. Los que van sobre el juego son BotonFlotante.
export function Boton({
  variante = 'oscuro',
  style,
  ...resto
}: { variante?: Variante } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...resto} style={{ ...estiloBoton(variante), ...style }} />
}
