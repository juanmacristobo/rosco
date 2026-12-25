import type { EntradaBanco } from './banco'

export type GrabacionGuardada = {
  blob: Blob
  mimeType: string
  duracionMs: number
  creadoEn: number
  nombre: string
}

// Datos de una grabación que todavía está en curso. Sus trozos se guardan en
// el store 'tramos' a medida que llegan, para no perderla si Safari se cierra.
export type GrabacionEnCurso = {
  mimeType: string
  creadoEn: number
  nombre: string
}

export type GrabacionCortada = GrabacionEnCurso & {
  blob: Blob
  tramos: number
}

const NOMBRE_BASE = 'rosco'
const VERSION_BASE = 3
const NOMBRE_STORE = 'grabaciones'
const NOMBRE_STORE_BANCO = 'banco'
const NOMBRE_STORE_TRAMOS = 'tramos'
const CLAVE = 'ultima'
const CLAVE_EN_CURSO = 'enCurso'

function indexedDBDisponible() {
  return typeof indexedDB !== 'undefined'
}

function abrirBase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const solicitud = indexedDB.open(NOMBRE_BASE, VERSION_BASE)

    solicitud.onupgradeneeded = () => {
      const base = solicitud.result

      // Se conserva el store existente con las grabaciones guardadas.
      if (!base.objectStoreNames.contains(NOMBRE_STORE)) {
        base.createObjectStore(NOMBRE_STORE)
      }

      if (!base.objectStoreNames.contains(NOMBRE_STORE_BANCO)) {
        base.createObjectStore(NOMBRE_STORE_BANCO, { keyPath: 'id' })
      }

      // Clave: número de trozo (0, 1, 2…), así getAll los devuelve en orden.
      if (!base.objectStoreNames.contains(NOMBRE_STORE_TRAMOS)) {
        base.createObjectStore(NOMBRE_STORE_TRAMOS)
      }
    }

    solicitud.onsuccess = () => resolve(solicitud.result)
    solicitud.onerror = () =>
      reject(solicitud.error ?? new Error('No se pudo abrir la base de datos.'))
    solicitud.onblocked = () =>
      reject(new Error('La base de datos está bloqueada por otra pestaña.'))
  })
}

function ejecutar<T>(
  nombreStore: string,
  modo: IDBTransactionMode,
  accion: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!indexedDBDisponible()) {
      reject(new Error('IndexedDB no está disponible en este navegador.'))
      return
    }

    abrirBase().then((base) => {
      const transaccion = base.transaction(nombreStore, modo)
      const store = transaccion.objectStore(nombreStore)
      const solicitud = accion(store)

      solicitud.onsuccess = () => resolve(solicitud.result)
      solicitud.onerror = () =>
        reject(solicitud.error ?? new Error('Error al acceder a la base de datos.'))

      transaccion.oncomplete = () => base.close()
      transaccion.onabort = () => {
        base.close()
        reject(transaccion.error ?? new Error('Se canceló la transacción.'))
      }
    }, reject)
  })
}

function ejecutarLote(
  nombreStore: string | string[],
  accion: (store: IDBObjectStore, transaccion: IDBTransaction) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!indexedDBDisponible()) {
      reject(new Error('IndexedDB no está disponible en este navegador.'))
      return
    }

    abrirBase().then((base) => {
      const transaccion = base.transaction(nombreStore, 'readwrite')
      const primero = Array.isArray(nombreStore) ? nombreStore[0] : nombreStore
      accion(transaccion.objectStore(primero), transaccion)

      transaccion.oncomplete = () => {
        base.close()
        resolve()
      }
      transaccion.onabort = () => {
        base.close()
        reject(transaccion.error ?? new Error('Se canceló la transacción.'))
      }
    }, reject)
  })
}

export async function guardarGrabacion(registro: GrabacionGuardada): Promise<boolean> {
  try {
    await ejecutar(NOMBRE_STORE, 'readwrite', (store) => store.put(registro, CLAVE))
    return true
  } catch {
    return false
  }
}

