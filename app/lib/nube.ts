// Banco compartido en Supabase, con llamadas a la API REST a mano (sin
// dependencias). Durante la partida no se usa la red: el juego siempre lee el
// banco local de IndexedDB, y esto solo lo sincroniza.
//
// Modelo:
// - Cada entrada local tiene `sincronizada`: true si es igual a la de la nube.
//   Crear o editar una entrada la deja en false.
// - Al sincronizar con sesión iniciada (dueño): se borran en la nube las
//   entradas que se borraron acá, se suben las no sincronizadas y se baja todo.
// - Sin sesión: solo se baja. Lo local que nunca se subió se conserva; lo que
//   se borró acá queda oculto aunque siga en la nube.

import { cargarBanco, reemplazarBanco } from './almacenamiento'
import {
  categoriasDe,
  claveDuplicado,
  limpiarCategorias,
  normalizar,
  type EntradaBanco,
} from './banco'
import type { TipoPista } from './juego'

const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const CLAVE_PUBLICA =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  ''

const CLAVE_SESION = 'rosco-nube-sesion'
const CLAVE_ESTADO = 'rosco-nube'
const TAMANO_PAGINA = 1000
const TAMANO_LOTE = 500
const MARGEN_RENOVACION_MS = 60_000

export type Sesion = {
  accessToken: string
  refreshToken: string
  // Momento (ms) en que vence el accessToken.
  venceEn: number
  email: string
}

type EstadoNube = {
  // Ids de entradas sincronizadas que se borraron en este dispositivo.
  borradas: string[]
  ultimaSincronizacion: number | null
}

export type ResultadoSincronizacion =
  | { ok: true; bajadas: number; subidas: number; borradas: number; total: number }
  | { ok: false; error: string }

type FilaNube = {
  id: string
  letra: string
  tipo: TipoPista
  pista: string
  respuesta: string
  respuesta_norm: string
  categorias?: string[] | null
}

export function nubeConfigurada(): boolean {
  return URL_SUPABASE.length > 0 && CLAVE_PUBLICA.length > 0
}

// ---------- Estado local ----------

function leerJson<T>(clave: string): T | null {
  try {
    const crudo = window.localStorage.getItem(clave)
    return crudo ? (JSON.parse(crudo) as T) : null
  } catch {
    return null
  }
}

function escribirJson(clave: string, valor: unknown) {
  try {
    if (valor === null) window.localStorage.removeItem(clave)
    else window.localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    // Sin localStorage no se recuerda la sesión.
  }
}

function leerEstado(): EstadoNube {
  const estado = leerJson<Partial<EstadoNube>>(CLAVE_ESTADO)
  return {
    borradas: Array.isArray(estado?.borradas)
      ? estado.borradas.filter((id): id is string => typeof id === 'string')
      : [],
    ultimaSincronizacion:
      typeof estado?.ultimaSincronizacion === 'number'
        ? estado.ultimaSincronizacion
        : null,
  }
}

function guardarEstado(estado: EstadoNube) {
  escribirJson(CLAVE_ESTADO, estado)
}

export function ultimaSincronizacion(): number | null {
  if (typeof window === 'undefined') return null
  return leerEstado().ultimaSincronizacion
}

// Se llama al borrar una entrada local que estaba en la nube.
export function marcarBorrada(entrada: EntradaBanco) {
  if (!entrada.sincronizada) return
  const estado = leerEstado()
  if (!estado.borradas.includes(entrada.id)) estado.borradas.push(entrada.id)
  guardarEstado(estado)
}

export function leerSesion(): Sesion | null {
  if (typeof window === 'undefined') return null
  const sesion = leerJson<Sesion>(CLAVE_SESION)
  if (
    !sesion ||
    typeof sesion.accessToken !== 'string' ||
    typeof sesion.refreshToken !== 'string'
  ) {
    return null
  }
  return sesion
}

// ---------- HTTP ----------

function encabezados(token: string | null, extra?: Record<string, string>) {
  const base: Record<string, string> = {
    apikey: CLAVE_PUBLICA,
    'Content-Type': 'application/json',
  }
  // La clave pública va solo en apikey; el token del usuario, en Authorization.
  if (token) base.Authorization = `Bearer ${token}`
  return { ...base, ...extra }
}

