// Respaldo de las grabaciones en el teléfono: la última terminada y, mientras se
// graba, los trozos que van llegando, para no perder el video si Safari se cierra.

import { escribir, leer, STORE_GRABACIONES, STORE_TRAMOS } from '@/app/lib/indexedDB'

export type GrabacionGuardada = {
  blob: Blob
  mimeType: string
  duracionMs: number
  creadoEn: number
  nombre: string
}

export type GrabacionEnCurso = Pick<GrabacionGuardada, 'mimeType' | 'creadoEn' | 'nombre'>

const CLAVE_ULTIMA = 'ultima'
const CLAVE_EN_CURSO = 'enCurso'
// Cada cuánto entrega un trozo el MediaRecorder.
export const DURACION_TRAMO_MS = 1_000

export function guardarGrabacion(grabacion: GrabacionGuardada): Promise<boolean> {
  return escribir([STORE_GRABACIONES], (store) => store.put(grabacion, CLAVE_ULTIMA))
}

export async function cargarGrabacion(): Promise<GrabacionGuardada | null> {
  const grabacion = await leer<GrabacionGuardada | undefined>(STORE_GRABACIONES, (store) =>
    store.get(CLAVE_ULTIMA)
  )
  return grabacion?.blob instanceof Blob ? grabacion : null
}

export function borrarGrabacion(): Promise<boolean> {
  return escribir([STORE_GRABACIONES], (store) => store.delete(CLAVE_ULTIMA))
}

// Empieza una grabación nueva: borra los trozos de la anterior y guarda sus datos.
export function iniciarGrabacionEnCurso(datos: GrabacionEnCurso): Promise<boolean> {
  return escribir([STORE_TRAMOS, STORE_GRABACIONES], (tramos, grabaciones) => {
    tramos.clear()
    grabaciones.put(datos, CLAVE_EN_CURSO)
  })
}

export function agregarTramo(indice: number, tramo: Blob): Promise<boolean> {
  return escribir([STORE_TRAMOS], (store) => store.put(tramo, indice))
}

export function borrarGrabacionEnCurso(): Promise<boolean> {
  return escribir([STORE_TRAMOS, STORE_GRABACIONES], (tramos, grabaciones) => {
    tramos.clear()
    grabaciones.delete(CLAVE_EN_CURSO)
  })
}

// Si quedó una grabación sin terminar, arma el video con los trozos guardados.
// La duración es aproximada: se cuenta por trozos.
export async function cargarGrabacionCortada(): Promise<GrabacionGuardada | null> {
  const datos = await leer<GrabacionEnCurso | undefined>(STORE_GRABACIONES, (store) =>
    store.get(CLAVE_EN_CURSO)
  )
  if (!datos) return null

  const tramos = (await leer<Blob[]>(STORE_TRAMOS, (store) => store.getAll())) ?? []
  if (tramos.length === 0) return null

  const mimeType = datos.mimeType || tramos[0].type || 'video/mp4'
  return {
    ...datos,
    mimeType,
    blob: new Blob(tramos, { type: mimeType }),
    duracionMs: tramos.length * DURACION_TRAMO_MS,
  }
}
