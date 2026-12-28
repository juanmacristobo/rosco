import { useState } from 'react'

import { limpiarCategorias, MAX_LARGO_CATEGORIA } from '@/app/lib/banco/categorias'
import { normalizar } from '@/app/lib/formato'
import { COLOR, ESTILO_FILA, estiloPastilla } from './estilos'

// Pastillas para elegir varias categorías.
export function SelectorCategorias({
  opciones,
  elegidas,
  onCambiar,
  permitirNueva = false,
  conteos,
}: {
  opciones: string[]
  elegidas: string[]
  onCambiar: (categorias: string[]) => void
  // Deja escribir una categoría que todavía no existe.
  permitirNueva?: boolean
  // Cuántas entradas tiene cada categoría (clave normalizada), para mostrarlo.
  conteos?: ReadonlyMap<string, number>
}) {
  const clavesElegidas = new Set(elegidas.map(normalizar))
  const clavesOpciones = new Set(opciones.map(normalizar))
  // Las recién creadas todavía no están entre las opciones: van al final.
  const creadas = elegidas.filter((elegida) => !clavesOpciones.has(normalizar(elegida)))

  function sumar(categoria: string) {
    onCambiar(limpiarCategorias([...elegidas, categoria]))
  }

  function quitar(clave: string) {
    onCambiar(elegidas.filter((elegida) => normalizar(elegida) !== clave))
  }

  return (
    <div style={ESTILO_FILA}>
      {[...opciones, ...creadas].map((categoria) => {
        const clave = normalizar(categoria)
        const activa = clavesElegidas.has(clave)
        const cantidad = conteos?.get(clave)
        return (
          <button
            key={categoria}
            type="button"
            aria-pressed={activa}
            onClick={() => (activa ? quitar(clave) : sumar(categoria))}
            style={estiloPastilla(activa)}
          >
            {categoria}
            {cantidad !== undefined && (
              <span style={{ marginLeft: 6, opacity: 0.7, fontWeight: 500 }}>{cantidad}</span>
            )}
          </button>
        )
      })}

      {permitirNueva && <NuevaCategoria onSumar={sumar} />}
    </div>
  )
}

function NuevaCategoria({ onSumar }: { onSumar: (categoria: string) => void }) {
  // null: todavía no se tocó "+ Otra".
  const [texto, setTexto] = useState<string | null>(null)

  if (texto === null) {
    return (
      <button type="button" onClick={() => setTexto('')} style={estiloPastilla(false)}>
        + Otra
      </button>
    )
  }

  function confirmar() {
    if (texto?.trim()) onSumar(texto)
    setTexto(null)
  }

  return (
    <span style={{ display: 'flex', gap: 6 }}>
      <input
        type="text"
        value={texto}
        onChange={(event) => setTexto(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          // Que no se mande el formulario que lo contiene.
          event.preventDefault()
          confirmar()
        }}
        placeholder="Nueva categoría"
        maxLength={MAX_LARGO_CATEGORIA}
        autoFocus
        style={{
          ...estiloPastilla(false),
          width: 160,
          background: COLOR.fondo,
          fontSize: 16,
          cursor: 'text',
        }}
      />
      <button type="button" onClick={confirmar} style={estiloPastilla(true)}>
        Sumar
      </button>
    </span>
  )
}
