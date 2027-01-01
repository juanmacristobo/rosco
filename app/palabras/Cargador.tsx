'use client'

import dynamic from 'next/dynamic'

// Solo en el cliente: lee el banco guardado en el dispositivo.
const Tablero = dynamic(() => import('./Tablero'), { ssr: false })

export default function Cargador() {
  return <Tablero />
}
