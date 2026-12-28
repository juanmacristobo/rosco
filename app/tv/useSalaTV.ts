'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

import type { DatosDibujo } from '@/app/lib/dibujo/datos'
import { CanalTV, type EstadoConexion } from '@/app/lib/nube/canalTV'

export type SalaTV = {
  // Lo último que mandó el iPhone. Es un ref porque se lee en cada cuadro.
  datosRef: RefObject<DatosDibujo | null>
  transmision: 'esperando' | 'enVivo' | 'terminada'
  estado: EstadoConexion
  // Motivo del último rechazo del servidor.
  detalle?: string
}

export function useSalaTV(sala: string): SalaTV {
  const datosRef = useRef<DatosDibujo | null>(null)
  const [transmision, setTransmision] = useState<SalaTV['transmision']>('esperando')
  const [conexion, setConexion] = useState<Pick<SalaTV, 'estado' | 'detalle'>>({
    estado: 'conectando',
  })

  useEffect(() => {
    const canal = new CanalTV(
      sala,
      (evento, datos) => {
        if (evento === 'fin') setTransmision('terminada')
        if (evento !== 'estado' || !datos) return
        const recibidos = datos as DatosDibujo
        // La pista se ve recién cuando el reloj corre, no en la cuenta regresiva.
        datosRef.current = recibidos.fase === 'jugando' ? recibidos : { ...recibidos, pista: '' }
        setTransmision('enVivo')
      },
      (estado, detalle) => {
        setConexion({ estado, detalle })
        // Al conectarse se pide el estado para no esperar al próximo cambio.
        if (estado === 'conectado') canal.enviar('pedir', null)
      }
    )
    return () => canal.cerrar()
  }, [sala])

  return { datosRef, transmision, ...conexion }
}
