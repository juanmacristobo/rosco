// Banco compartido. Durante la partida no se usa la red: el juego siempre lee el
// banco local, y esto solo lo sincroniza.
//
// - Cada entrada local tiene `sincronizada`: true si es igual a la de la nube.
//   Crear o editar una entrada la deja en false.
// - Con sesión iniciada (dueño): se borran en la nube las entradas que se
//   borraron acá, se suben las no sincronizadas y se baja todo.
// - Sin sesión: solo se baja. Lo local que nunca se subió se conserva; lo que
//   se borró acá queda oculto aunque siga en la nube.

import { guardarLocal, leerLocal } from '@/app/lib/almacenLocal'
import { cargarBanco, reemplazarBanco } from '@/app/lib/banco/almacen'
import { categoriasDe, limpiarCategorias } from '@/app/lib/banco/categorias'
import { claveDuplicado, type EntradaBanco } from '@/app/lib/banco/entradas'
import { tokenVigente } from './sesion'
import { nubeConfigurada, pedir } from './supabase'

export type ResultadoSincronizacion =
  | { ok: true; bajadas: number; subidas: number; borradas: number; total: number }
  | { ok: false; error: string }

type EstadoNube = {
  // Ids de entradas sincronizadas que se borraron en este dispositivo.
  borradas: string[]
  ultimaSincronizacion: number | null
}

type FilaNube = Pick<EntradaBanco, 'id' | 'letra' | 'tipo' | 'pista' | 'respuesta'> & {
  respuesta_norm: string
  categorias: string[]
}

const CLAVE_ESTADO = 'rosco-nube'
const TABLA = '/rest/v1/palabras'
const TAMANO_PAGINA = 1000
const TAMANO_LOTE_SUBIDA = 500
const TAMANO_LOTE_BORRADO = 100

// ---------- Estado local ----------

function leerEstado(): EstadoNube {
  const estado = leerLocal(CLAVE_ESTADO) as Partial<EstadoNube> | null
  return {
    borradas: estado?.borradas ?? [],
    ultimaSincronizacion: estado?.ultimaSincronizacion ?? null,
  }
}

export function ultimaSincronizacion(): number | null {
  return leerEstado().ultimaSincronizacion
}

// Se llama al borrar una entrada local, por si también hay que sacarla de la nube.
export function marcarBorrada(entrada: EntradaBanco): void {
  if (!entrada.sincronizada) return
  const estado = leerEstado()
  guardarLocal(CLAVE_ESTADO, {
    ...estado,
    borradas: [...new Set([...estado.borradas, entrada.id])],
  })
}

// ---------- Tabla de palabras ----------

function aFila(entrada: EntradaBanco): FilaNube {
  const { id, letra, tipo, pista, respuesta, respuestaNorm } = entrada
  return {
    id,
    letra,
    tipo,
    pista,
    respuesta,
    respuesta_norm: respuestaNorm,
    categorias: categoriasDe(entrada),
  }
}

function aEntrada(fila: FilaNube): EntradaBanco {
  const { id, letra, tipo, pista, respuesta, respuesta_norm } = fila
  return {
    id,
    letra,
    tipo,
    pista,
    respuesta,
    respuestaNorm: respuesta_norm,
    categorias: limpiarCategorias(fila.categorias),
    sincronizada: true,
  }
}

function enLotes<T>(lista: T[], tamano: number): T[][] {
  return Array.from({ length: Math.ceil(lista.length / tamano) }, (_, indice) =>
    lista.slice(indice * tamano, (indice + 1) * tamano)
  )
}

async function bajar(token: string | null): Promise<EntradaBanco[]> {
  const entradas: EntradaBanco[] = []
  for (;;) {
    const desde = entradas.length
    const respuesta = await pedir(`${TABLA}?select=*&order=id`, {
      token,
      encabezados: { Range: `${desde}-${desde + TAMANO_PAGINA - 1}`, 'Range-Unit': 'items' },
    })
    const filas = (await respuesta.json()) as FilaNube[]
    entradas.push(...filas.map(aEntrada))
    if (filas.length < TAMANO_PAGINA) return entradas
  }
}

async function subir(token: string, entradas: EntradaBanco[]): Promise<void> {
  for (const lote of enLotes(entradas, TAMANO_LOTE_SUBIDA)) {
    await pedir(`${TABLA}?on_conflict=id`, {
      metodo: 'POST',
      token,
      encabezados: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      cuerpo: lote.map(aFila),
    })
  }
}

async function borrar(token: string, ids: string[]): Promise<void> {
  for (const lote of enLotes(ids, TAMANO_LOTE_BORRADO)) {
    await pedir(`${TABLA}?id=in.(${lote.join(',')})`, { metodo: 'DELETE', token })
  }
}

