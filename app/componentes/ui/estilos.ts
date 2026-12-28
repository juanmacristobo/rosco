import type { CSSProperties } from 'react'

export const COLOR = {
  fondo: '#0d0d0f',
  tarjeta: '#1c1c1e',
  texto: '#f5f5f7',
  textoSobreClaro: '#111',
  textoSuave: '#c7c7cc',
  textoTenue: '#8e8e93',
  linea: 'rgba(255, 255, 255, 0.12)',
  lineaCampo: 'rgba(255, 255, 255, 0.25)',
  relleno: 'rgba(255, 255, 255, 0.12)',
  peligro: '#ff6961',
  exito: '#8fd19e',
  verde: '#30d158',
  naranja: '#ff9f0a',
  azul: '#0a84ff',
  azulSuave: 'rgba(10, 132, 255, 0.25)',
}

// Sin la demora ni el destello gris que agrega el navegador al tocar.
export const TOQUE: CSSProperties = {
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
}

export const ESTILO_CAMPO: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  minHeight: 48,
  padding: '12px 14px',
  border: `1px solid ${COLOR.lineaCampo}`,
  borderRadius: 10,
  background: COLOR.tarjeta,
  color: '#ffffff',
  fontFamily: 'inherit',
  // Con menos de 16 px, iOS hace zoom al tocar el campo.
  fontSize: 16,
  lineHeight: 1.4,
}

// Campo adentro de una tarjeta: más oscuro, para que se distinga.
export const ESTILO_CAMPO_EN_TARJETA: CSSProperties = { ...ESTILO_CAMPO, background: COLOR.fondo }

export const ESTILO_ETIQUETA: CSSProperties = {
  display: 'block',
  marginBottom: 6,
  color: COLOR.textoSuave,
  fontSize: 15,
  fontWeight: 600,
}

export const ESTILO_TARJETA: CSSProperties = {
  padding: 14,
  border: `1px solid ${COLOR.linea}`,
  borderRadius: 12,
  background: COLOR.tarjeta,
}

export const ESTILO_FILA: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 8 }

// Opción que se prende y se apaga (tipo de pista, modo de juego).
export function estiloOpcion(activa: boolean): CSSProperties {
  return {
    ...TOQUE,
    flex: 1,
    minHeight: 44,
    padding: '0 10px',
    border: activa ? `2px solid ${COLOR.azul}` : `1px solid ${COLOR.lineaCampo}`,
    borderRadius: 8,
    background: activa ? COLOR.azulSuave : 'transparent',
    color: '#ffffff',
    fontFamily: 'inherit',
    fontSize: 16,
    fontWeight: activa ? 700 : 500,
    cursor: 'pointer',
  }
}

// La misma opción, con forma de pastilla.
export function estiloPastilla(activa: boolean): CSSProperties {
  return {
    ...estiloOpcion(activa),
    flex: '0 0 auto',
    minHeight: 36,
    padding: '0 12px',
    borderRadius: 999,
    fontSize: 15,
  }
}
