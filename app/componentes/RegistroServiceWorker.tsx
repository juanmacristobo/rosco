'use client'

import { useEffect } from 'react'

// Registra el service worker (solo en producción) y le pasa los archivos de la
// app que ya se cargaron, para que queden guardados y abra sin conexión.
export function RegistroServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return
    if (!('serviceWorker' in navigator)) return

    let cancelado = false

    const enviarArchivos = async () => {
      try {
        const registro = await navigator.serviceWorker.ready
        if (cancelado) return
        const urls = performance
          .getEntriesByType('resource')
          .map((entrada) => entrada.name)
          .filter((url) => url.includes('/_next/static/'))
        registro.active?.postMessage({ tipo: 'guardar', urls })
      } catch {
        // Sin service worker la app funciona igual, solo que necesita red.
      }
    }

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .catch(() => undefined)

    // Se espera a que carguen también los trozos que se piden después
    // (por ejemplo, el de la cámara, que se importa con dynamic).
    const temporizador = window.setTimeout(() => {
      void enviarArchivos()
    }, 4000)

    return () => {
      cancelado = true
      window.clearTimeout(temporizador)
    }
  }, [])

  return null
}
