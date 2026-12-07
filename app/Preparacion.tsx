'use client'

import { useEffect, useState, type CSSProperties } from 'react'

import { BotonFlotante } from './componentes/BotonFlotante'
import { cargarBanco, guardarEntrada } from './lib/almacenamiento'
import {
  CATEGORIAS_BASE,
  crearEntrada,
  fusionarEntradas,
  listarCategorias,
  normalizar,
  validarEntrada,
} from './lib/banco'
import {
  cargarConfiguracion,
  equiposValidos,
  guardarConfiguracion,
  limitarSegundos,
  nombrePorDefecto,
  type Equipo,
  type ModoJuego,
} from './lib/configuracion'
import {
  MAX_JUGADORES,
  TIEMPO_MAX_SEGUNDOS,
  TIEMPO_MIN_SEGUNDOS,
} from './lib/config'
import type { Jugador, LetraRosco, TipoPista } from './lib/juego'
import { mezclar, sortearRoscos, type LetraFaltante } from './lib/sorteo'
import { SelectorCategorias } from './componentes/SelectorCategorias'
import { EditorEquipos } from './componentes/EditorEquipos'
import { cargarUsos } from './lib/usoBanco'

const ESTILO_BOTON: CSSProperties = {
  minHeight: 48,
  padding: '0 16px',
  border: 'none',
  borderRadius: 10,
  background: '#f5f5f7',
  color: '#111',
  fontFamily: 'inherit',
  fontSize: 16,
  fontWeight: 700,
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
  cursor: 'pointer',
}

const ESTILO_BOTON_SECUNDARIO: CSSProperties = {
  ...ESTILO_BOTON,
  background: 'rgba(255, 255, 255, 0.12)',
  color: '#f5f5f7',
}

const ESTILO_BOTON_PELIGRO: CSSProperties = {
  ...ESTILO_BOTON_SECUNDARIO,
  color: '#ff6961',
}

const ESTILO_CAMPO: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  minHeight: 48,
  padding: '12px 14px',
  border: '1px solid rgba(255, 255, 255, 0.25)',
  borderRadius: 10,
  background: '#1c1c1e',
  color: '#ffffff',
  fontFamily: 'inherit',
  fontSize: 16,
  lineHeight: 1.4,
}

const ESTILO_ETIQUETA: CSSProperties = {
  display: 'block',
  marginBottom: 6,
  color: '#c7c7cc',
  fontSize: 15,
  fontWeight: 600,
}

const ESTILO_TARJETA: CSSProperties = {
  padding: 14,
  border: '1px solid rgba(255, 255, 255, 0.12)',
  borderRadius: 12,
  background: '#1c1c1e',
}

const ESTILO_AVISO_ERROR: CSSProperties = {
  margin: 0,
  padding: '10px 14px',
  borderRadius: 10,
  background: 'rgba(214, 40, 57, 0.9)',
  color: '#fff',
  fontSize: 15,
  lineHeight: 1.4,
}

type EdicionConsigna = {
  jugador: number
  letra: string
  tipo: TipoPista
  pista: string
  respuesta: string
  guardarEnBanco: boolean
  error: string | null
}

function claveCustom(jugador: number, letra: string): string {
  return `${jugador}|${letra}`
}

function estiloTipo(activo: boolean): CSSProperties {
  return {
    ...ESTILO_BOTON_SECUNDARIO,
    flex: 1,
    fontSize: 15,
    border: activo ? '2px solid #0a84ff' : '2px solid transparent',
    background: activo ? 'rgba(10, 132, 255, 0.25)' : ESTILO_BOTON_SECUNDARIO.background,
  }
}

type ErrorSorteo =
  | { tipo: 'vacio' }
  | { tipo: 'faltantes'; faltantes: LetraFaltante[] }

function textoTipo(tipo: LetraRosco['tipo']): string {
  return tipo === 'empieza' ? 'Empieza con' : 'Contiene'
}

