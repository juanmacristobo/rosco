import type { Metadata } from 'next'

import Cargador from './Cargador'

export const metadata: Metadata = {
  title: 'Acomodar palabras del Rosco',
  description: 'Mirá las palabras de cada letra y acomodalas en tus categorías.',
}

export default function PaginaPalabras() {
  return (
    <div style={{ minHeight: '100dvh', background: '#0d0d0f' }}>
      <Cargador />
    </div>
  )
}
