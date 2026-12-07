'use client'

import dynamic from 'next/dynamic'

// Solo en el cliente: lee el nombre guardado en localStorage al abrir.
const FormularioSumar = dynamic(() => import('./FormularioSumar'), { ssr: false })

export default function Cargador() {
  return <FormularioSumar />
}
