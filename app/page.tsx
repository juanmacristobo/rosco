'use client'

import dynamic from 'next/dynamic'

import { RegistroServiceWorker } from '@/app/componentes/RegistroServiceWorker'

const Rosco = dynamic(() => import('./Rosco'), { ssr: false })

export default function Home() {
  return (
    <>
      <RegistroServiceWorker />
      <Rosco />
    </>
  )
}
