'use client'

import { useEffect } from 'react'

// Para que ya hayan cargado también los trozos que se piden con dynamic.
const ESPERA_MS = 4000

function archivosCargados(): string[] {
  return performance
    .getEntriesByType('resource')
    .map((entrada) => entrada.name)
    .filter((url) => url.includes('/_next/static/'))
}

// Registra el service worker (solo en producción) y le pasa los archivos de la
// app que ya se cargaron, para que queden guardados y abra sin conexión.
export function RegistroServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return

    // Si falla, la app funciona igual, solo que necesita red.
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .catch(() => {})

    const id = window.setTimeout(async () => {
      const registro = await navigator.serviceWorker.ready
      registro.active?.postMessage({ tipo: 'guardar', urls: archivosCargados() })
    }, ESPERA_MS)
    return () => window.clearTimeout(id)
  }, [])

  return null
}
