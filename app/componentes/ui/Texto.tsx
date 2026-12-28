import type { CSSProperties, HTMLAttributes } from 'react'

import { COLOR } from './estilos'

type Tono = 'normal' | 'suave' | 'tenue' | 'error' | 'exito'

const COLORES: Record<Tono, string | undefined> = {
  normal: undefined,
  suave: COLOR.textoSuave,
  tenue: COLOR.textoTenue,
  error: COLOR.peligro,
  exito: COLOR.exito,
}

// Párrafo sin márgenes: el espacio lo pone el contenedor.
export function Texto({
  tono = 'suave',
  tamano = 14,
  style,
  ...resto
}: { tono?: Tono; tamano?: number; style?: CSSProperties } & HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      {...resto}
      style={{ margin: 0, color: COLORES[tono], fontSize: tamano, lineHeight: 1.4, ...style }}
    />
  )
}
