'use client'

import { useState } from 'react'

import { categoriasVigentes } from '@/app/lib/banco/categorias'
import {
  cargarConfiguracion,
  hayConfiguracionGuardada,
  type Configuracion,
} from '@/app/lib/configuracion'
import { armarPartidaRapida, armarRevancha } from '@/app/lib/juego/armarJugadores'
import type { JugadorInicial } from '@/app/lib/juego/juego'
import { useBancoLocal } from './useBancoLocal'

function leerConfiguracion(): Configuracion | null {
  return hayConfiguracionGuardada() ? cargarConfiguracion() : null
}

function describir({ nombres, categorias }: Configuracion, disponibles: string[]): string {
  const vigentes = categoriasVigentes(categorias, disponibles)
  return [nombres.join(', '), vigentes.join(', ')].filter(Boolean).join(' · ')
}

// Repite la última partida preparada, o la que recién terminó, con un sorteo nuevo.
export function usePartidaRapida(editandoBanco: boolean) {
  const { bancoRef, categorias } = useBancoLocal(editandoBanco)
  const [configuracion, setConfiguracion] = useState(leerConfiguracion)
  const [aviso, setAviso] = useState<string | null>(null)

  // Devuelve null (y deja un aviso) si no se pudo armar.
  function armar(): JugadorInicial[] | null {
    const partida = armarPartidaRapida(bancoRef.current)
    setAviso(partida.ok ? null : partida.aviso)
    return partida.ok ? partida.jugadores : null
  }

  const revancha = (iniciales: JugadorInicial[]) => armarRevancha(bancoRef.current, iniciales)

  // Al volver de Preparar partida, que guarda la configuración.
  function releer() {
    setConfiguracion(leerConfiguracion())
    setAviso(null)
  }

  return { detalle: configuracion && describir(configuracion, categorias), aviso, armar, revancha, releer }
}
