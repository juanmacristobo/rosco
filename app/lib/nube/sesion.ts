// Sesión del dueño del banco, con mail y contraseña.

import { borrarLocal, guardarLocal, leerLocal } from '@/app/lib/almacenLocal'
import { ErrorNube, pedir, textoDeError } from './supabase'

export type Sesion = {
  accessToken: string
  refreshToken: string
  // Momento (ms) en que vence el accessToken.
  venceEn: number
  email: string
}

type RespuestaSesion = {
  access_token: string
  refresh_token: string
  expires_in?: number
  user?: { email?: string }
}

const CLAVE = 'rosco-nube-sesion'
const MARGEN_RENOVACION_MS = 60_000
const DURACION_POR_DEFECTO_S = 3600

export function leerSesion(): Sesion | null {
  const sesion = leerLocal(CLAVE) as Sesion | null
  return sesion?.accessToken && sesion.refreshToken ? sesion : null
}

async function pedirSesion(tipo: string, cuerpo: object, email: string): Promise<Sesion> {
  const respuesta = await pedir(`/auth/v1/token?grant_type=${tipo}`, { metodo: 'POST', cuerpo })
  const datos = (await respuesta.json()) as RespuestaSesion
  const sesion: Sesion = {
    accessToken: datos.access_token,
    refreshToken: datos.refresh_token,
    venceEn: Date.now() + (datos.expires_in ?? DURACION_POR_DEFECTO_S) * 1000,
    email: datos.user?.email ?? email,
  }
  guardarLocal(CLAVE, sesion)
  return sesion
}

// Devuelve qué falló, o null si se pudo entrar.
export async function entrar(email: string, contrasena: string): Promise<string | null> {
  try {
    await pedirSesion('password', { email: email.trim(), password: contrasena }, email.trim())
    return null
  } catch (error) {
    return textoDeError(error)
  }
}

export async function salir(): Promise<void> {
  const sesion = leerSesion()
  borrarLocal(CLAVE)
  if (!sesion) return
  // Si falla no importa: la sesión local ya se borró.
  await pedir('/auth/v1/logout', { metodo: 'POST', token: sesion.accessToken }).catch(() => {})
}

// Token vigente (lo renueva si está por vencer), o null si no hay sesión o si
// ya no se puede renovar y hay que volver a entrar.
export async function tokenVigente(): Promise<string | null> {
  const sesion = leerSesion()
  if (!sesion) return null
  if (sesion.venceEn - Date.now() > MARGEN_RENOVACION_MS) return sesion.accessToken

  try {
    const cuerpo = { refresh_token: sesion.refreshToken }
    return (await pedirSesion('refresh_token', cuerpo, sesion.email)).accessToken
  } catch (error) {
    if (!(error instanceof ErrorNube) || (error.codigo !== 400 && error.codigo !== 401)) throw error
    borrarLocal(CLAVE)
    return null
  }
}
