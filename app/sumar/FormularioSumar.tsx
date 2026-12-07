'use client'

import { useState, type CSSProperties, type FormEvent } from 'react'

import { SelectorCategorias } from '../componentes/SelectorCategorias'
import { CATEGORIAS_BASE, validarEntrada } from '../lib/banco'
import { ALFABETO } from '../lib/config'
import type { TipoPista } from '../lib/juego'
import { enviarPropuesta, nubeConfigurada } from '../lib/nube'

const CLAVE_AUTOR = 'rosco-autor'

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

const ESTILO_BOTON: CSSProperties = {
  minHeight: 52,
  padding: '0 16px',
  border: 'none',
  borderRadius: 12,
  background: '#f5f5f7',
  color: '#111',
  fontFamily: 'inherit',
  fontSize: 17,
  fontWeight: 700,
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
  cursor: 'pointer',
}

function estiloOpcion(activa: boolean): CSSProperties {
  return {
    flex: 1,
    minHeight: 44,
    border: activa ? '2px solid #0a84ff' : '1px solid rgba(255, 255, 255, 0.25)',
    borderRadius: 8,
    background: activa ? 'rgba(10, 132, 255, 0.25)' : 'transparent',
    color: '#fff',
    fontFamily: 'inherit',
    fontSize: 16,
    fontWeight: activa ? 700 : 500,
    touchAction: 'manipulation',
    cursor: 'pointer',
  }
}

function leerAutor(): string {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(CLAVE_AUTOR) ?? ''
  } catch {
    return ''
  }
}

// Página pública para que los amigos propongan preguntas. No usa el banco
// local: manda la propuesta a Supabase y el dueño la aprueba desde el Banco.
export default function FormularioSumar() {
  const [autor, setAutor] = useState(leerAutor)
  const [letra, setLetra] = useState('A')
  const [tipo, setTipo] = useState<TipoPista>('empieza')
  const [pista, setPista] = useState('')
  const [respuesta, setRespuesta] = useState('')
  const [categorias, setCategorias] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [enviadas, setEnviadas] = useState(0)

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (enviando) return

    const invalida = validarEntrada(letra, tipo, pista, respuesta)
    if (invalida) {
      setError(invalida)
      return
    }
    if (pista.trim().length > 300) {
      setError('La pista es muy larga (máximo 300 letras).')
      return
    }
    if (respuesta.trim().length > 60) {
      setError('La respuesta es muy larga (máximo 60 letras).')
      return
    }

    setEnviando(true)
    setError(null)
    const fallo = await enviarPropuesta({ letra, tipo, pista, respuesta, categorias, autor })
    setEnviando(false)

    if (fallo) {
      setError(`No se pudo mandar: ${fallo}`)
      return
    }

    try {
      window.localStorage.setItem(CLAVE_AUTOR, autor.trim())
    } catch {
      // Sin localStorage solo hay que volver a escribir el nombre.
    }
    setEnviadas((cantidad) => cantidad + 1)
    setPista('')
    setRespuesta('')
  }

  return (
    <main
      style={{
        minHeight: '100dvh',
        background: '#0d0d0f',
        color: '#f5f5f7',
        padding: 'calc(env(safe-area-inset-top, 0px) + 20px) 16px calc(env(safe-area-inset-bottom, 0px) + 32px)',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ maxWidth: 520, margin: '0 auto', display: 'grid', gap: 16 }}>
        <header style={{ display: 'grid', gap: 6 }}>
          <h1 style={{ margin: 0, fontSize: 26 }}>Sumá una pregunta al Rosco</h1>
          <p style={{ margin: 0, color: '#c7c7cc', fontSize: 15, lineHeight: 1.45 }}>
            Elegí la letra, escribí la pista y la respuesta. El dueño del juego la revisa antes de
            usarla, así que no te preocupes si no queda perfecta.
          </p>
        </header>

        {!nubeConfigurada() ? (
          <p style={{ margin: 0, color: '#ff6961' }}>Esta página no está conectada a la nube.</p>
        ) : (
          <form onSubmit={(event) => void enviar(event)} style={{ display: 'grid', gap: 14 }}>
            <label>
              <span style={ESTILO_ETIQUETA}>Tu nombre</span>
              <input
                type="text"
                value={autor}
                onChange={(event) => setAutor(event.target.value)}
                maxLength={40}
                autoComplete="given-name"
                placeholder="Para saber quién la mandó"
                style={ESTILO_CAMPO}
              />
            </label>

            <label>
              <span style={ESTILO_ETIQUETA}>Letra</span>
              <select
                value={letra}
                onChange={(event) => setLetra(event.target.value)}
                style={{ ...ESTILO_CAMPO, maxWidth: 140, fontSize: 20, fontWeight: 700 }}
              >
                {ALFABETO.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span style={ESTILO_ETIQUETA}>Tipo</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" aria-pressed={tipo === 'empieza'} onClick={() => setTipo('empieza')} style={estiloOpcion(tipo === 'empieza')}>
                  Empieza con {letra}
                </button>
                <button type="button" aria-pressed={tipo === 'contiene'} onClick={() => setTipo('contiene')} style={estiloOpcion(tipo === 'contiene')}>
                  Contiene la {letra}
                </button>
              </div>
            </div>

            <label>
              <span style={ESTILO_ETIQUETA}>Pista</span>
              <textarea
                value={pista}
                onChange={(event) => setPista(event.target.value)}
                rows={3}
                maxLength={300}
                placeholder="Ej.: Cantante de 'Like a Virgin', la reina del pop"
                style={{ ...ESTILO_CAMPO, resize: 'vertical' }}
              />
            </label>

            <label>
              <span style={ESTILO_ETIQUETA}>Respuesta</span>
              <input
                type="text"
                value={respuesta}
                onChange={(event) => setRespuesta(event.target.value)}
                maxLength={60}
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                style={ESTILO_CAMPO}
              />
            </label>

            <div>
              <span style={ESTILO_ETIQUETA}>Categorías (opcional)</span>
              <SelectorCategorias opciones={CATEGORIAS_BASE} elegidas={categorias} onCambiar={setCategorias} />
            </div>

            {error && (
              <p role="alert" style={{ margin: 0, color: '#ff6961', fontSize: 15, lineHeight: 1.4 }}>
                {error}
              </p>
            )}

            {enviadas > 0 && !error && (
              <p role="status" style={{ margin: 0, color: '#8fd19e', fontSize: 15, lineHeight: 1.4 }}>
                {enviadas === 1 ? '¡Listo, la mandaste!' : `¡Listo! Ya mandaste ${enviadas}.`} Podés mandar otra.
              </p>
            )}

            <button type="submit" disabled={enviando} style={ESTILO_BOTON}>
              {enviando ? 'Mandando…' : 'Mandar pregunta'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
