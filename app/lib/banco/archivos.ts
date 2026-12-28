// Importar y exportar el banco como JSON: una lista de entradas sin id.

import { compartirArchivo, descargarArchivo, sePuedeCompartir } from '@/app/lib/archivos'
import { fechaCompacta } from '@/app/lib/formato'
import { categoriasDe, limpiarCategorias } from './categorias'
import {
  crearEntrada,
  fusionarEntradas,
  validarEntrada,
  type EntradaBanco,
  type EntradaNueva,
  type ResultadoFusion,
} from './entradas'

export type ResultadoImportacion = ResultadoFusion & {
  invalidas: number
  // Solo los primeros, para no llenar la pantalla.
  motivosInvalidos: string[]
  erroresArchivos: string[]
}

const MAX_MOTIVOS = 5

// Devuelve la entrada, o un texto que dice por qué no sirve.
export function leerEntrada(crudo: unknown): EntradaNueva | string {
  if (!crudo || typeof crudo !== 'object') return 'la entrada no es un objeto.'

  const { letra, tipo, pista, respuesta, categorias } = crudo as Record<string, unknown>
  if (tipo !== 'empieza' && tipo !== 'contiene') return 'el tipo debe ser "empieza" o "contiene".'

  const texto = (valor: unknown) => (typeof valor === 'string' ? valor : '')
  const entrada: EntradaNueva = {
    letra: texto(letra),
    tipo,
    pista: texto(pista),
    respuesta: texto(respuesta),
    categorias: limpiarCategorias(categorias),
  }
  return validarEntrada(entrada) ?? entrada
}

export async function importarArchivosBanco(
  archivos: File[],
  existentes: EntradaBanco[]
): Promise<ResultadoImportacion> {
  const nuevas: EntradaBanco[] = []
  const motivos: string[] = []
  const erroresArchivos: string[] = []

  for (const archivo of archivos) {
    let contenido: unknown
    try {
      contenido = JSON.parse(await archivo.text())
    } catch {
      erroresArchivos.push(`${archivo.name}: no es un archivo JSON válido.`)
      continue
    }

    if (!Array.isArray(contenido)) {
      erroresArchivos.push(`${archivo.name}: el JSON debe ser una lista de entradas.`)
      continue
    }

    contenido.forEach((crudo, indice) => {
      const entrada = leerEntrada(crudo)
      if (typeof entrada === 'string') {
        motivos.push(`${archivo.name}, entrada ${indice + 1}: ${entrada}`)
      } else {
        nuevas.push(crearEntrada(entrada))
      }
    })
  }

  return {
    ...fusionarEntradas(existentes, nuevas),
    invalidas: motivos.length,
    motivosInvalidos: motivos.slice(0, MAX_MOTIVOS),
    erroresArchivos,
  }
}

export function serializarBanco(entradas: readonly EntradaBanco[]): string {
  const planas = entradas.map((entrada) => {
    const { letra, tipo, pista, respuesta } = entrada
    const categorias = categoriasDe(entrada)
    return { letra, tipo, pista, respuesta, ...(categorias.length > 0 ? { categorias } : {}) }
  })
  return JSON.stringify(planas, null, 2)
}

// Abre la hoja de compartir si se puede; si no, descarga el archivo.
export function exportarBanco(entradas: readonly EntradaBanco[]): void {
  const archivo = new File(
    [serializarBanco(entradas)],
    `banco-rosco-${fechaCompacta(new Date())}.json`,
    { type: 'application/json' }
  )
  if (sePuedeCompartir(archivo)) {
    compartirArchivo(archivo, 'Banco de palabras', () => descargarArchivo(archivo))
  } else {
    descargarArchivo(archivo)
  }
}
