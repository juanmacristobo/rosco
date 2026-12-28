// Base local del teléfono: el banco de palabras y los videos.

const NOMBRE_BASE = 'rosco'
const VERSION_BASE = 3

export const STORE_GRABACIONES = 'grabaciones'
export const STORE_BANCO = 'banco'
// Trozos de la grabación en curso. Clave: número de trozo (0, 1, 2…).
export const STORE_TRAMOS = 'tramos'

function abrirBase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const solicitud = indexedDB.open(NOMBRE_BASE, VERSION_BASE)

    solicitud.onupgradeneeded = () => {
      const base = solicitud.result
      const existentes = base.objectStoreNames
      if (!existentes.contains(STORE_GRABACIONES)) base.createObjectStore(STORE_GRABACIONES)
      if (!existentes.contains(STORE_BANCO)) base.createObjectStore(STORE_BANCO, { keyPath: 'id' })
      if (!existentes.contains(STORE_TRAMOS)) base.createObjectStore(STORE_TRAMOS)
    }

    solicitud.onsuccess = () => resolve(solicitud.result)
    solicitud.onerror = () => reject(solicitud.error)
    solicitud.onblocked = () => reject(new Error('La base está bloqueada por otra pestaña.'))
  })
}

// Lee de un store. null si no hay base o si falla.
export async function leer<T>(
  store: string,
  consulta: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T | null> {
  try {
    const base = await abrirBase()
    return await new Promise<T>((resolve, reject) => {
      const transaccion = base.transaction(store, 'readonly')
      const solicitud = consulta(transaccion.objectStore(store))
      transaccion.oncomplete = () => {
        base.close()
        resolve(solicitud.result)
      }
      transaccion.onabort = () => {
        base.close()
        reject(transaccion.error)
      }
    })
  } catch {
    return null
  }
}

// Escribe en uno o más stores, todo o nada. Devuelve si se pudo.
export async function escribir(
  stores: string[],
  accion: (...stores: IDBObjectStore[]) => void
): Promise<boolean> {
  try {
    const base = await abrirBase()
    await new Promise<void>((resolve, reject) => {
      const transaccion = base.transaction(stores, 'readwrite')
      transaccion.oncomplete = () => {
        base.close()
        resolve()
      }
      transaccion.onabort = () => {
        base.close()
        reject(transaccion.error)
      }
      accion(...stores.map((nombre) => transaccion.objectStore(nombre)))
    })
    return true
  } catch {
    return false
  }
}
