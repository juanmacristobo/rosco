'use client'

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'

import type { DatosDibujo } from '@/app/lib/dibujo/datos'
import {
  CanalTV,
  LATIDO_COMPU_MS,
  type AvisoTV,
  type EstadoCompu,
  type EstadoConexion,
} from '@/app/lib/nube/canalTV'

export type SalaTV = {
  // Lo último que mandó el iPhone. Es un ref porque se lee en cada cuadro.
  datosRef: RefObject<DatosDibujo | null>
  transmision: 'esperando' | 'enVivo' | 'terminada'
  estado: EstadoConexion
  // Motivo del último rechazo del servidor.
  detalle?: string
}

// `seguir` recibe cada cambio de la partida. `compu` es cómo está la grabación en
// esta computadora (null: no graba) y se le va contando al teléfono.
export function useSalaTV(
  sala: string,
  seguir: (aviso: AvisoTV) => void,
  compu: EstadoCompu | null
): SalaTV {
  const canalRef = useRef<CanalTV | null>(null)
  const datosRef = useRef<DatosDibujo | null>(null)
  const [transmision, setTransmision] = useState<SalaTV['transmision']>('esperando')
  const [conexion, setConexion] = useState<Pick<SalaTV, 'estado' | 'detalle'>>({
    estado: 'conectando',
  })

  const alSeguir = useEffectEvent(seguir)
  const contarCompu = useEffectEvent(() => {
    if (compu) canalRef.current?.enviar('compu', compu)
  })

  useEffect(() => {
    const canal = new CanalTV(
      sala,
      (evento, datos) => {
        if (evento === 'fin') {
          setTransmision('terminada')
          alSeguir({ fase: 'listo', sonidos: [], momento: null })
        }
        if (evento === 'aviso' && datos) alSeguir(datos as AvisoTV)
        if (evento !== 'estado' || !datos) return
        datosRef.current = datos as DatosDibujo
        setTransmision('enVivo')
        // Por si se perdió un aviso, o si se entró con la partida empezada.
        alSeguir({ fase: datosRef.current.fase, sonidos: [], momento: null })
      },
      (estado, detalle) => {
        setConexion({ estado, detalle })
        // Al conectarse se pide el estado para no esperar al próximo cambio.
        if (estado === 'conectado') {
          canal.enviar('pedir', null)
          contarCompu()
        }
      }
    )
    canalRef.current = canal
    return () => canal.cerrar()
  }, [sala])

  useEffect(() => {
    contarCompu()
    const id = window.setInterval(() => contarCompu(), LATIDO_COMPU_MS)
    return () => window.clearInterval(id)
  }, [compu])

  return { datosRef, transmision, ...conexion }
}
