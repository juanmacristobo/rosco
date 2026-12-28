// Acceso a localStorage. Puede fallar (modo privado, sin espacio) o no existir
// (servidor): en esos casos la app sigue andando, solo que sin recordar el dato.

export function leerLocal(clave: string): unknown {
  if (typeof window === 'undefined') return null
  try {
    return JSON.parse(window.localStorage.getItem(clave) ?? 'null')
  } catch {
    return null
  }
}

export function guardarLocal(clave: string, valor: unknown): void {
  try {
    window.localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    // Se sigue sin guardar.
  }
}

export function borrarLocal(clave: string): void {
  try {
    window.localStorage.removeItem(clave)
  } catch {
    // Nada que borrar.
  }
}
