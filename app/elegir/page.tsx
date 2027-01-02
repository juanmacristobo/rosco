import type { Metadata } from 'next'

import Cargador from './Cargador'

export const metadata: Metadata = {
  title: 'Elegir preguntas del Rosco',
  robots: { index: false },
}

export default function PaginaElegir() {
  return (
    <div style={{ minHeight: '100dvh', background: '#0d0d0f' }}>
      <Cargador />
    </div>
  )
}
