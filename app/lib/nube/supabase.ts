// Acceso a Supabase por su API, sin dependencias. La nube es opcional: sin las
// variables de entorno, la app funciona igual con el banco del teléfono.

export const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const CLAVE_PUBLICA =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  ''

export function nubeConfigurada(): boolean {
  return URL_SUPABASE !== '' && CLAVE_PUBLICA !== ''
}

type Pedido = {
  metodo?: 'GET' | 'POST' | 'DELETE'
  // Sesión del dueño. Sin token se entra como cualquiera.
  token?: string | null
  cuerpo?: unknown
  encabezados?: Record<string, string>
}

// El servidor respondió, pero rechazó el pedido.
export class ErrorNube extends Error {
  readonly codigo: number

  constructor(mensaje: string, codigo: number) {
    super(mensaje)
    this.codigo = codigo
  }
}

async function mensajeDeError(respuesta: Response): Promise<string> {
  const datos = (await respuesta.json().catch(() => null)) as Record<string, unknown> | null
  const texto = datos?.msg ?? datos?.message ?? datos?.error_description ?? datos?.error
  return typeof texto === 'string' ? texto : `Error ${respuesta.status}`
}

export async function pedir(
  ruta: string,
  { metodo = 'GET', token, cuerpo, encabezados }: Pedido = {}
): Promise<Response> {
  const respuesta = await fetch(`${URL_SUPABASE}${ruta}`, {
    method: metodo,
    headers: {
      apikey: CLAVE_PUBLICA,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...encabezados,
    },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
  })
  if (!respuesta.ok) throw new ErrorNube(await mensajeDeError(respuesta), respuesta.status)
  return respuesta
}

// Lo que se le muestra a la persona. Cualquier otro error es que no hubo red.
export function textoDeError(error: unknown): string {
  return error instanceof ErrorNube ? error.message : 'No hay conexión.'
}