export async function cargarGrabacion(): Promise<GrabacionGuardada | null> {
  try {
    const registro = await ejecutar<GrabacionGuardada | undefined>(
      NOMBRE_STORE,
      'readonly',
      (store) => store.get(CLAVE)
    )

    if (!registro || !(registro.blob instanceof Blob)) return null
    return registro
  } catch {
    return null
  }
}

export async function borrarGrabacion(): Promise<boolean> {
  try {
    await ejecutar(NOMBRE_STORE, 'readwrite', (store) => store.delete(CLAVE))
    return true
  } catch {
    return false
  }
}

export async function cargarBanco(): Promise<EntradaBanco[]> {
  try {
    const registros = await ejecutar<EntradaBanco[]>(
      NOMBRE_STORE_BANCO,
      'readonly',
      (store) => store.getAll()
    )

    return Array.isArray(registros) ? registros : []
  } catch {
    return []
  }
}

export async function guardarEntrada(entrada: EntradaBanco): Promise<boolean> {
  try {
    await ejecutar(NOMBRE_STORE_BANCO, 'readwrite', (store) => store.put(entrada))
    return true
  } catch {
    return false
  }
}

// Agrega o actualiza varias entradas sin tocar el resto del banco.
export async function agregarEntradas(entradas: EntradaBanco[]): Promise<boolean> {
  try {
    await ejecutarLote(NOMBRE_STORE_BANCO, (store) => {
      for (const entrada of entradas) store.put(entrada)
    })
    return true
  } catch {
    return false
  }
}

export async function borrarEntrada(id: string): Promise<boolean> {
  try {
    await ejecutar(NOMBRE_STORE_BANCO, 'readwrite', (store) => store.delete(id))
    return true
  } catch {
    return false
  }
}

export async function reemplazarBanco(entradas: EntradaBanco[]): Promise<boolean> {
  try {
    await ejecutarLote(NOMBRE_STORE_BANCO, (store) => {
      store.clear()
      for (const entrada of entradas) store.put(entrada)
    })
    return true
  } catch {
    return false
  }
}

// Empieza una grabación nueva: borra los trozos de la anterior y guarda sus datos.
export async function iniciarGrabacionEnCurso(
  datos: GrabacionEnCurso
): Promise<boolean> {
  try {
    await ejecutarLote([NOMBRE_STORE_TRAMOS, NOMBRE_STORE], (tramos, transaccion) => {
      tramos.clear()
      transaccion.objectStore(NOMBRE_STORE).put(datos, CLAVE_EN_CURSO)
    })
    return true
  } catch {
    return false
  }
}

export async function agregarTramo(indice: number, tramo: Blob): Promise<boolean> {
  try {
    await ejecutar(NOMBRE_STORE_TRAMOS, 'readwrite', (store) =>
      store.put(tramo, indice)
    )
    return true
  } catch {
    return false
  }
}

export async function borrarGrabacionEnCurso(): Promise<boolean> {
  try {
    await ejecutarLote([NOMBRE_STORE_TRAMOS, NOMBRE_STORE], (tramos, transaccion) => {
      tramos.clear()
      transaccion.objectStore(NOMBRE_STORE).delete(CLAVE_EN_CURSO)
    })
    return true
  } catch {
    return false
  }
}

// Si quedó una grabación sin terminar (Safari se cerró o se recargó la página
// mientras se grababa), arma el video con los trozos que llegaron a guardarse.
export async function cargarGrabacionCortada(): Promise<GrabacionCortada | null> {
  try {
    const datos = await ejecutar<GrabacionEnCurso | undefined>(
      NOMBRE_STORE,
      'readonly',
      (store) => store.get(CLAVE_EN_CURSO)
    )
    if (!datos) return null

    const tramos = await ejecutar<unknown[]>(
      NOMBRE_STORE_TRAMOS,
      'readonly',
      (store) => store.getAll()
    )
    const blobs = (Array.isArray(tramos) ? tramos : []).filter(
      (tramo): tramo is Blob => tramo instanceof Blob
    )
    if (blobs.length === 0) return null

    const tipo = datos.mimeType || blobs[0].type || 'video/mp4'
    return {
      ...datos,
      mimeType: tipo,
      blob: new Blob(blobs, { type: tipo }),
      tramos: blobs.length,
    }
  } catch {
    return null
  }
}
