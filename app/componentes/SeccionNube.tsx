'use client'

import { useState, type CSSProperties } from 'react'

import {
  cerrarSesion,
  leerSesion,
  nubeConfigurada,
  pedirCodigo,
  sincronizar,
  ultimaSincronizacion,
  verificarCodigo,
  type ResultadoSincronizacion,
} from '../lib/nube'

const ESTILO_BOTON: CSSProperties = {
  minHeight: 48,
  padding: '0 16px',
  border: 'none',
  borderRadius: 10,
  background: 'rgba(255, 255, 255, 0.12)',
  color: '#f5f5f7',
  fontFamily: 'inherit',
  fontSize: 16,
  fontWeight: 700,
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
  cursor: 'pointer',
}

const ESTILO_CAMPO: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  minHeight: 48,
  padding: '12px 14px',
  border: '1px solid rgba(255, 255, 255, 0.25)',
  borderRadius: 10,
  background: '#0d0d0f',
  color: '#ffffff',
  fontFamily: 'inherit',
  fontSize: 16,
}

function formatearFecha(ms: number | null) {
  if (ms === null) return 'nunca'
  return new Date(ms).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function textoResultado(resultado: ResultadoSincronizacion): string {
  if (!resultado.ok) return resultado.error
  const partes = [`Banco sincronizado: ${resultado.total} entradas.`]
  if (resultado.bajadas > 0) partes.push(`${resultado.bajadas} nuevas desde la nube.`)
  if (resultado.subidas > 0) partes.push(`${resultado.subidas} subidas.`)
  if (resultado.borradas > 0) partes.push(`${resultado.borradas} borradas en la nube.`)
  return partes.join(' ')
}

type Paso = 'inicio' | 'email' | 'codigo'

// Sección del banco para sincronizar con Supabase. Si la app no tiene las
// variables de entorno de Supabase, no se muestra.
export function SeccionNube({
  onSincronizado,
}: {
  onSincronizado: () => void
}) {
  const [email, setEmail] = useState(() => leerSesion()?.email ?? '')
  const [sesionEmail, setSesionEmail] = useState(() => leerSesion()?.email ?? null)
  const [paso, setPaso] = useState<Paso>('inicio')
  const [codigo, setCodigo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)
  const [ultima, setUltima] = useState(ultimaSincronizacion)

  if (!nubeConfigurada()) return null

  async function sincronizarAhora() {
    setOcupado(true)
    setMensaje(null)
    const resultado = await sincronizar()
    setOcupado(false)
    setMensaje({ ok: resultado.ok, texto: textoResultado(resultado) })
    setUltima(ultimaSincronizacion())
    // Si la sesión venció, sincronizar la borra.
    setSesionEmail(leerSesion()?.email ?? null)
    if (resultado.ok) onSincronizado()
  }

  async function mandarCodigo() {
    if (!email.trim()) return
    setOcupado(true)
    setMensaje(null)
    const error = await pedirCodigo(email)
    setOcupado(false)
    if (error) {
      setMensaje({ ok: false, texto: `No se pudo mandar el código: ${error}` })
      return
    }
    setPaso('codigo')
    setMensaje({ ok: true, texto: 'Te mandamos un código por mail.' })
  }

  async function entrar() {
    if (!codigo.trim()) return
    setOcupado(true)
    setMensaje(null)
    const resultado = await verificarCodigo(email, codigo)
    setOcupado(false)
    if ('error' in resultado) {
      setMensaje({ ok: false, texto: `Código incorrecto o vencido: ${resultado.error}` })
      return
    }
    setSesionEmail(resultado.sesion.email)
    setPaso('inicio')
    setCodigo('')
    // Al entrar se sube lo local y se baja lo de la nube.
    await sincronizarAhora()
  }

  async function salir() {
    setOcupado(true)
    await cerrarSesion()
    setOcupado(false)
    setSesionEmail(null)
    setMensaje({ ok: true, texto: 'Saliste. El banco se sigue bajando de la nube.' })
  }

  return (
    <section
      style={{
        display: 'grid',
        gap: 10,
        padding: 14,
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: 12,
        background: '#1c1c1e',
      }}
    >
      <h2 style={{ margin: 0, fontSize: 17 }}>Banco en la nube</h2>
      <p style={{ margin: 0, color: '#c7c7cc', fontSize: 14, lineHeight: 1.4 }}>
        {sesionEmail
          ? `Entraste como ${sesionEmail}: tus cambios se suben a la nube.`
          : 'Se baja el banco compartido. Para editarlo en la nube, entrá como dueño.'}{' '}
        Última sincronización: {formatearFecha(ultima)}.
      </p>

      {mensaje && (
        <p
          role="status"
          style={{
            margin: 0,
            color: mensaje.ok ? '#8fd19e' : '#ff6961',
            fontSize: 14,
            lineHeight: 1.4,
          }}
        >
          {mensaje.texto}
        </p>
      )}

      {paso === 'email' && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void mandarCodigo()
          }}
          style={{ display: 'grid', gap: 8 }}
        >
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Tu mail"
            autoComplete="email"
            inputMode="email"
            style={ESTILO_CAMPO}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={ocupado} style={{ ...ESTILO_BOTON, flex: 1, background: '#f5f5f7', color: '#111' }}>
              {ocupado ? 'Mandando…' : 'Mandarme el código'}
            </button>
            <button type="button" onClick={() => setPaso('inicio')} style={{ ...ESTILO_BOTON, flex: 1 }}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {paso === 'codigo' && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void entrar()
          }}
          style={{ display: 'grid', gap: 8 }}
        >
          <input
            type="text"
            value={codigo}
            onChange={(event) => setCodigo(event.target.value)}
            placeholder="Código del mail"
            autoComplete="one-time-code"
            inputMode="numeric"
            style={ESTILO_CAMPO}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={ocupado} style={{ ...ESTILO_BOTON, flex: 1, background: '#f5f5f7', color: '#111' }}>
              {ocupado ? 'Entrando…' : 'Entrar'}
            </button>
            <button type="button" onClick={() => setPaso('email')} style={{ ...ESTILO_BOTON, flex: 1 }}>
              Volver
            </button>
          </div>
        </form>
      )}

      {paso === 'inicio' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            onClick={() => {
              void sincronizarAhora()
            }}
            disabled={ocupado}
            style={{ ...ESTILO_BOTON, flex: '1 1 150px' }}
          >
            {ocupado ? 'Sincronizando…' : 'Sincronizar ahora'}
          </button>
          {sesionEmail ? (
            <button
              type="button"
              onClick={() => {
                void salir()
              }}
              disabled={ocupado}
              style={{ ...ESTILO_BOTON, flex: '1 1 150px' }}
            >
              Salir
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPaso('email')}
              disabled={ocupado}
              style={{ ...ESTILO_BOTON, flex: '1 1 150px' }}
            >
              Entrar como dueño
            </button>
          )}
        </div>
      )}
    </section>
  )
}
