'use client'

import { useEffect, useRef, useState } from 'react'

import type { DatosDibujo } from '@/app/lib/dibujo/datos'
import { CanalTV, crearCodigoSala, type EstadoConexion } from '@/app/lib/nube/canalTV'

// Aunque nada cambie se reenvía cada tanto, para la tele que se une tarde o se
// reconecta.
const REENVIO_MS = 3_000
// No más de unos 6 mensajes por segundo.
const MINIMO_ENTRE_ENVIOS_MS = 150

const SIN_ENVIOS = { texto: '', en: -Infinity }

export function useTransmisionTV() {
  const [sala, setSala] = useState<string | null>(null)
  const [estado, setEstado] = useState<EstadoConexion>('desconectado')
  const [detalle, setDetalle] = useState<string | null>(null)
  const canalRef = useRef<CanalTV | null>(null)
  const datosRef = useRef<DatosDibujo | null>(null)
  const ultimoEnvioRef = useRef(SIN_ENVIOS)

  function enviar(texto = JSON.stringify(datosRef.current)) {
    if (canalRef.current?.enviar('estado', datosRef.current)) {
      ultimoEnvioRef.current = { texto, en: performance.now() }
    }
  }

  // Se llama en cada cuadro dibujado.
  function publicar(datos: DatosDibujo) {
    datosRef.current = datos
    if (!canalRef.current) return
    const { texto: anterior, en } = ultimoEnvioRef.current
    const transcurrido = performance.now() - en
    if (transcurrido < MINIMO_ENTRE_ENVIOS_MS) return
    const texto = JSON.stringify(datos)
    if (texto !== anterior || transcurrido >= REENVIO_MS) enviar(texto)
  }

  function empezar() {
    const nueva = crearCodigoSala()
    canalRef.current?.cerrar()
    ultimoEnvioRef.current = SIN_ENVIOS
    canalRef.current = new CanalTV(
      nueva,
      // Una tele que recién entra pide el estado actual.
      (evento) => {
        if (evento === 'pedir' && datosRef.current) enviar()
      },
      (nuevoEstado, motivo) => {
        setEstado(nuevoEstado)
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

  return { sala, estado, detalle, empezar, detener, publicar }
}
