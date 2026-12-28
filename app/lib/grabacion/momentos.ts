// Resumen compartible: durante la grabación se anotan momentos (con el tiempo
// del video) y después se eligen tramos cortos alrededor de los mejores.

import { borrarLocal, guardarLocal, leerLocal } from '@/app/lib/almacenLocal'

export type TipoMomento = 'correcta' | 'error' | 'pasapalabra' | 'tiempo' | 'fin'

export type Momento = {
  // Milisegundos desde el inicio del video (sin contar las pausas entre turnos).
  ms: number
  tipo: TipoMomento
}

export type Tramo = {
  desde: number
  hasta: number
}

const CLAVE = 'rosco-momentos'
const MAX_MOMENTOS = 400

const DURACION_MAXIMA_RESUMEN_MS = 40_000
// Cuánto se muestra antes y después de cada momento.
const ANTES_MS = 4_000
const DESPUES_MS = 1_500
// El final (cartel de resultados) se toma completo.
const FINAL_MS = 6_000
// Sin momentos anotados, cuánto se toma del principio.
const PRINCIPIO_MS = 10_000

const PRIORIDAD: Record<TipoMomento, number> = {
  fin: 0,
  error: 1,
  tiempo: 2,
  pasapalabra: 3,
  correcta: 4,
}

function esMomento(dato: unknown): dato is Momento {
  const momento = dato as Partial<Momento> | null
  return Number.isFinite(momento?.ms) && String(momento?.tipo) in PRIORIDAD
}

export function cargarMomentos(): Momento[] {
  const datos = leerLocal(CLAVE)
  return Array.isArray(datos) ? datos.filter(esMomento) : []
}

export function limpiarMomentos(): void {
  borrarLocal(CLAVE)
}

// Se guarda en el teléfono para que sirva también con un video recuperado.
export function registrarMomento({ ms, tipo }: Momento): void {
  guardarLocal(CLAVE, [...cargarMomentos(), { ms: Math.round(ms), tipo }].slice(0, MAX_MOMENTOS))
}

function unirTramos(tramos: Tramo[]): Tramo[] {
  const ordenados = [...tramos].sort((a, b) => a.desde - b.desde)
  const unidos: Tramo[] = []
  for (const tramo of ordenados) {
    const ultimo = unidos[unidos.length - 1]
    // Si quedan a menos de un segundo, se juntan para no cortar de más.
    if (ultimo && tramo.desde <= ultimo.hasta + 1_000) {
      ultimo.hasta = Math.max(ultimo.hasta, tramo.hasta)
    } else {
      unidos.push({ ...tramo })
    }
  }
  return unidos
}

export function duracionTramos(tramos: Tramo[]): number {
  return tramos.reduce((total, tramo) => total + (tramo.hasta - tramo.desde), 0)
}

// Elige los tramos del resumen: siempre el final; después errores, tiempos
// agotados, pasapalabras y, si sobra lugar, aciertos. Nunca pasa del máximo.
export function elegirTramos(momentos: Momento[], duracionMs: number): Tramo[] {
  if (duracionMs <= 0) return []
  if (duracionMs <= DURACION_MAXIMA_RESUMEN_MS) return [{ desde: 0, hasta: duracionMs }]

  const inicioFinal = duracionMs - FINAL_MS
  const tramoFinal = { desde: inicioFinal, hasta: duracionMs }
  const candidatos = momentos
    .filter((momento) => momento.tipo !== 'fin' && momento.ms < inicioFinal)
    // A igual prioridad, los más cercanos al final: suelen ser los más tensos.
    .sort((a, b) => PRIORIDAD[a.tipo] - PRIORIDAD[b.tipo] || b.ms - a.ms)

  // Sin momentos (video recuperado sin datos): el principio y el final.
  if (candidatos.length === 0) return [{ desde: 0, hasta: PRINCIPIO_MS }, tramoFinal]

  let elegidos = [tramoFinal]
  for (const { ms } of candidatos) {
    const tramo = {
      desde: Math.max(0, ms - ANTES_MS),
      hasta: Math.min(duracionMs, ms + DESPUES_MS),
    }
    const prueba = unirTramos([...elegidos, tramo])
    if (duracionTramos(prueba) <= DURACION_MAXIMA_RESUMEN_MS) elegidos = prueba
  }
  return elegidos
}
