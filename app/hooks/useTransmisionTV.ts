'use client'

import { useEffect, useRef, useState } from 'react'

import type { DatosDibujo } from '../lib/dibujo'
import { CanalTV, crearCodigoSala, type EstadoConexion } from '../lib/tv'

// Con el estado igual, igual se reenvía cada tanto para la tele que se une tarde
// o se reconecta.
const REENVIO_MS = 3_000
// No más de unos 6 mensajes por segundo.
const MINIMO_ENTRE_ENVIOS_MS = 150

export function useTransmisionTV() {
  const [sala, setSala] = useState<string | null>(null)
  const [estado, setEstado] = useState<EstadoConexion>('desconectado')
  const [detalle, setDetalle] = useState<string | null>(null)
  const canalRef = useRef<CanalTV | null>(null)
  const ultimoTextoRef = useRef('')
  const ultimoEnvioRef = useRef(0)
  const ultimosDatosRef = useRef<DatosDibujo | null>(null)

  function enviarAhora(datos: DatosDibujo, texto: string) {
    if (canalRef.current?.enviar('estado', datos)) {
      ultimoTextoRef.current = texto
      ultimoEnvioRef.current = performance.now()
    }
  }

  // Se llama en cada frame dibujado.
  const publicarRef = useRef<(datos: DatosDibujo) => void>(() => {})
  useEffect(() => {
    publicarRef.current = (datos) => {
      ultimosDatosRef.current = datos
      if (!canalRef.current) return
      const ahora = performance.now()
      const desdeUltimo = ahora - ultimoEnvioRef.current
      if (desdeUltimo < MINIMO_ENTRE_ENVIOS_MS) return
      const texto = JSON.stringify(datos)
      if (texto === ultimoTextoRef.current && desdeUltimo < REENVIO_MS) return
      enviarAhora(datos, texto)
    }
  })

  function empezar() {
    canalRef.current?.cerrar()
    const nueva = crearCodigoSala()
    ultimoTextoRef.current = ''
    canalRef.current = new CanalTV(
      nueva,
      (evento) => {
        // Una tele que recién entra pide el estado actual.
        const datos = ultimosDatosRef.current
        if (evento === 'pedir' && datos) enviarAhora(datos, JSON.stringify(datos))
      },
      (nuevo, motivo) => {
        setEstado(nuevo)
        setDetalle(motivo ?? null)
      }
    )
    setSala(nueva)
  }

  function detener() {
    canalRef.current?.enviar('fin', null)
    canalRef.current?.cerrar()
    canalRef.current = null
    setSala(null)
    setEstado('desconectado')
  }

  useEffect(() => () => canalRef.current?.cerrar(), [])

  return { sala, estado, detalle, empezar, detener, publicarRef }
}
