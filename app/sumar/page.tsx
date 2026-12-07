import type { Metadata } from 'next'

import Cargador from './Cargador'

export const metadata: Metadata = {
  title: 'Sumá una pregunta al Rosco',
  description: 'Proponé una pregunta para el rosco. El dueño la revisa antes de sumarla.',
}

export default function PaginaSumar() {
  return (
    <div style={{ minHeight: '100dvh', background: '#0d0d0f' }}>
      <Cargador />
    </div>
  )
}
