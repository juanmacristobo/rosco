// Copia de seguridad del video en el teléfono. Mientras se graba se guarda cada
// trozo, y al terminar, el video completo. Las operaciones se hacen de a una y en
// orden: así un borrado nunca se adelanta a un guardado que sigue en curso, y lo
// descartado no reaparece.

import { anotarDiagnostico, leerDiagnostico } from '@/app/lib/diagnostico'
import {
  agregarTramo,
  borrarGrabacion,
  borrarGrabacionEnCurso,
  cargarGrabacion,
  cargarGrabacionCortada,
  guardarGrabacion,
  iniciarGrabacionEnCurso,
  type GrabacionEnCurso,
  type GrabacionGuardada,
} from './almacen'

let cola: Promise<unknown> = Promise.resolve()
let tramosGuardados = 0

function encolar<T>(operacion: () => Promise<T>): Promise<T> {
  const resultado = cola.then(operacion)
  cola = resultado.catch(() => {})
  return resultado
}

export function empezarRespaldo(datos: GrabacionEnCurso): void {
  tramosGuardados = 0
  void encolar(() => iniciarGrabacionEnCurso(datos))
}

export function respaldarTramo(tramo: Blob): void {
  const indice = tramosGuardados
  tramosGuardados += 1
  void encolar(() => agregarTramo(indice, tramo))
}

// Con el video completo a salvo ya no hacen falta los trozos.
export function respaldarVideo(video: GrabacionGuardada): Promise<boolean> {
  return encolar(async () => {
    void pedirPersistencia()
    const guardado = await guardarGrabacion(video)
    if (guardado) await borrarGrabacionEnCurso()
    void medirAlmacenamiento()
    return guardado
  })
}

export function descartarRespaldo(): void {
  void encolar(async () => {
    await borrarGrabacionEnCurso()
    await borrarGrabacion()
  })
}

export type Respaldo = { video: GrabacionGuardada; cortado: boolean } | null

// El video que quedó de la última vez: uno que se cortó o el último terminado.
export async function buscarRespaldo(): Promise<Respaldo> {
  const cortada = await cargarGrabacionCortada()
  if (cortada) return { video: cortada, cortado: true }
  const ultima = await cargarGrabacion()
  return ultima && { video: ultima, cortado: false }
}

// Le pide al navegador que no borre los datos si falta espacio.
async function pedirPersistencia(): Promise<void> {
  const persistido = await navigator.storage?.persist?.().then(String, () => 'error')
  anotarDiagnostico({
    almacenamiento: {
      ...leerDiagnostico().almacenamiento,
      persistido: persistido ?? 'no soportado',
    },
  })
}

export async function medirAlmacenamiento(): Promise<void> {
  const uso = await navigator.storage?.estimate?.().catch(() => null)
  if (!uso) return
  const enMB = (bytes = 0) => (bytes / (1024 * 1024)).toFixed(1)
  anotarDiagnostico({
    almacenamiento: {
      ...leerDiagnostico().almacenamiento,
      usoMB: enMB(uso.usage),
      cuotaMB: enMB(uso.quota),
    },
  })
}
