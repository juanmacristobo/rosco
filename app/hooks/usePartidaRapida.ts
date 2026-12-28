'use client'

import { useState } from 'react'

import {
  cargarConfiguracion,
  hayConfiguracionGuardada,
  type Configuracion,
} from '@/app/lib/configuracion'
import { armarPartidaRapida } from '@/app/lib/juego/armarJugadores'
import type { JugadorInicial } from '@/app/lib/juego/juego'
import { useBancoLocal } from './useBancoLocal'

function leerConfiguracion(): Configuracion | null {
  return hayConfiguracionGuardada() ? cargarConfiguracion() : null
}

function describir({ nombres, categorias }: Configuracion): string {
  const deCategorias = categorias.length > 0 ? categorias.join(', ') : 'todas las categorías'
  return `${nombres.join(', ')} · ${deCategorias}`
}

// Repite la última partida preparada, con un sorteo nuevo.
export function usePartidaRapida(editandoBanco: boolean) {
  const bancoRef = useBancoLocal(editandoBanco)
  const [configuracion, setConfiguracion] = useState(leerConfiguracion)
  const [aviso, setAviso] = useState<string | null>(null)

  // Devuelve null (y deja un aviso) si no se pudo armar.
  function armar(): JugadorInicial[] | null {
    const partida = armarPartidaRapida(bancoRef.current)
    setAviso(partida.ok ? null : partida.aviso)
    return partida.ok ? partida.jugadores : null
  }

  // Al volver de Preparar partida, que guarda la configuración.
  function releer() {
    setConfiguracion(leerConfiguracion())
    setAviso(null)
  }

  return { detalle: configuracion && describir(configuracion), aviso, armar, releer }
}
