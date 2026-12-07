'use client'

import dynamic from 'next/dynamic'

// Solo en el cliente: usa el canvas, WebSocket y la dirección de la página.
const PantallaTV = dynamic(() => import('./PantallaTV'), { ssr: false })

export default function Cargador() {
  return <PantallaTV />
}
