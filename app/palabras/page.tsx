import type { Metadata } from 'next'

import Cargador from './Cargador'

export const metadata: Metadata = {
  title: 'Palabras del Rosco',
  description: 'Creá palabras para cada letra y acomodalas en tus categorías.',
}

export default function PaginaPalabras() {
  return (
    <div style={{ minHeight: '100dvh', background: '#0d0d0f' }}>
      <Cargador />
    </div>
  )
}
