'use client'

import { useSyncExternalStore } from 'react'

import { anotarDiagnostico } from '@/app/lib/diagnostico'

const CONSULTA = '(orientation: portrait)'

function suscribir(alCambiar: () => void) {
  const consulta = window.matchMedia(CONSULTA)
  const alGirar = () => {
    anotarDiagnostico({ ultimoGiro: performance.now() })
    alCambiar()
  }
  consulta.addEventListener('change', alGirar)
  return () => consulta.removeEventListener('change', alGirar)
}

// true si el teléfono está en vertical.
export function useVertical(): boolean {
  return useSyncExternalStore(
    suscribir,
    () => window.matchMedia(CONSULTA).matches,
    () => false
  )
}
