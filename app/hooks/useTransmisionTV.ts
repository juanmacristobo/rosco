'use client'

import { useEffect, useRef, useState } from 'react'

import type { DatosDibujo } from '@/app/lib/dibujo/datos'
import {
  CanalTV,
  crearCodigoSala,
  LATIDO_COMPU_MS,
  type AvisoTV,
  type EstadoCompu,
  type EstadoConexion,
} from '@/app/lib/nube/canalTV'

// Aunque nada cambie se reenvía cada tanto, para la tele que se une tarde o se
// reconecta.
const REENVIO_MS = 3_000
// No más de unos 6 mensajes por segundo.
const MINIMO_ENTRE_ENVIOS_MS = 150

// Aguanta que se pierdan dos latidos.
const COMPU_VENCE_MS = LATIDO_COMPU_MS * 3

const SIN_ENVIOS = { texto: '', en: -Infinity }

export function useTransmisionTV() {
  const [sala, setSala] = useState<string | null>(null)
  const [estado, setEstado] = useState<EstadoConexion>('desconectado')
  const [detalle, setDetalle] = useState<string | null>(null)
  // La computadora que graba en esta sala. null si no hay ninguna.
  const [compu, setCompu] = useState<EstadoCompu | null>(null)
  const vencimientoRef = useRef<number | undefined>(undefined)
  const canalRef = useRef<CanalTV | null>(null)
  const datosRef = useRef<DatosDibujo | null>(null)
  const ultimoEnvioRef = useRef(SIN_ENVIOS)

  function enviar(texto = JSON.stringify(datosRef.current)) {
    if (canalRef.current?.enviar('estado', datosRef.current)) {
      ultimoEnvioRef.current = { texto, en: performance.now() }
    }
  }

  function anotarCompu(nuevo: EstadoCompu | null) {
    window.clearTimeout(vencimientoRef.current)
    setCompu(nuevo)
    if (nuevo) vencimientoRef.current = window.setTimeout(() => setCompu(null), COMPU_VENCE_MS)
  }

  function avisar(aviso: AvisoTV) {
    canalRef.current?.enviar('aviso', aviso)
  }

  // Se llama en cada cuadro dibujado. La pista se ve solo en el teléfono.
  function publicar(completos: DatosDibujo) {
    const datos = { ...completos, pista: '' }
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
    anotarCompu(null)
    ultimoEnvioRef.current = SIN_ENVIOS
    canalRef.current = new CanalTV(
      nueva,
      // Una tele que recién entra pide el estado actual.
      (evento, datos) => {
        if (evento === 'pedir' && datosRef.current) enviar()
        if (evento === 'compu') anotarCompu(datos as EstadoCompu | null)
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
    anotarCompu(null)
    setSala(null)
    setEstado('desconectado')
  }

  useEffect(
    () => () => {
      window.clearTimeout(vencimientoRef.current)
      canalRef.current?.cerrar()
    },
    []
  )

  return { sala, estado, detalle, compu, empezar, detener, publicar, avisar }
}
