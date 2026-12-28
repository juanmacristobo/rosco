import type { CSSProperties } from 'react'

import { COLOR } from '@/app/componentes/ui/estilos'

export const ESTILO_BOTON_TV: CSSProperties = {
  minHeight: 52,
  padding: '0 22px',
  border: 'none',
  borderRadius: 12,
  background: COLOR.texto,
  color: COLOR.textoSobreClaro,
  fontFamily: 'inherit',
  fontSize: 18,
  fontWeight: 700,
  cursor: 'pointer',
}
