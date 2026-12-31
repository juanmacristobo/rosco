import { useEffect, useState } from 'react'

import { useBanco } from '@/app/hooks/useBanco'
import { guardarLocal, leerLocal } from '@/app/lib/almacenLocal'
import {
  categoriasDe,
  limpiarCategorias,
  listarCategorias,
  MAX_LARGO_CATEGORIA,
} from '@/app/lib/banco/categorias'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { cargarBancoFamilia } from '@/app/lib/banco/familia'
import { normalizar } from '@/app/lib/formato'
import { sincronizar } from '@/app/lib/nube/sincronizacion'

// Las categorías creadas acá, en orden. Se recuerdan porque una sin palabras no
// está en el banco.
const CLAVE_PROPIAS = 'rosco-categorias'

function leerPropias(): string[] {
  const guardadas = leerLocal(CLAVE_PROPIAS)
  return Array.isArray(guardadas)
    ? guardadas.filter((una): una is string => typeof una === 'string')
    : []
}

// Lo que había antes del último cambio, para deshacerlo.
type Anterior = { entradas: EntradaBanco[]; propias: string[] }

export function useTablero() {
  const banco = useBanco()
  const { recargar, setAviso } = banco
  const [propias, setPropias] = useState(leerPropias)
  const [anterior, setAnterior] = useState<Anterior | null>(null)

  // Quien abre directo esta página puede no haber abierto nunca la app.
  useEffect(() => {
    void cargarBancoFamilia().then(sincronizar).then(recargar)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir
  }, [])

  const entradas = banco.entradas ?? []
  const categorias = listarCategorias(entradas, propias)

  function guardarPropias(nuevas: string[]) {
    setPropias(nuevas)
    guardarLocal(CLAVE_PROPIAS, nuevas)
  }

  async function aplicar(cambiadas: EntradaBanco[], nuevasPropias = propias) {
    const ids = new Set(cambiadas.map((entrada) => entrada.id))
    const previas = entradas.filter((entrada) => ids.has(entrada.id))
    setAviso(null)
    if (!(await banco.guardarVarias(cambiadas))) return
    guardarPropias(nuevasPropias)
    setAnterior({ entradas: previas, propias })
  }

  // Deja las palabras solo en esa categoría, o en ninguna.
  function mover(ids: ReadonlySet<string>, categoria: string | null) {
    const destino = categoria === null ? [] : [categoria]
    const cambiadas = entradas.filter(
      (entrada) => ids.has(entrada.id) && categoriasDe(entrada).join('|') !== destino.join('|')
    )
    if (cambiadas.length > 0) {
      void aplicar(cambiadas.map((entrada) => ({ ...entrada, categorias: destino })))
    }
  }

  // Devuelve por qué no se pudo crear, o null si se creó.
  function crear(nombre: string): string | null {
    const [limpia] = limpiarCategorias([nombre.slice(0, MAX_LARGO_CATEGORIA)])
    if (!limpia) return 'Escribí un nombre.'
    if (categorias.some((categoria) => normalizar(categoria) === normalizar(limpia))) {
      return 'Ya hay una categoría con ese nombre.'
    }
    guardarPropias([...propias, limpia])
    setAnterior(null)
    return null
  }

  // Las palabras quedan, sin la categoría.
  function borrarCategorias(aBorrar: string[]) {
    const claves = new Set(aBorrar.map(normalizar))
    const queda = (categoria: string) => !claves.has(normalizar(categoria))
    const cambiadas = entradas
      .filter((entrada) => !categoriasDe(entrada).every(queda))
      .map((entrada) => ({ ...entrada, categorias: categoriasDe(entrada).filter(queda) }))
    void aplicar(cambiadas, propias.filter(queda))
  }

  async function deshacer() {
    if (!anterior) return
    if (!(await banco.guardarVarias(anterior.entradas))) return
    guardarPropias(anterior.propias)
    setAnterior(null)
  }

  return {
    cargando: banco.entradas === null,
    entradas,
    categorias,
    aviso: banco.aviso,
    recargar,
    mover,
    crear,
    borrarCategorias,
    deshacer: anterior ? () => void deshacer() : null,
  }
}
