'use client'
import dynamic from 'next/dynamic'

import { RegistroServiceWorker } from './componentes/RegistroServiceWorker'

const Camara = dynamic(() => import('./Camara'), { ssr: false })

export default function Home() {
  return (
    <>
      <RegistroServiceWorker />
      <Camara />
    </>
  )
}