export default function Preparacion({
  onVolver,
  onAbrirBanco,
  onConfirmar,
}: {
  onVolver: () => void
  onAbrirBanco: () => void
  onConfirmar: (jugadores: Jugador[]) => void
}) {
  const [configInicial] = useState(cargarConfiguracion)
  const [nombres, setNombres] = useState<string[]>(configInicial.nombres)
  const [segundosTexto, setSegundosTexto] = useState<string>(() =>
    String(configInicial.segundos)
  )
  const [roscos, setRoscos] = useState<LetraRosco[][] | null>(null)
  // Copia del sorteo para poder restaurar las consignas reemplazadas.
  const [originales, setOriginales] = useState<LetraRosco[][] | null>(null)
  const [custom, setCustom] = useState<ReadonlySet<string>>(() => new Set())
  const [edicion, setEdicion] = useState<EdicionConsigna | null>(null)
  const [guardandoCustom, setGuardandoCustom] = useState(false)
  const [avisoCustom, setAvisoCustom] = useState<string | null>(null)
  const [indicePreview, setIndicePreview] = useState(0)
  const [sorteando, setSorteando] = useState(false)
  const [errorSorteo, setErrorSorteo] = useState<ErrorSorteo | null>(null)
  const [modo, setModo] = useState<ModoJuego>(configInicial.modo)
  const [equipos, setEquipos] = useState<Equipo[]>(configInicial.equipos)
  const [categorias, setCategorias] = useState<string[]>(configInicial.categorias)
  const [opcionesCategoria, setOpcionesCategoria] = useState<string[]>(CATEGORIAS_BASE)
  const [completadas, setCompletadas] = useState<string[]>([])

  useEffect(() => {
    let cancelado = false
    void cargarBanco().then((banco) => {
      if (!cancelado) setOpcionesCategoria(listarCategorias(banco))
    })
    return () => {
      cancelado = true
    }
  }, [])

  const segundosNumero = Number(segundosTexto)
  const segundosValidos =
    Number.isInteger(segundosNumero) &&
    segundosNumero >= TIEMPO_MIN_SEGUNDOS &&
    segundosNumero <= TIEMPO_MAX_SEGUNDOS

  const enEquipos = modo === 'equipos'
  const participantes = enEquipos ? equipos.map((equipo) => equipo.nombre) : nombres
  const nombresValidos = enEquipos
    ? equiposValidos(equipos)
    : nombres.every((nombre) => nombre.trim().length > 0)
  const roscosListos =
    roscos !== null && roscos.length === participantes.length && participantes.length > 0
  const puedeConfirmar =
    nombresValidos && roscosListos && segundosValidos && edicion === null

  function limpiarCustom() {
    setOriginales(null)
    setCustom(new Set())
    setEdicion(null)
    setAvisoCustom(null)
  }

  function invalidarRoscos() {
    setRoscos(null)
    setErrorSorteo(null)
    limpiarCustom()
  }

  function abrirEdicion(jugador: number, consigna: LetraRosco) {
    setEdicion({
      jugador,
      letra: consigna.letra,
      tipo: consigna.tipo,
      pista: consigna.pista,
      respuesta: consigna.respuesta,
      guardarEnBanco: false,
      error: null,
    })
    setAvisoCustom(null)
  }

  function restaurarOriginal(jugador: number, letra: string) {
    if (!roscos || !originales) return
    const original = originales[jugador]?.find((item) => item.letra === letra)
    if (!original) return

    setRoscos(
      roscos.map((rosco, indice) =>
        indice === jugador
          ? rosco.map((item) => (item.letra === letra ? { ...original } : item))
          : rosco
      )
    )
    setCustom((actuales) => {
      const copia = new Set(actuales)
      copia.delete(claveCustom(jugador, letra))
      return copia
    })
    if (edicion?.jugador === jugador && edicion.letra === letra) {
      setEdicion(null)
    }
    setAvisoCustom(`Se restauró la consigna original de la letra ${letra}.`)
  }

  async function guardarConsigna() {
    if (!edicion || !roscos || guardandoCustom) return

    const { jugador, letra, tipo, pista, respuesta, guardarEnBanco } = edicion
    const error = validarEntrada(letra, tipo, pista, respuesta)

    if (error) {
      setEdicion({ ...edicion, error })
      return
    }

    const respuestaNorm = normalizar(respuesta)
    const repetida = roscos.findIndex(
      (rosco, indice) =>
        indice !== jugador &&
        rosco.some(
          (item) =>
            item.letra === letra && normalizar(item.respuesta) === respuestaNorm
        )
    )

    if (repetida !== -1) {
      const nombre = participantes[repetida]?.trim() || `Jugador ${repetida + 1}`
      setEdicion({
        ...edicion,
        error: `${nombre} ya tiene esa respuesta en la letra ${letra}. Elegí otra para no repetir.`,
      })
      return
    }

    const nueva: LetraRosco = {
      letra,
      tipo,
      pista: pista.trim(),
      respuesta: respuesta.trim(),
      estado: 'pendiente',
    }

    let mensaje = `Consigna propia guardada en la letra ${letra}.`

    if (guardarEnBanco) {
      setGuardandoCustom(true)
      try {
        const banco = await cargarBanco()
        const entrada = crearEntrada(
          { letra, tipo, pista, respuesta },
          crypto.randomUUID()
        )
        const { duplicadas } = fusionarEntradas(banco, [entrada])

        if (duplicadas > 0) {
          mensaje += ' Ya estaba en el banco, no se duplicó.'
        } else if (await guardarEntrada(entrada)) {
          mensaje += ' También se agregó al banco.'
        } else {
          mensaje += ' No se pudo agregar al banco en este dispositivo.'
        }
      } finally {
        setGuardandoCustom(false)
      }
    }

    setRoscos(
      roscos.map((rosco, indice) =>
        indice === jugador
          ? rosco.map((item) => (item.letra === letra ? nueva : item))
          : rosco
      )
    )
    setCustom((actuales) => new Set(actuales).add(claveCustom(jugador, letra)))
    setEdicion(null)
    setAvisoCustom(mensaje)
  }

  function cambiarNombre(indice: number, valor: string) {
    setNombres((actuales) =>
      actuales.map((nombre, posicion) => (posicion === indice ? valor : nombre))
    )
  }

  function mover(indice: number, destino: number) {
    if (destino < 0 || destino >= nombres.length) return
    setNombres((actuales) => {
      const copia = [...actuales]
      const [movido] = copia.splice(indice, 1)
      copia.splice(destino, 0, movido)
      return copia
    })
    invalidarRoscos()
  }

  function quitar(indice: number) {
    if (nombres.length <= 1) return
    setNombres((actuales) =>
      actuales.filter((_, posicion) => posicion !== indice)
    )
    setIndicePreview((actual) => Math.max(0, Math.min(actual, nombres.length - 2)))
    invalidarRoscos()
  }

  function agregar() {
    if (nombres.length >= MAX_JUGADORES) return
    setNombres((actuales) => [...actuales, nombrePorDefecto(actuales.length)])
    invalidarRoscos()
  }

  function sortearOrden() {
    setNombres((actuales) => mezclar(actuales))
    invalidarRoscos()
  }

  function ajustarSegundos() {
    const ajustado = limitarSegundos(Number(segundosTexto))
    setSegundosTexto(String(ajustado))
  }

  async function sortear() {
    setSorteando(true)
    setErrorSorteo(null)
    setRoscos(null)
    limpiarCustom()

    try {
      const banco = await cargarBanco()

      if (banco.length === 0) {
        setErrorSorteo({ tipo: 'vacio' })
        return
      }

      const resultado = sortearRoscos(
        banco,
        participantes.length,
        Math.random,
        cargarUsos(),
        categorias
      )

      if (!resultado.ok) {
        setErrorSorteo({ tipo: 'faltantes', faltantes: resultado.faltantes })
        return
      }

      setCompletadas(resultado.completadas)
      setRoscos(resultado.roscos)
      setOriginales(resultado.roscos.map((rosco) => rosco.map((item) => ({ ...item }))))
      setIndicePreview(0)
    } finally {
      setSorteando(false)
    }
  }

  function confirmar() {
    if (!puedeConfirmar || !roscos) return

    const segundos = limitarSegundos(segundosNumero)
    const equiposLimpios = equipos.map((equipo) => ({
      nombre: equipo.nombre.trim(),
      integrantes: equipo.integrantes,
    }))

    guardarConfiguracion({
      nombres: nombres.map((nombre) => nombre.trim()),
      segundos,
      categorias,
      modo,
      equipos: equiposLimpios,
    })

    onConfirmar(
      participantes.map((nombre, indice) => ({
        rosco: roscos[indice],
        nombre: nombre.trim(),
        tiempoRestanteMs: segundos * 1000,
        letraActual: 0,
        terminado: false,
        ...(enEquipos ? { integrantes: equiposLimpios[indice].integrantes } : {}),
      }))
    )
  }

  const indiceActivo = Math.min(indicePreview, participantes.length - 1)
  const roscoActivo = roscos ? roscos[indiceActivo] : null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Preparar partida"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 25,
        display: 'flex',
        flexDirection: 'column',
        background: '#0d0d0f',
        color: '#f5f5f7',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        overscrollBehavior: 'contain',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '10px 14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
          flexShrink: 0,
        }}
      >
        <span style={{ width: 72 }} />

        <h1
          style={{
            flex: 1,
            margin: 0,
            fontSize: 20,
            textAlign: 'center',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          Preparar partida
        </h1>

        <button
          type="button"
          onClick={onVolver}
          style={{ ...ESTILO_BOTON_SECUNDARIO, minHeight: 40, fontSize: 15 }}
        >
          Volver
        </button>
      </header>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          padding: 14,
          display: 'grid',
          gap: 14,
          alignContent: 'start',
        }}
      >
        <section style={ESTILO_TARJETA}>
          <h2 style={{ margin: '0 0 10px', fontSize: 17 }}>Modo</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            {(['individual', 'equipos'] as const).map((opcion) => (
              <button
                key={opcion}
                type="button"
                aria-pressed={modo === opcion}
                onClick={() => {
                  if (modo === opcion) return
                  setModo(opcion)
                  setIndicePreview(0)
                  invalidarRoscos()
                }}
                style={estiloTipo(modo === opcion)}
              >
                {opcion === 'individual' ? 'Individual' : 'Equipos'}
              </button>
            ))}
          </div>
        </section>

        {enEquipos ? (
          <section style={ESTILO_TARJETA}>
            <h2 style={{ margin: '0 0 10px', fontSize: 17 }}>Equipos</h2>
            <EditorEquipos equipos={equipos} onCambiar={setEquipos} />
          </section>
        ) : (
        <section style={ESTILO_TARJETA}>
          <h2 style={{ margin: '0 0 10px', fontSize: 17 }}>Jugadores</h2>

          <div style={{ display: 'grid', gap: 10 }}>
            {nombres.map((nombre, indice) => (
              <div
                key={indice}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <input
                  type="text"
                  value={nombre}
                  maxLength={20}
                  aria-label={`Nombre del jugador ${indice + 1}`}
                  onChange={(event) => cambiarNombre(indice, event.target.value)}
                  style={{ ...ESTILO_CAMPO, flex: 1, minWidth: 0 }}
                />

                <button
                  type="button"
                  aria-label={`Subir a ${nombre || `jugador ${indice + 1}`}`}
                  onClick={() => mover(indice, indice - 1)}
                  disabled={indice === 0}
                  style={{
                    ...ESTILO_BOTON_SECUNDARIO,
                    minHeight: 44,
                    minWidth: 44,
                    padding: 0,
                    fontSize: 18,
                  }}
                >
                  ↑
                </button>

                <button
                  type="button"
                  aria-label={`Bajar a ${nombre || `jugador ${indice + 1}`}`}
                  onClick={() => mover(indice, indice + 1)}
                  disabled={indice === nombres.length - 1}
                  style={{
                    ...ESTILO_BOTON_SECUNDARIO,
                    minHeight: 44,
                    minWidth: 44,
                    padding: 0,
                    fontSize: 18,
                  }}
                >
                  ↓
                </button>

                <button
                  type="button"
                  aria-label={`Quitar a ${nombre || `jugador ${indice + 1}`}`}
                  onClick={() => quitar(indice)}
                  disabled={nombres.length <= 1}
                  style={{
                    ...ESTILO_BOTON_PELIGRO,
                    minHeight: 44,
                    minWidth: 44,
                    padding: 0,
                    fontSize: 18,
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {!nombresValidos && (
            <p style={{ margin: '10px 0 0', color: '#ff6961', fontSize: 14 }}>
              Completá el nombre de todos los jugadores.
            </p>
          )}

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              marginTop: 12,
            }}
          >
            <button
              type="button"
              onClick={agregar}
              disabled={nombres.length >= MAX_JUGADORES}
              style={{ ...ESTILO_BOTON_SECUNDARIO, flex: '1 1 150px' }}
            >
              Agregar jugador
            </button>

            <button
              type="button"
              onClick={sortearOrden}
              disabled={nombres.length < 2}
              style={{ ...ESTILO_BOTON_SECUNDARIO, flex: '1 1 150px' }}
            >
              Sortear orden
            </button>
          </div>
        </section>
        )}

        <section style={ESTILO_TARJETA}>
          <label style={ESTILO_ETIQUETA} htmlFor="segundos">
            Tiempo por {enEquipos ? 'equipo' : 'jugador'} (segundos)
          </label>
          <input
            id="segundos"
            type="number"
            inputMode="numeric"
            min={TIEMPO_MIN_SEGUNDOS}
            max={TIEMPO_MAX_SEGUNDOS}
            step={1}
            value={segundosTexto}
            onChange={(event) => setSegundosTexto(event.target.value)}
            onBlur={ajustarSegundos}
            style={{ ...ESTILO_CAMPO, maxWidth: 220 }}
          />
          <p style={{ margin: '8px 0 0', color: '#c7c7cc', fontSize: 14 }}>
            Entre {TIEMPO_MIN_SEGUNDOS} y {TIEMPO_MAX_SEGUNDOS} segundos. Se usa
            el mismo tiempo para todos.
          </p>
          {!segundosValidos && (
            <p style={{ margin: '6px 0 0', color: '#ff6961', fontSize: 14 }}>
              Ingresá un tiempo entre {TIEMPO_MIN_SEGUNDOS} y{' '}
              {TIEMPO_MAX_SEGUNDOS} segundos.
            </p>
          )}
        </section>

        <section style={ESTILO_TARJETA}>
          <h2 style={{ margin: '0 0 6px', fontSize: 17 }}>Categorías</h2>
          <p style={{ margin: '0 0 10px', color: '#c7c7cc', fontSize: 14, lineHeight: 1.4 }}>
            {categorias.length === 0
              ? 'Juegan todas. Tocá una o varias para jugar solo con esas.'
              : 'Se sortea solo de estas. Si una letra no alcanza, se completa con otras.'}
          </p>
          <SelectorCategorias
            opciones={opcionesCategoria}
            elegidas={categorias}
            onCambiar={(elegidas) => {
              setCategorias(elegidas)
              // Los roscos sorteados ya no corresponden a la elección.
              setRoscos(null)
              setCompletadas([])
              limpiarCustom()
            }}
          />
        </section>

        <section style={ESTILO_TARJETA}>
          <h2 style={{ margin: '0 0 10px', fontSize: 17 }}>Roscos</h2>

          {roscos && completadas.length > 0 && (
            <p style={{ margin: '0 0 10px', color: '#ff9f0a', fontSize: 14, lineHeight: 1.4 }}>
              No alcanzó con las categorías elegidas en {completadas.join(', ')}: ahí hay
              preguntas de otras categorías.
            </p>
          )}

          {errorSorteo?.tipo === 'vacio' && (
            <p style={ESTILO_AVISO_ERROR}>
              El banco de palabras está vacío. Cargá opciones antes de sortear.
            </p>
          )}

          {errorSorteo?.tipo === 'faltantes' && (
            <div style={{ display: 'grid', gap: 10 }}>
              <p style={ESTILO_AVISO_ERROR}>
                No alcanzan las opciones para sortear. Se necesitan{' '}
                {participantes.length}{' '}
                {participantes.length === 1 ? 'opción' : 'opciones'} por letra:
              </p>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 20,
                  color: '#ffb3b3',
                  fontSize: 15,
                  lineHeight: 1.5,
                }}
              >
                {errorSorteo.faltantes.map((falta) => (
                  <li key={falta.letra}>
                    {falta.letra}: {falta.disponibles}{' '}
                    {falta.disponibles === 1 ? 'opción' : 'opciones'}{' '}
                    (se necesitan {participantes.length})
                  </li>
                ))}
              </ul>
            </div>
          )}

          {errorSorteo && (
            <button
              type="button"
              onClick={onAbrirBanco}
              style={{ ...ESTILO_BOTON, marginTop: 10, width: '100%' }}
            >
              Ir al banco de palabras
            </button>
          )}

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              marginTop: errorSorteo ? 12 : 0,
            }}
          >
            <button
              type="button"
              onClick={() => {
                void sortear()
              }}
              disabled={sorteando}
              style={{ ...ESTILO_BOTON, flex: '1 1 160px' }}
            >
              {sorteando
                ? 'Sorteando…'
                : roscos
                  ? 'Volver a sortear'
                  : 'Sortear roscos'}
            </button>
          </div>

          {!roscos && !errorSorteo && (
            <p style={{ margin: '10px 0 0', color: '#c7c7cc', fontSize: 14 }}>
              Se reparte una respuesta distinta por letra a cada {enEquipos ? 'equipo' : 'jugador'}.
            </p>
          )}

          {roscos && roscoActivo && (
            <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 6,
                }}
              >
                {participantes.map((nombre, indice) => {
                  const activo = indice === indiceActivo
                  return (
                    <button
                      key={indice}
                      type="button"
                      onClick={() => {
                        setIndicePreview(indice)
                        setEdicion(null)
                      }}
                      style={{
                        minHeight: 40,
                        padding: '0 12px',
                        border: activo
                          ? '2px solid #0a84ff'
                          : '1px solid rgba(255, 255, 255, 0.25)',
                        borderRadius: 999,
                        background: activo
                          ? 'rgba(10, 132, 255, 0.25)'
                          : 'transparent',
                        color: '#ffffff',
                        fontFamily: 'inherit',
                        fontSize: 15,
                        fontWeight: activo ? 700 : 500,
                        touchAction: 'manipulation',
                        WebkitTapHighlightColor: 'transparent',
                        cursor: 'pointer',
                      }}
                    >
                      {nombre.trim() || `Jugador ${indice + 1}`}
                    </button>
                  )
                })}
              </div>

              {avisoCustom && !edicion && (
                <p
                  role="status"
                  style={{ margin: 0, color: '#8fd19e', fontSize: 14 }}
                >
                  {avisoCustom}
                </p>
              )}

              {edicion && edicion.jugador === indiceActivo ? (
                <FormularioConsigna
                  edicion={edicion}
                  nombreJugador={
                    participantes[edicion.jugador]?.trim() ||
                    `Jugador ${edicion.jugador + 1}`
                  }
                  esCustom={custom.has(claveCustom(edicion.jugador, edicion.letra))}
                  guardando={guardandoCustom}
                  onCambiar={setEdicion}
                  onGuardar={() => {
                    void guardarConsigna()
                  }}
                  onRestaurar={() =>
                    restaurarOriginal(edicion.jugador, edicion.letra)
                  }
                  onCancelar={() => setEdicion(null)}
                />
              ) : (
                <>
                  <p style={{ margin: 0, color: '#c7c7cc', fontSize: 14 }}>
                    Tocá ✎ para reemplazar una consigna por una propia.
                  </p>
                  <div
                    style={{
                      maxHeight: 320,
                      overflowY: 'auto',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: 10,
                    }}
                  >
                    {roscoActivo.map((letra) => {
                      const esCustom = custom.has(
                        claveCustom(indiceActivo, letra.letra)
                      )
                      return (
                        <div
                          key={letra.letra}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '6px 8px 6px 12px',
                            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                            borderLeft: esCustom
                              ? '4px solid #ff9f0a'
                              : '4px solid transparent',
                            background: esCustom
                              ? 'rgba(255, 159, 10, 0.1)'
                              : 'transparent',
                            fontSize: 14,
                            lineHeight: 1.35,
                          }}
                        >
                          <span
                            style={{
                              minWidth: 22,
                              fontWeight: 800,
                              color: '#8ab4f8',
                            }}
                          >
                            {letra.letra}
                          </span>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            {esCustom && (
                              <span
                                style={{
                                  marginRight: 6,
                                  padding: '1px 6px',
                                  borderRadius: 6,
                                  background: '#ff9f0a',
                                  color: '#111',
                                  fontSize: 12,
                                  fontWeight: 800,
                                }}
                              >
                                PROPIA
                              </span>
                            )}
                            <span style={{ color: '#c7c7cc' }}>
                              {textoTipo(letra.tipo)}:
                            </span>{' '}
                            {letra.pista}
                          </span>
                          <span
                            style={{
                              fontWeight: 700,
                              textAlign: 'right',
                              overflowWrap: 'anywhere',
                            }}
                          >
                            {letra.respuesta}
                          </span>
                          {esCustom && (
                            <button
                              type="button"
                              aria-label={`Restaurar la consigna original de la letra ${letra.letra}`}
                              onClick={() =>
                                restaurarOriginal(indiceActivo, letra.letra)
                              }
                              style={{
                                ...ESTILO_BOTON_SECUNDARIO,
                                minHeight: 40,
                                minWidth: 40,
                                padding: 0,
                                fontSize: 17,
                              }}
                            >
                              ↺
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Cambiar la consigna de la letra ${letra.letra}`}
                            onClick={() => abrirEdicion(indiceActivo, letra)}
                            style={{
                              ...ESTILO_BOTON_SECUNDARIO,
                              minHeight: 40,
                              minWidth: 40,
                              padding: 0,
                              fontSize: 17,
                            }}
                          >
                            ✎
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <footer
        style={{
          display: 'flex',
          gap: 10,
          padding: 14,
          borderTop: '1px solid rgba(255, 255, 255, 0.12)',
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={onVolver}
          style={{ ...ESTILO_BOTON_SECUNDARIO, flex: 1 }}
        >
          Cancelar
        </button>

        <BotonFlotante
          variante="pantalla"
          onClick={confirmar}
          disabled={!puedeConfirmar}
          estilo={{
            flex: 1,
            minHeight: 48,
            borderRadius: 10,
            fontSize: 16,
            opacity: puedeConfirmar ? 1 : 0.5,
          }}
        >
          Listo
        </BotonFlotante>
      </footer>
    </div>
  )
}

function FormularioConsigna({
  edicion,
  nombreJugador,
  esCustom,
  guardando,
  onCambiar,
  onGuardar,
  onRestaurar,
  onCancelar,
}: {
  edicion: EdicionConsigna
  nombreJugador: string
  esCustom: boolean
  guardando: boolean
  onCambiar: (edicion: EdicionConsigna) => void
  onGuardar: () => void
  onRestaurar: () => void
  onCancelar: () => void
}) {
  const { letra } = edicion

  function cambiar(parcial: Partial<EdicionConsigna>) {
    onCambiar({ ...edicion, ...parcial, error: null })
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onGuardar()
      }}
      style={{
        display: 'grid',
        gap: 10,
        padding: 12,
        border: '1px solid rgba(255, 159, 10, 0.6)',
        borderRadius: 10,
      }}
    >
      <h3 style={{ margin: 0, fontSize: 16 }}>
        Consigna propia: letra {letra} de {nombreJugador}
      </h3>

      <div>
        <span style={ESTILO_ETIQUETA}>Tipo</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            aria-pressed={edicion.tipo === 'empieza'}
            onClick={() => cambiar({ tipo: 'empieza' })}
            style={estiloTipo(edicion.tipo === 'empieza')}
          >
            Empieza con {letra}
          </button>
          <button
            type="button"
            aria-pressed={edicion.tipo === 'contiene'}
            onClick={() => cambiar({ tipo: 'contiene' })}
            style={estiloTipo(edicion.tipo === 'contiene')}
          >
            Contiene la {letra}
          </button>
        </div>
      </div>

      <label>
        <span style={ESTILO_ETIQUETA}>Pista</span>
        <textarea
          value={edicion.pista}
          onChange={(event) => cambiar({ pista: event.target.value })}
          rows={2}
          autoComplete="off"
          style={{ ...ESTILO_CAMPO, resize: 'vertical' }}
        />
      </label>

      <label>
        <span style={ESTILO_ETIQUETA}>Respuesta</span>
        <input
          type="text"
          value={edicion.respuesta}
          onChange={(event) => cambiar({ respuesta: event.target.value })}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          style={ESTILO_CAMPO}
        />
      </label>

      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          minHeight: 44,
          fontSize: 15,
        }}
      >
        <input
          type="checkbox"
          checked={edicion.guardarEnBanco}
          onChange={(event) =>
            cambiar({ guardarEnBanco: event.target.checked })
          }
          style={{ width: 22, height: 22 }}
        />
        Guardar también en el banco
      </label>

      {edicion.error && (
        <p
          role="alert"
          style={{ margin: 0, color: '#ff6961', fontSize: 15, lineHeight: 1.35 }}
        >
          {edicion.error}
        </p>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="submit"
          disabled={guardando}
          style={{ ...ESTILO_BOTON, flex: '1 1 120px' }}
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          style={{ ...ESTILO_BOTON_SECUNDARIO, flex: '1 1 120px' }}
        >
          Cancelar
        </button>
        {esCustom && (
          <button
            type="button"
            onClick={onRestaurar}
            style={{ ...ESTILO_BOTON_PELIGRO, flex: '1 1 100%' }}
          >
            Restaurar original
          </button>
        )}
      </div>
    </form>
  )
}
