import { useEffect, useState } from 'react'

import { useBanco } from '@/app/hooks/useBanco'
import { guardarLocal, leerLocal } from '@/app/lib/almacenLocal'
import {
  categoriasDe,
  limpiarCategorias,
  listarCategorias,
  MAX_LARGO_CATEGORIA,
  tieneCategoria,
} from '@/app/lib/banco/categorias'
import { crearEntrada, type EntradaBanco, type EntradaNueva } from '@/app/lib/banco/entradas'
import { cargarBancosIncluidos } from '@/app/lib/banco/incluidos'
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

const esLaMisma = (una: string, otra: string | null) =>
  otra !== null && normalizar(una) === normalizar(otra)

// Lo que había antes del último cambio, para deshacerlo.
type Anterior = { entradas: EntradaBanco[]; propias: string[] }

export function useTablero() {
  const banco = useBanco()
  const { recargar, setAviso } = banco
  const [propias, setPropias] = useState(leerPropias)
  const [anterior, setAnterior] = useState<Anterior | null>(null)

  // Quien abre directo esta página puede no haber abierto nunca la app.
  useEffect(() => {
    void cargarBancosIncluidos().then(sincronizar).then(recargar)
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

  // Cambia las categorías de esas palabras. Una palabra puede estar en varias.
  function recategorizar(ids: ReadonlySet<string>, calcular: (actuales: string[]) => string[]) {
    const cambiadas = entradas.flatMap((entrada) => {
      const actuales = categoriasDe(entrada)
      const nuevas = limpiarCategorias(calcular(actuales))
      const igual = nuevas.join('|') === actuales.join('|')
      return ids.has(entrada.id) && !igual ? { ...entrada, categorias: nuevas } : []
    })
    if (cambiadas.length > 0) void aplicar(cambiadas)
  }

  // De una columna a otra; conserva las demás categorías. null es "Sin categoría".
  function mover(ids: ReadonlySet<string>, desde: string | null, hasta: string | null) {
    recategorizar(ids, (actuales) =>
      hasta === null ? [] : [...actuales.filter((una) => !esLaMisma(una, desde)), hasta]
    )
  }

  // Suma la categoría a todas las palabras o, si ya la tienen todas, se la saca.
  function alternar(palabras: EntradaBanco[], categoria: string) {
    const todas = palabras.every((palabra) => tieneCategoria(palabra, categoria))
    recategorizar(new Set(palabras.map((palabra) => palabra.id)), (actuales) =>
      todas ? actuales.filter((una) => !esLaMisma(una, categoria)) : [...actuales, categoria]
    )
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

  // Crea una palabra, o cambia la que tiene ese id. Devuelve qué falló, o null.
  async function guardarPalabra(datos: EntradaNueva, id?: string): Promise<string | null> {
    const error = await banco.guardar(crearEntrada(datos, id))
    if (!error) {
      setAviso(null)
      setAnterior(null)
    }
    return error
  }

  function borrarPalabra(entrada: EntradaBanco) {
    setAnterior(null)
    void banco.borrar(entrada)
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
    guardarPalabra,
    borrarPalabra,
    mover,
    alternar,
    crear,
    borrarCategorias,
    deshacer: anterior ? () => void deshacer() : null,
  }
}
