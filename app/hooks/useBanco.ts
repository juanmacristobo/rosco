import { useEffect, useState } from 'react'

import { borrarEntrada, cargarBanco, guardarEntradas, reemplazarBanco } from '@/app/lib/banco/almacen'
import { importarArchivosBanco } from '@/app/lib/banco/archivos'
import {
  claveDuplicado,
  crearEntrada,
  fusionarEntradas,
  type EntradaBanco,
  type EntradaNueva,
  type ResultadoFusion,
} from '@/app/lib/banco/entradas'
import { BANCO_DEMO } from '@/app/lib/juego/demo'
import { leerSesion } from '@/app/lib/nube/sesion'
import { marcarBorrada, sincronizarCambios } from '@/app/lib/nube/sincronizacion'
import bancoPersonalizado from '@/data/banco-personalizado.json'

export type Aviso = {
  tipo: 'ok' | 'error'
  lineas: string[]
}

const BANCO_EJEMPLO = [...BANCO_DEMO, ...(bancoPersonalizado as EntradaNueva[])]

const AVISO_SIN_GUARDAR: Aviso = {
  tipo: 'error',
  lineas: ['No se pudieron guardar los cambios en este dispositivo.'],
}

// Una línea de aviso, o ninguna si no hay nada que contar.
function linea(cantidad: number, una: string, varias: string): string[] {
  if (cantidad === 0) return []
  return [cantidad === 1 ? una : varias.replace('#', String(cantidad))]
}

const lineaActualizadas = (cantidad: number) =>
  linea(
    cantidad,
    '1 entrada que ya estaba sumó categorías.',
    '# entradas que ya estaban sumaron categorías.'
  )

// El banco de palabras del teléfono y lo que se puede hacer con él. Si el dueño
// tiene la sesión iniciada, cada cambio se sube a la nube en segundo plano.
export function useBanco() {
  // null: todavía se está cargando.
  const [entradas, setEntradas] = useState<EntradaBanco[] | null>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [ocupado, setOcupado] = useState(false)

  function recargar() {
    void cargarBanco().then(setEntradas)
  }

  useEffect(recargar, [])

  function subirCambios() {
    if (!leerSesion()) return
    void sincronizarCambios().then((resultado) => {
      if (resultado.ok) recargar()
    })
  }

  // Agrega o actualiza una entrada. Devuelve qué falló, o null si se guardó.
  async function guardar(entrada: EntradaBanco): Promise<string | null> {
    const clave = claveDuplicado(entrada)
    if (entradas?.some((otra) => otra.id !== entrada.id && claveDuplicado(otra) === clave)) {
      return 'Ya hay una entrada con la misma letra, tipo y respuesta.'
    }
    if (!(await guardarEntradas([entrada]))) {
      return 'No se pudo guardar la entrada en este dispositivo.'
    }

    setEntradas((actuales) => {
      const previas = actuales ?? []
      return previas.some((previa) => previa.id === entrada.id)
        ? previas.map((previa) => (previa.id === entrada.id ? entrada : previa))
        : [...previas, entrada]
    })
    subirCambios()
    return null
  }

  // Guarda cambios en varias entradas que ya existen. Devuelve si se pudo.
  async function guardarVarias(cambiadas: EntradaBanco[]): Promise<boolean> {
    if (cambiadas.length === 0) return true
    const nuevas = cambiadas.map((entrada) => ({ ...entrada, sincronizada: false }))
    if (!(await guardarEntradas(nuevas))) {
      setAviso(AVISO_SIN_GUARDAR)
      return false
    }
    const porId = new Map(nuevas.map((entrada) => [entrada.id, entrada]))
    setEntradas((previas) => previas?.map((previa) => porId.get(previa.id) ?? previa) ?? null)
    subirCambios()
    return true
  }

  async function borrar(entrada: EntradaBanco) {
    if (!(await borrarEntrada(entrada.id))) {
      setAviso({ tipo: 'error', lineas: ['No se pudo borrar la entrada de este dispositivo.'] })
      return
    }
    marcarBorrada(entrada)
    setEntradas((previas) => previas?.filter((previa) => previa.id !== entrada.id) ?? null)
    setAviso({ tipo: 'ok', lineas: ['Entrada borrada.'] })
    subirCambios()
  }

  // Guarda el banco que devuelve `calcular` y muestra el aviso que arma `describir`.
  async function reemplazar<T extends ResultadoFusion>(
    calcular: () => T | Promise<T>,
    describir: (resultado: T) => Aviso
  ) {
    setOcupado(true)
    setAviso(null)
    const resultado = await calcular()
    const guardado = await reemplazarBanco(resultado.entradas)
    setOcupado(false)

    if (!guardado) {
      setAviso(AVISO_SIN_GUARDAR)
      return
    }
    setEntradas(resultado.entradas)
    setAviso(describir(resultado))
    if (resultado.agregadas > 0 || resultado.actualizadas > 0) subirCambios()
  }

  function importar(archivos: File[]) {
    return reemplazar(
      () => importarArchivosBanco(archivos, entradas ?? []),
      ({ agregadas, duplicadas, actualizadas, invalidas, motivosInvalidos, erroresArchivos }) => ({
        tipo: agregadas === 0 || erroresArchivos.length > 0 ? 'error' : 'ok',
        lineas: [
          agregadas === 1 ? 'Se importó 1 entrada.' : `Se importaron ${agregadas} entradas.`,
          ...linea(duplicadas, '1 entrada duplicada ignorada.', '# entradas duplicadas ignoradas.'),
          ...lineaActualizadas(actualizadas),
          ...linea(invalidas, '1 entrada inválida.', '# entradas inválidas.'),
          ...motivosInvalidos,
          ...erroresArchivos,
        ],
      })
    )
  }

  function cargarEjemplo() {
    return reemplazar(
      () =>
        fusionarEntradas(
          entradas ?? [],
          BANCO_EJEMPLO.map((entrada) => crearEntrada(entrada))
        ),
      ({ agregadas, duplicadas, actualizadas }) => ({
        tipo: 'ok',
        lineas:
          agregadas === 0
            ? ['El banco de ejemplo ya estaba cargado.', ...lineaActualizadas(actualizadas)]
            : [
                ...linea(
                  agregadas,
                  'Se agregó 1 entrada de ejemplo.',
                  'Se agregaron # entradas de ejemplo.'
                ),
                ...lineaActualizadas(actualizadas),
                ...linea(
                  duplicadas,
                  '1 entrada ya estaba en el banco.',
                  '# entradas ya estaban en el banco.'
                ),
              ],
      })
    )
  }

  return {
    entradas,
    aviso,
    setAviso,
    ocupado,
    recargar,
    guardar,
    guardarVarias,
    borrar,
    importar,
    cargarEjemplo,
  }
}