async function mensajeDeError(respuesta: Response): Promise<string> {
  try {
    const datos = (await respuesta.json()) as Record<string, unknown>
    const texto = datos.msg ?? datos.message ?? datos.error_description ?? datos.error
    if (typeof texto === 'string') return texto
  } catch {
    // Sin cuerpo JSON.
  }
  return `Error ${respuesta.status}`
}

function sesionDesdeRespuesta(datos: Record<string, unknown>, email: string): Sesion {
  const expiraEn = typeof datos.expires_in === 'number' ? datos.expires_in : 3600
  const usuario = datos.user as { email?: string } | undefined
  return {
    accessToken: String(datos.access_token),
    refreshToken: String(datos.refresh_token),
    venceEn: Date.now() + expiraEn * 1000,
    email: usuario?.email ?? email,
  }
}

// ---------- Sesión (mail y contraseña) ----------

export async function entrarConContrasena(
  email: string,
  contrasena: string
): Promise<{ sesion: Sesion } | { error: string }> {
  try {
    const respuesta = await fetch(`${URL_SUPABASE}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: encabezados(null),
      body: JSON.stringify({ email: email.trim(), password: contrasena }),
    })
    if (!respuesta.ok) return { error: await mensajeDeError(respuesta) }
    const datos = (await respuesta.json()) as Record<string, unknown>
    const sesion = sesionDesdeRespuesta(datos, email.trim())
    escribirJson(CLAVE_SESION, sesion)
    return { sesion }
  } catch {
    return { error: 'No hay conexión.' }
  }
}

export async function cerrarSesion(): Promise<void> {
  const sesion = leerSesion()
  escribirJson(CLAVE_SESION, null)
  if (!sesion) return
  try {
    await fetch(`${URL_SUPABASE}/auth/v1/logout`, {
      method: 'POST',
      headers: encabezados(sesion.accessToken),
    })
  } catch {
    // La sesión local ya se borró.
  }
}

// Devuelve una sesión con el token vigente (lo renueva si está por vencer).
// null si no hay sesión o si ya no se puede renovar.
async function sesionVigente(): Promise<Sesion | null> {
  const sesion = leerSesion()
  if (!sesion) return null
  if (sesion.venceEn - Date.now() > MARGEN_RENOVACION_MS) return sesion

  const respuesta = await fetch(
    `${URL_SUPABASE}/auth/v1/token?grant_type=refresh_token`,
    {
      method: 'POST',
      headers: encabezados(null),
      body: JSON.stringify({ refresh_token: sesion.refreshToken }),
    }
  )

  if (respuesta.status === 400 || respuesta.status === 401) {
    // El refresh token ya no sirve: hay que volver a entrar.
    escribirJson(CLAVE_SESION, null)
    return null
  }
  if (!respuesta.ok) throw new Error(await mensajeDeError(respuesta))

  const datos = (await respuesta.json()) as Record<string, unknown>
  const nueva = sesionDesdeRespuesta(datos, sesion.email)
  escribirJson(CLAVE_SESION, nueva)
  return nueva
}

// ---------- Datos ----------

function aFila(entrada: EntradaBanco): FilaNube {
  return {
    id: entrada.id,
    letra: entrada.letra,
    tipo: entrada.tipo,
    pista: entrada.pista,
    respuesta: entrada.respuesta,
    respuesta_norm: entrada.respuestaNorm || normalizar(entrada.respuesta),
    categorias: categoriasDe(entrada),
  }
}

function aEntrada(fila: FilaNube): EntradaBanco {
  return {
    id: fila.id,
    letra: fila.letra.trim().toUpperCase(),
    tipo: fila.tipo,
    pista: fila.pista,
    respuesta: fila.respuesta,
    respuestaNorm: fila.respuesta_norm || normalizar(fila.respuesta),
    categorias: limpiarCategorias(fila.categorias),
    sincronizada: true,
  }
}

async function bajarNube(token: string | null): Promise<EntradaBanco[]> {
  const entradas: EntradaBanco[] = []

  for (let desde = 0; ; desde += TAMANO_PAGINA) {
    const respuesta = await fetch(
      `${URL_SUPABASE}/rest/v1/palabras?select=*&order=id`,
      {
        headers: encabezados(token, {
          Range: `${desde}-${desde + TAMANO_PAGINA - 1}`,
          'Range-Unit': 'items',
        }),
      }
    )
    if (!respuesta.ok) throw new Error(await mensajeDeError(respuesta))
    const filas = (await respuesta.json()) as FilaNube[]
    entradas.push(...filas.map(aEntrada))
    if (filas.length < TAMANO_PAGINA) break
  }

  return entradas
}

async function subir(token: string, entradas: EntradaBanco[]) {
  for (let inicio = 0; inicio < entradas.length; inicio += TAMANO_LOTE) {
    const lote = entradas.slice(inicio, inicio + TAMANO_LOTE).map(aFila)
    const respuesta = await fetch(`${URL_SUPABASE}/rest/v1/palabras?on_conflict=id`, {
      method: 'POST',
      headers: encabezados(token, {
        Prefer: 'resolution=merge-duplicates,return=minimal',
      }),
      body: JSON.stringify(lote),
    })
    if (!respuesta.ok) throw new Error(await mensajeDeError(respuesta))
  }
}

async function borrarEnNube(token: string, ids: string[]) {
  for (let inicio = 0; inicio < ids.length; inicio += 100) {
    const lote = ids.slice(inicio, inicio + 100)
    const respuesta = await fetch(
      `${URL_SUPABASE}/rest/v1/palabras?id=in.(${lote.join(',')})`,
      { method: 'DELETE', headers: encabezados(token) }
    )
    if (!respuesta.ok) throw new Error(await mensajeDeError(respuesta))
  }
}

// Mezcla pura entre el banco local y el de la nube (ver el modelo arriba).
export function fusionarConNube(
  locales: EntradaBanco[],
  nube: EntradaBanco[],
  borradas: ReadonlySet<string>
): EntradaBanco[] {
  const nubePorId = new Map(
    nube.filter((entrada) => !borradas.has(entrada.id)).map((entrada) => [entrada.id, entrada])
  )
  const clavesNube = new Set([...nubePorId.values()].map(claveDuplicado))
  const usadas = new Set<string>()
  const resultado: EntradaBanco[] = []

  for (const local of locales) {
    const enNube = nubePorId.get(local.id)

    if (local.sincronizada) {
      // Si en la nube ya no está, la borró el dueño: se saca también acá.
      if (enNube) {
        resultado.push(enNube)
        usadas.add(local.id)
      }
      continue
    }

    if (enNube) {
      // Cambio local todavía sin subir: gana lo local.
      resultado.push(local)
      usadas.add(local.id)
      continue
    }

    // Si la nube ya tiene la misma consigna, se usa la de la nube.
    if (clavesNube.has(claveDuplicado(local))) continue
    resultado.push(local)
  }

  const clavesResultado = new Set(resultado.map(claveDuplicado))
  for (const entrada of nubePorId.values()) {
    if (usadas.has(entrada.id)) continue
    const clave = claveDuplicado(entrada)
    if (clavesResultado.has(clave)) continue
    clavesResultado.add(clave)
    resultado.push(entrada)
  }

  return resultado
}

let sincronizando: Promise<ResultadoSincronizacion> | null = null

// Si ya hay una sincronización en curso, devuelve esa misma.
export function sincronizar(): Promise<ResultadoSincronizacion> {
  if (!sincronizando) {
    sincronizando = sincronizarAhora().finally(() => {
      sincronizando = null
    })
  }
  return sincronizando
}

async function sincronizarAhora(): Promise<ResultadoSincronizacion> {
  if (!nubeConfigurada()) return { ok: false, error: 'La nube no está configurada.' }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, error: 'No hay conexión.' }
  }

  try {
    const sesion = await sesionVigente()
    const token = sesion?.accessToken ?? null
    const estado = leerEstado()
    let nube = await bajarNube(token)
    const locales = await cargarBanco()
    let subidas = 0
    let borradasNube = 0

    if (token) {
      const idsNube = new Set(nube.map((entrada) => entrada.id))
      const aBorrar = estado.borradas.filter((id) => idsNube.has(id))
      if (aBorrar.length > 0) await borrarEnNube(token, aBorrar)
      borradasNube = aBorrar.length
      const borradasSet = new Set(estado.borradas)
      nube = nube.filter((entrada) => !borradasSet.has(entrada.id))
      estado.borradas = []

      const porId = new Map(nube.map((entrada) => [entrada.id, entrada]))
      const clavesNube = new Set(nube.map(claveDuplicado))
      const aSubir = locales.filter(
        (local) =>
          !local.sincronizada &&
          (porId.has(local.id) || !clavesNube.has(claveDuplicado(local)))
      )
      if (aSubir.length > 0) await subir(token, aSubir)
      subidas = aSubir.length

      for (const entrada of aSubir) {
        entrada.sincronizada = true
        porId.set(entrada.id, { ...entrada })
      }
      nube = [...porId.values()]
    }

    const antes = new Set(locales.map((entrada) => entrada.id))
    const fusionadas = fusionarConNube(locales, nube, new Set(estado.borradas))
    const bajadas = fusionadas.filter((entrada) => !antes.has(entrada.id)).length

    if (!(await reemplazarBanco(fusionadas))) {
      return { ok: false, error: 'No se pudo guardar el banco en este dispositivo.' }
    }

    estado.ultimaSincronizacion = Date.now()
    guardarEstado(estado)

    return { ok: true, bajadas, subidas, borradas: borradasNube, total: fusionadas.length }
  } catch (error) {
    const texto = error instanceof Error ? error.message : ''
    if (/row-level security|permission denied|42501/i.test(texto)) {
      return {
        ok: false,
        error: 'Tu cuenta no tiene permiso para editar el banco de la nube.',
      }
    }
    return { ok: false, error: texto || 'No se pudo sincronizar.' }
  }
}

// ---------- Propuestas de amigos (página /sumar) ----------

export type Propuesta = {
  id: string
  letra: string
  tipo: TipoPista
  pista: string
  respuesta: string
  categorias: string[]
  autor: string
  creada: string
}

export type PropuestaNueva = Omit<Propuesta, 'id' | 'creada'>

// Sin sesión: cualquiera con el link puede proponer.
export async function enviarPropuesta(propuesta: PropuestaNueva): Promise<string | null> {
  try {
    const respuesta = await fetch(`${URL_SUPABASE}/rest/v1/propuestas`, {
      method: 'POST',
      // return=minimal: quien propone no puede leer la tabla.
      headers: encabezados(null, { Prefer: 'return=minimal' }),
      body: JSON.stringify({
        letra: propuesta.letra,
        tipo: propuesta.tipo,
        pista: propuesta.pista.trim(),
        respuesta: propuesta.respuesta.trim(),
        categorias: limpiarCategorias(propuesta.categorias),
        autor: propuesta.autor.trim().slice(0, 40),
      }),
    })
    if (respuesta.ok) return null
    return await mensajeDeError(respuesta)
  } catch {
    return 'No hay conexión.'
  }
}

export async function bajarPropuestas(): Promise<
  { ok: true; propuestas: Propuesta[] } | { ok: false; error: string }
> {
  try {
    const sesion = await sesionVigente()
    if (!sesion) return { ok: false, error: 'Entrá como dueño para ver las propuestas.' }
    const respuesta = await fetch(
      `${URL_SUPABASE}/rest/v1/propuestas?select=*&order=created_at`,
      { headers: encabezados(sesion.accessToken) }
    )
    if (!respuesta.ok) return { ok: false, error: await mensajeDeError(respuesta) }
    const filas = (await respuesta.json()) as Record<string, unknown>[]
    return {
      ok: true,
      propuestas: filas.map((fila) => ({
        id: String(fila.id),
        letra: String(fila.letra).trim().toUpperCase(),
        tipo: fila.tipo === 'contiene' ? 'contiene' : 'empieza',
        pista: String(fila.pista),
        respuesta: String(fila.respuesta),
        categorias: limpiarCategorias(fila.categorias),
        autor: typeof fila.autor === 'string' ? fila.autor : '',
        creada: String(fila.created_at),
      })),
    }
  } catch {
    return { ok: false, error: 'No hay conexión.' }
  }
}

export async function borrarPropuesta(id: string): Promise<string | null> {
  try {
    const sesion = await sesionVigente()
    if (!sesion) return 'Entrá como dueño.'
    const respuesta = await fetch(`${URL_SUPABASE}/rest/v1/propuestas?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: encabezados(sesion.accessToken),
    })
    if (respuesta.ok) return null
    return await mensajeDeError(respuesta)
  } catch {
    return 'No hay conexión.'
  }
}
