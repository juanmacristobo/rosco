'use client'

import { useState } from 'react'

import { cargarBanco, guardarEntradas } from '@/app/lib/banco/almacen'
import { crearEntrada, fusionarEntradas, validarEntrada } from '@/app/lib/banco/entradas'
import { normalizar } from '@/app/lib/formato'
import type { LetraRosco } from '@/app/lib/juego/juego'
import { sortearRoscos, type LetraFaltante } from '@/app/lib/juego/sorteo'
import { cargarUsos } from '@/app/lib/juego/usos'

type Sorteo = {
  roscos: LetraRosco[][]
  // Como salieron del sorteo, para poder restaurar las consignas reemplazadas.
  originales: LetraRosco[][]
  // Letras que se completaron con otras categorías.
  completadas: string[]
}

export type ErrorSorteo = { tipo: 'vacio' } | { tipo: 'faltantes'; faltantes: LetraFaltante[] }

// Una consigna dentro de los roscos sorteados.
export type Casillero = { jugador: number; letra: string }

function consignaEn(roscos: LetraRosco[][], { jugador, letra }: Casillero) {
  return roscos[jugador]?.find((consigna) => consigna.letra === letra)
}

function conConsigna(roscos: LetraRosco[][], jugador: number, nueva: LetraRosco): LetraRosco[][] {
  return roscos.map((rosco, indice) =>
    indice === jugador
      ? rosco.map((consigna) => (consigna.letra === nueva.letra ? nueva : consigna))
      : rosco
  )
}

// Posición de otro jugador que ya tiene esa respuesta en la misma letra, o -1.
function quienLaTiene(roscos: LetraRosco[][], jugador: number, nueva: LetraRosco): number {
  return roscos.findIndex((rosco, indice) => {
    if (indice === jugador) return false
    const consigna = rosco.find((item) => item.letra === nueva.letra)
    return consigna && normalizar(consigna.respuesta) === normalizar(nueva.respuesta)
  })
}

// Devuelve cómo salió, para contárselo a la persona.
async function agregarAlBanco(consigna: LetraRosco): Promise<string> {
  const { letra, tipo, pista, respuesta } = consigna
  const entrada = crearEntrada({ letra, tipo, pista, respuesta })
  const { duplicadas } = fusionarEntradas(await cargarBanco(), [entrada])

  if (duplicadas > 0) return 'Ya estaba en el banco, no se duplicó.'
  if (await guardarEntradas([entrada])) return 'También se agregó al banco.'
  return 'No se pudo agregar al banco en este dispositivo.'
}

// Los roscos de la partida que se está preparando: el sorteo y las consignas
// propias que reemplazan a las sorteadas.
export function useSorteo() {
  const [sorteo, setSorteo] = useState<Sorteo | null>(null)
  const [error, setError] = useState<ErrorSorteo | null>(null)
  const [sorteando, setSorteando] = useState(false)
  const [edicion, setEdicion] = useState<Casillero | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  // Hay que llamarla cuando cambia algo que deja viejo el sorteo.
  function descartar() {
    setSorteo(null)
    setError(null)
    setEdicion(null)
    setAviso(null)
  }

  async function sortear(cantidad: number, categorias: string[]) {
    descartar()
    setSorteando(true)

    const banco = await cargarBanco()
    if (banco.length === 0) {
      setError({ tipo: 'vacio' })
    } else {
      const resultado = sortearRoscos(banco, cantidad, { usos: cargarUsos(), categorias })
      if (resultado.ok) {
        const { roscos, completadas } = resultado
        setSorteo({ roscos, originales: roscos, completadas })
      } else {
        setError({ tipo: 'faltantes', faltantes: resultado.faltantes })
      }
    }
    setSorteando(false)
  }

  function editar(casillero: Casillero | null) {
    setEdicion(casillero)
    if (casillero) setAviso(null)
  }

  function esPropia(casillero: Casillero): boolean {
    if (!sorteo) return false
    return consignaEn(sorteo.roscos, casillero) !== consignaEn(sorteo.originales, casillero)
  }

  function poner(jugador: number, consigna: LetraRosco, mensaje: string) {
    setSorteo((actual) =>
      actual ? { ...actual, roscos: conConsigna(actual.roscos, jugador, consigna) } : null
    )
    setEdicion(null)
    setAviso(mensaje)
  }

  // Devuelve por qué no se puede usar la consigna, o null si quedó puesta.
  async function reemplazar(
    jugador: number,
    consigna: LetraRosco,
    participantes: string[],
    guardarEnBanco: boolean
  ): Promise<string | null> {
    if (!sorteo) return null

    const invalida = validarEntrada(consigna)
    if (invalida) return invalida

    const { letra } = consigna
    const repetida = quienLaTiene(sorteo.roscos, jugador, consigna)
    if (repetida !== -1) {
      return `${participantes[repetida]} ya tiene esa respuesta en la letra ${letra}. Elegí otra para no repetir.`
    }

    const guardada = `Consigna propia guardada en la letra ${letra}.`
    const mensaje = guardarEnBanco ? `${guardada} ${await agregarAlBanco(consigna)}` : guardada
    poner(jugador, consigna, mensaje)
    return null
  }

  function restaurar(casillero: Casillero) {
    const original = sorteo && consignaEn(sorteo.originales, casillero)
    if (!original) return
    const mensaje = `Se restauró la consigna original de la letra ${casillero.letra}.`
    poner(casillero.jugador, original, mensaje)
  }

  return {
    sorteo,
    error,
    sorteando,
    edicion,
    aviso,
    sortear,
    descartar,
    editar,
    esPropia,
    reemplazar,
    restaurar,
  }
}

export type ControlSorteo = ReturnType<typeof useSorteo>
