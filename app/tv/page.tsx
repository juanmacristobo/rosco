import type { Metadata } from 'next'

import Cargador from './Cargador'

export const metadata: Metadata = {
  title: 'Rosco en la tele',
  description: 'Mirá el rosco en vivo en otra pantalla.',
}

export default function PaginaTV() {
  return (
    <div style={{ minHeight: '100dvh', background: '#000' }}>
      <Cargador />
    </div>
  )
}
