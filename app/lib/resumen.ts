// Resumen compartible: durante la grabación se anotan momentos (con el tiempo
// del video) y después se eligen tramos cortos alrededor de los mejores.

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

const CLAVE_MOMENTOS = 'rosco-momentos'
const MAX_MOMENTOS = 400

export const DURACION_MAXIMA_RESUMEN_MS = 40_000
// Cuánto se muestra antes y después de cada momento.
const ANTES_MS = 4_000
const DESPUES_MS = 1_500
// El final (cartel de resultados) se toma completo.
const FINAL_MS = 6_000

const PRIORIDAD: Record<TipoMomento, number> = {
  fin: 0,
  error: 1,
  tiempo: 2,
  pasapalabra: 3,
  correcta: 4,
}

export function cargarMomentos(): Momento[] {
  if (typeof window === 'undefined') return []
  try {
    const crudo = window.localStorage.getItem(CLAVE_MOMENTOS)
    const datos: unknown = crudo ? JSON.parse(crudo) : []
    if (!Array.isArray(datos)) return []
    return datos.filter(
      (item): item is Momento =>
        typeof item?.ms === 'number' && Number.isFinite(item.ms) && typeof item?.tipo === 'string' && item.tipo in PRIORIDAD
    )
  } catch {
    return []
  }
}

export function limpiarMomentos(): void {
  try {
    window.localStorage.removeItem(CLAVE_MOMENTOS)
  } catch {
    // Sin localStorage el resumen usa el principio y el final.
  }
}

// Se guarda en localStorage para que sirva también con un video recuperado.
export function registrarMomento(momento: Momento): void {
  if (!Number.isFinite(momento.ms) || momento.ms < 0) return
  try {
    const momentos = cargarMomentos()
    if (momentos.length >= MAX_MOMENTOS) return
    momentos.push({ ms: Math.round(momento.ms), tipo: momento.tipo })
    window.localStorage.setItem(CLAVE_MOMENTOS, JSON.stringify(momentos))
  } catch {
    // Sin espacio: el resumen sale igual con lo que haya.
  }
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
export function elegirTramos(
  momentos: Momento[],
  duracionVideoMs: number,
  maximoMs: number = DURACION_MAXIMA_RESUMEN_MS
): Tramo[] {
  const duracion = Math.max(0, duracionVideoMs)
  if (duracion === 0) return []
  if (duracion <= maximoMs) return [{ desde: 0, hasta: duracion }]

  const recortar = (tramo: Tramo): Tramo => ({
    desde: Math.max(0, Math.min(tramo.desde, duracion)),
    hasta: Math.max(0, Math.min(tramo.hasta, duracion)),
  })

  const finales: Tramo[] = [{ desde: duracion - FINAL_MS, hasta: duracion }]

  const candidatos = momentos
    .filter((momento) => momento.tipo !== 'fin' && momento.ms < duracion - FINAL_MS)
    // Primero por prioridad; a igual prioridad, los más cercanos al final
    // (suelen ser los más tensos).
    .sort((a, b) => PRIORIDAD[a.tipo] - PRIORIDAD[b.tipo] || b.ms - a.ms)

  let elegidos = finales.map(recortar)

  for (const momento of candidatos) {
    const tramo = recortar({ desde: momento.ms - ANTES_MS, hasta: momento.ms + DESPUES_MS })
    const prueba = unirTramos([...elegidos, tramo])
    if (duracionTramos(prueba) <= maximoMs) elegidos = prueba
  }

  // Sin momentos (video viejo o recuperado sin datos): el principio y el final.
  if (elegidos.length === 1 && candidatos.length === 0) {
    elegidos = unirTramos([...elegidos, { desde: 0, hasta: Math.min(10_000, duracion) }])
  }

  return unirTramos(elegidos).filter((tramo) => tramo.hasta - tramo.desde >= 500)
}
