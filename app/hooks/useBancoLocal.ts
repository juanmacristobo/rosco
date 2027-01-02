'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { cargarBanco } from '@/app/lib/banco/almacen'
import { listarCategorias } from '@/app/lib/banco/categorias'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { cargarBancosIncluidos } from '@/app/lib/banco/incluidos'
import { sincronizar } from '@/app/lib/nube/sincronizacion'

// El banco cargado de antemano, para sortear una partida rápida sin esperar.
// `editando`: hay una pantalla abierta que lo puede cambiar; se relee al cerrarla.
export function useBancoLocal(editando: boolean) {
  const bancoRef = useRef<EntradaBanco[]>([])
  const [categorias, setCategorias] = useState<string[]>([])

  const releer = useCallback(async () => {
    bancoRef.current = await cargarBanco()
    setCategorias(listarCategorias(bancoRef.current))
  }, [])

  useEffect(() => {
    if (!editando) void releer()
  }, [editando, releer])

  // Al abrir la app se suman las palabras de Familia (solo la primera vez) y se
  // trae el banco de la nube. Durante la partida no se usa la red.
  useEffect(() => {
    void cargarBancosIncluidos().then(sincronizar).then(releer)
  }, [releer])

  return { bancoRef, categorias }
}
