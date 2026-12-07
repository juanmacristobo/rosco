'use client'

import { useState, type CSSProperties } from 'react'

import { limpiarCategorias, normalizar } from '../lib/banco'

function estiloChip(activa: boolean): CSSProperties {
  return {
    minHeight: 36,
    padding: '0 12px',
    border: activa ? '2px solid #0a84ff' : '1px solid rgba(255, 255, 255, 0.25)',
    borderRadius: 999,
    background: activa ? 'rgba(10, 132, 255, 0.25)' : 'transparent',
    color: '#ffffff',
    fontFamily: 'inherit',
    fontSize: 15,
    fontWeight: activa ? 700 : 500,
    touchAction: 'manipulation',
    WebkitTapHighlightColor: 'transparent',
    cursor: 'pointer',
  }
}

// Chips para elegir varias categorías. Con permitirNueva se puede escribir una
// categoría que todavía no existe.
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
  permitirNueva?: boolean
  // Si se pasa, cada chip muestra cuántas entradas tiene.
  conteos?: ReadonlyMap<string, number>
}) {
  const [nueva, setNueva] = useState('')
  const [escribiendo, setEscribiendo] = useState(false)
  const claves = new Set(elegidas.map(normalizar))
  // Las elegidas que no están entre las opciones (recién creadas) se suman al final.
  const clavesOpciones = new Set(opciones.map(normalizar))
  const todas = [
    ...opciones,
    ...elegidas.filter((elegida) => !clavesOpciones.has(normalizar(elegida))),
  ]

  function alternar(categoria: string) {
    const clave = normalizar(categoria)
    onCambiar(
      claves.has(clave)
        ? elegidas.filter((elegida) => normalizar(elegida) !== clave)
        : limpiarCategorias([...elegidas, categoria])
    )
  }

  function agregarNueva() {
    const texto = nueva.trim()
    if (texto) onCambiar(limpiarCategorias([...elegidas, texto]))
    setNueva('')
    setEscribiendo(false)
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {todas.map((categoria) => {
        const activa = claves.has(normalizar(categoria))
        const cantidad = conteos?.get(normalizar(categoria))
        return (
          <button
            key={categoria}
            type="button"
            aria-pressed={activa}
            onClick={() => alternar(categoria)}
            style={estiloChip(activa)}
          >
            {categoria}
            {cantidad !== undefined && (
              <span style={{ marginLeft: 6, opacity: 0.7, fontWeight: 500 }}>{cantidad}</span>
            )}
          </button>
        )
      })}

      {permitirNueva &&
        (escribiendo ? (
          <span style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              value={nueva}
              onChange={(event) => setNueva(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  agregarNueva()
                }
              }}
              placeholder="Nueva categoría"
              maxLength={30}
              autoFocus
              style={{
                minHeight: 36,
                width: 160,
                padding: '0 12px',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                borderRadius: 999,
                background: '#0d0d0f',
                color: '#fff',
                fontFamily: 'inherit',
                fontSize: 16,
              }}
            />
            <button type="button" onClick={agregarNueva} style={estiloChip(true)}>
              Sumar
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setEscribiendo(true)} style={estiloChip(false)}>
            + Otra
          </button>
        ))}
    </div>
  )
}
