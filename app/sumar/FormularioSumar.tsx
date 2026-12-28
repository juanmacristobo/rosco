'use client'

import { useState, type FormEvent } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { CamposConsigna, type Consigna } from '@/app/componentes/ui/CamposConsigna'
import { COLOR, ESTILO_CAMPO, ESTILO_ETIQUETA } from '@/app/componentes/ui/estilos'
import { SelectorCategorias } from '@/app/componentes/ui/SelectorCategorias'
import { Texto } from '@/app/componentes/ui/Texto'
import { CATEGORIAS_BASE } from '@/app/lib/banco/categorias'
import { validarEntrada } from '@/app/lib/banco/entradas'
import { ALFABETO } from '@/app/lib/config'
import {
  enviarPropuesta,
  MAX_LARGO_AUTOR,
  MAX_LARGO_PISTA,
  MAX_LARGO_RESPUESTA,
} from '@/app/lib/nube/propuestas'
import { nubeConfigurada } from '@/app/lib/nube/supabase'

// Se guarda como texto suelto, no como JSON.
const CLAVE_AUTOR = 'rosco-autor'

function leerAutor(): string {
  try {
    return window.localStorage.getItem(CLAVE_AUTOR) ?? ''
  } catch {
    return ''
  }
}

function guardarAutor(autor: string) {
  try {
    window.localStorage.setItem(CLAVE_AUTOR, autor)
  } catch {
    // Solo hay que volver a escribir el nombre.
  }
}

// Página pública para que los amigos propongan preguntas. No usa el banco
// local: manda la propuesta a la nube y el dueño la aprueba desde el Banco.
export default function FormularioSumar() {
  return (
    <main
      style={{
        minHeight: '100dvh',
        background: COLOR.fondo,
        color: COLOR.texto,
        padding:
          'calc(env(safe-area-inset-top, 0px) + 20px) 16px calc(env(safe-area-inset-bottom, 0px) + 32px)',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ maxWidth: 520, margin: '0 auto', display: 'grid', gap: 16 }}>
        <header style={{ display: 'grid', gap: 6 }}>
          <h1 style={{ margin: 0, fontSize: 26 }}>Sumá una pregunta al Rosco</h1>
          <Texto tamano={15}>
            Elegí la letra, escribí la pista y la respuesta. El dueño del juego la revisa antes de
            usarla, así que no te preocupes si no queda perfecta.
          </Texto>
        </header>

        {nubeConfigurada() ? (
          <Formulario />
        ) : (
          <Texto tono="error" tamano={16}>
            Esta página no está conectada a la nube.
          </Texto>
        )}
      </div>
    </main>
  )
}

function Formulario() {
  const [autor, setAutor] = useState(leerAutor)
  const [letra, setLetra] = useState('A')
  const [consigna, setConsigna] = useState<Consigna>({ tipo: 'empieza', pista: '', respuesta: '' })
  const [categorias, setCategorias] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [enviadas, setEnviadas] = useState(0)

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (enviando) return

    const propuesta = { ...consigna, letra, categorias, autor }
    const invalida = validarEntrada(propuesta)
    setError(invalida)
    if (invalida) return

    setEnviando(true)
    const fallo = await enviarPropuesta(propuesta)
    setEnviando(false)

    if (fallo) {
      setError(`No se pudo mandar: ${fallo}`)
      return
    }
    guardarAutor(autor.trim())
    setEnviadas(enviadas + 1)
    setConsigna({ ...consigna, pista: '', respuesta: '' })
  }

  return (
    <form onSubmit={(event) => void enviar(event)} style={{ display: 'grid', gap: 14 }}>
      <label>
        <span style={ESTILO_ETIQUETA}>Tu nombre</span>
        <input
          type="text"
          value={autor}
          onChange={(event) => setAutor(event.target.value)}
          maxLength={MAX_LARGO_AUTOR}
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
            <option key={opcion}>{opcion}</option>
          ))}
        </select>
      </label>

      <CamposConsigna
        letra={letra}
        consigna={consigna}
        maxPista={MAX_LARGO_PISTA}
        maxRespuesta={MAX_LARGO_RESPUESTA}
        ejemplo="Ej.: Cantante de 'Like a Virgin', la reina del pop"
        onCambiar={(cambio) => setConsigna({ ...consigna, ...cambio })}
      />

      <div>
        <span style={ESTILO_ETIQUETA}>Categorías (opcional)</span>
        <SelectorCategorias
          opciones={CATEGORIAS_BASE}
          elegidas={categorias}
          onCambiar={setCategorias}
        />
      </div>

      {error && (
        <Texto role="alert" tono="error" tamano={15}>
          {error}
        </Texto>
      )}

      {enviadas > 0 && !error && (
        <Texto role="status" tono="exito" tamano={15}>
          {enviadas === 1 ? '¡Listo, la mandaste!' : `¡Listo! Ya mandaste ${enviadas}.`} Podés
          mandar otra.
        </Texto>
      )}

      <Boton
        type="submit"
        variante="claro"
        disabled={enviando}
        style={{ minHeight: 52, borderRadius: 12, fontSize: 17 }}
      >
        {enviando ? 'Mandando…' : 'Mandar pregunta'}
      </Boton>
    </form>
  )
}
