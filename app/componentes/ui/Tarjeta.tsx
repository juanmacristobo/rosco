import type { ReactNode } from 'react'

import { ESTILO_TARJETA } from './estilos'

// Sección de un panel, con título.
export function Tarjeta({ titulo, children }: { titulo?: ReactNode; children: ReactNode }) {
  return (
    <section style={{ ...ESTILO_TARJETA, display: 'grid', gap: 10 }}>
      {titulo && <h2 style={{ margin: 0, fontSize: 17 }}>{titulo}</h2>}
      {children}
    </section>
  )
}
