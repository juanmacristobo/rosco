'use client'

import dynamic from 'next/dynamic'

// Solo en el cliente: lee la sesión y el banco guardados en el dispositivo.
const Elegir = dynamic(() => import('./Elegir'), { ssr: false })

export default function Cargador() {
  return <Elegir />
}