// ---------- Mezcla ----------

// Entradas locales que hay que subir: las nuevas y las editadas. Si la nube ya
// tiene la misma consigna con otro id, se usa la de la nube.
export function entradasParaSubir(
  locales: EntradaBanco[],
  nube: EntradaBanco[]
): EntradaBanco[] {
  const ids = new Set(nube.map((entrada) => entrada.id))
  const claves = new Set(nube.map(claveDuplicado))
  return locales.filter(
    (local) => !local.sincronizada && (ids.has(local.id) || !claves.has(claveDuplicado(local)))
  )
}

// El banco local que queda después de bajar el de la nube.
export function fusionarConNube(locales: EntradaBanco[], nube: EntradaBanco[]): EntradaBanco[] {
  const nubePorId = new Map(nube.map((entrada) => [entrada.id, entrada]))
  const clavesNube = new Set(nube.map(claveDuplicado))

  const conservadas = locales.flatMap((local) => {
    const enNube = nubePorId.get(local.id)
    // Si en la nube ya no está, la borró el dueño: se saca también acá.
    if (local.sincronizada) return enNube ?? []
    // Cambio local todavía sin subir: gana lo local.
    if (enNube) return local
    return clavesNube.has(claveDuplicado(local)) ? [] : local
  })

  const ids = new Set(conservadas.map((entrada) => entrada.id))
  const claves = new Set(conservadas.map(claveDuplicado))
  const bajadas = nube.filter((entrada) => {
    const clave = claveDuplicado(entrada)
    if (ids.has(entrada.id) || claves.has(clave)) return false
    claves.add(clave)
    return true
  })

  return [...conservadas, ...bajadas]
}

// ---------- Sincronización ----------

// Sube los cambios del dueño y devuelve cómo queda la nube.
async function subirCambios(
  token: string,
  locales: EntradaBanco[],
  nube: EntradaBanco[],
  borradas: ReadonlySet<string>
) {
  const aBorrar = nube.filter((entrada) => borradas.has(entrada.id)).map((entrada) => entrada.id)
  await borrar(token, aBorrar)
  const quedan = nube.filter((entrada) => !borradas.has(entrada.id))

  const aSubir = entradasParaSubir(locales, quedan)
  await subir(token, aSubir)
  const resultante = new Map(quedan.map((entrada) => [entrada.id, entrada]))
  for (const entrada of aSubir) resultante.set(entrada.id, { ...entrada, sincronizada: true })

  return { nube: [...resultante.values()], subidas: aSubir, borradas: aBorrar.length }
}

async function sincronizarAhora(): Promise<ResultadoSincronizacion> {
  if (!nubeConfigurada()) return { ok: false, error: 'La nube no está configurada.' }
  if (!navigator.onLine) return { ok: false, error: 'No hay conexión.' }

  try {
    const token = await tokenVigente()
    const ocultas = new Set(leerEstado().borradas)
    let nube = await bajar(token)
    let locales = await cargarBanco()
    const antes = new Set(locales.map((entrada) => entrada.id))
    let subidas = 0
    let borradas = 0

    if (token) {
      const cambios = await subirCambios(token, locales, nube, ocultas)
      const idsSubidas = new Set(cambios.subidas.map((entrada) => entrada.id))
      nube = cambios.nube
      locales = locales.map((local) =>
        idsSubidas.has(local.id) ? { ...local, sincronizada: true } : local
      )
      subidas = idsSubidas.size
      borradas = cambios.borradas
    }

    const fusionadas = fusionarConNube(
      locales,
      nube.filter((entrada) => !ocultas.has(entrada.id))
    )
    if (!(await reemplazarBanco(fusionadas))) {
      return { ok: false, error: 'No se pudo guardar el banco en este dispositivo.' }
    }

    guardarLocal(CLAVE_ESTADO, {
      borradas: token ? [] : [...ocultas],
      ultimaSincronizacion: Date.now(),
    } satisfies EstadoNube)

    return {
      ok: true,
      bajadas: fusionadas.filter((entrada) => !antes.has(entrada.id)).length,
      subidas,
      borradas,
      total: fusionadas.length,
    }
  } catch (error) {
    const texto = error instanceof Error ? error.message : ''
    if (/row-level security|permission denied|42501/i.test(texto)) {
      return { ok: false, error: 'Tu cuenta no tiene permiso para editar el banco de la nube.' }
    }
    return { ok: false, error: texto || 'No se pudo sincronizar.' }
  }
}

let enCurso: Promise<ResultadoSincronizacion> | null = null

// Si ya hay una sincronización en curso, devuelve esa misma.
export function sincronizar(): Promise<ResultadoSincronizacion> {
  enCurso ??= sincronizarAhora().finally(() => {
    enCurso = null
  })
  return enCurso
}
