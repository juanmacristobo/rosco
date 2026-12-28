import type { ReactNode } from 'react'

import { Boton } from './Boton'
import { COLOR } from './estilos'

// Pantalla completa sobre el juego, con encabezado fijo y contenido que se desplaza.
export function Panel({
  titulo,
  capa,
  izquierda,
  pie,
  onVolver,
  children,
}: {
  titulo: string
  // zIndex: el Banco se puede abrir encima de Preparar partida.
  capa: number
  izquierda?: ReactNode
  pie?: ReactNode
  onVolver: () => void
  children: ReactNode
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: capa,
        display: 'flex',
        flexDirection: 'column',
        background: COLOR.fondo,
        color: COLOR.texto,
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        overscrollBehavior: 'contain',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '10px 14px',
          borderBottom: `1px solid ${COLOR.linea}`,
          flexShrink: 0,
        }}
      >
        {izquierda ?? <span style={{ width: 72 }} />}
        <h1
          style={{
            flex: 1,
            margin: 0,
            fontSize: 20,
            textAlign: 'center',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {titulo}
        </h1>
        <Boton onClick={onVolver} style={{ minHeight: 40, fontSize: 15 }}>
          Volver
        </Boton>
      </header>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          padding: 14,
          display: 'grid',
          gap: 14,
          alignContent: 'start',
        }}
      >
        {children}
      </div>

      {pie && (
        <footer
          style={{
            display: 'flex',
            gap: 10,
            padding: 14,
            borderTop: `1px solid ${COLOR.linea}`,
            flexShrink: 0,
          }}
        >
          {pie}
        </footer>
      )}
    </div>
  )
}
