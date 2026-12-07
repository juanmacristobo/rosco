'use client'

import { useState, type CSSProperties } from 'react'

import { MAX_INTEGRANTES, type Equipo } from '../lib/configuracion'
import { mezclar } from '../lib/sorteo'

const COLORES = ['#0a84ff', '#ff375f']

const ESTILO_CAMPO: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  minHeight: 44,
  padding: '10px 12px',
  border: '1px solid rgba(255, 255, 255, 0.25)',
  borderRadius: 10,
  background: '#0d0d0f',
  color: '#ffffff',
  fontFamily: 'inherit',
  fontSize: 16,
}

const ESTILO_BOTON: CSSProperties = {
  minHeight: 44,
  padding: '0 14px',
  border: 'none',
  borderRadius: 10,
  background: 'rgba(255, 255, 255, 0.12)',
  color: '#f5f5f7',
  fontFamily: 'inherit',
  fontSize: 15,
  fontWeight: 700,
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
  cursor: 'pointer',
}

// Dos equipos con nombre e integrantes. Tocar un integrante lo pasa al otro
// equipo; la cruz lo saca.
export function EditorEquipos({
  equipos,
  onCambiar,
}: {
  equipos: Equipo[]
  onCambiar: (equipos: Equipo[]) => void
}) {
  const [nuevos, setNuevos] = useState(['', ''])

  function actualizar(indice: number, cambio: Partial<Equipo>) {
    onCambiar(equipos.map((equipo, posicion) => (posicion === indice ? { ...equipo, ...cambio } : equipo)))
  }

  function agregar(indice: number) {
    const nombres = nuevos[indice]
      .split(',')
      .map((nombre) => nombre.trim())
      .filter((nombre) => nombre.length > 0)
    if (nombres.length === 0) return
    const equipo = equipos[indice]
    actualizar(indice, {
      integrantes: [...equipo.integrantes, ...nombres].slice(0, MAX_INTEGRANTES),
    })
    setNuevos((actuales) => actuales.map((valor, posicion) => (posicion === indice ? '' : valor)))
  }

  function quitar(indice: number, integrante: number) {
    actualizar(indice, {
      integrantes: equipos[indice].integrantes.filter((_, posicion) => posicion !== integrante),
    })
  }

  function pasar(indice: number, integrante: number) {
    const destino = indice === 0 ? 1 : 0
    if (equipos[destino].integrantes.length >= MAX_INTEGRANTES) return
    const nombre = equipos[indice].integrantes[integrante]
    onCambiar(
      equipos.map((equipo, posicion) => {
        if (posicion === indice) {
          return { ...equipo, integrantes: equipo.integrantes.filter((_, i) => i !== integrante) }
        }
        if (posicion === destino) return { ...equipo, integrantes: [...equipo.integrantes, nombre] }
        return equipo
      })
    )
  }

  // Mezcla a todos y los reparte alternando, así quedan parejos.
  function armarAlAzar() {
    const todos = mezclar(equipos.flatMap((equipo) => equipo.integrantes))
    onCambiar(
      equipos.map((equipo, indice) => ({
        ...equipo,
        integrantes: todos.filter((_, posicion) => posicion % 2 === indice),
      }))
    )
  }

  const total = equipos.reduce((suma, equipo) => suma + equipo.integrantes.length, 0)

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <p style={{ margin: 0, color: '#c7c7cc', fontSize: 14, lineHeight: 1.4 }}>
        Cada equipo juega un rosco y responde un integrante por letra, rotando. Tocá un nombre
        para pasarlo al otro equipo. Podés agregar varios separados por coma.
      </p>

      {equipos.map((equipo, indice) => (
        <div
          key={indice}
          style={{
            display: 'grid',
            gap: 8,
            padding: 12,
            borderRadius: 10,
            border: `2px solid ${COLORES[indice]}`,
          }}
        >
          <input
            type="text"
            value={equipo.nombre}
            onChange={(event) => actualizar(indice, { nombre: event.target.value })}
            placeholder={`Nombre del equipo ${indice + 1}`}
            maxLength={40}
            aria-label={`Nombre del equipo ${indice + 1}`}
            style={{ ...ESTILO_CAMPO, fontWeight: 700 }}
          />

          {equipo.integrantes.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {equipo.integrantes.map((integrante, posicion) => (
                <span
                  key={`${integrante}-${posicion}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    borderRadius: 999,
                    background: 'rgba(255, 255, 255, 0.12)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => pasar(indice, posicion)}
                    aria-label={`Pasar a ${integrante} al otro equipo`}
                    style={{ ...ESTILO_BOTON, minHeight: 36, background: 'transparent', fontWeight: 600 }}
                  >
                    {integrante}
                  </button>
                  <button
                    type="button"
                    onClick={() => quitar(indice, posicion)}
                    aria-label={`Sacar a ${integrante}`}
                    style={{ ...ESTILO_BOTON, minHeight: 36, padding: '0 10px', background: 'transparent', color: '#ff6961' }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, color: '#ff6961', fontSize: 14 }}>Agregá al menos un integrante.</p>
          )}

          {equipo.integrantes.length < MAX_INTEGRANTES && (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                agregar(indice)
              }}
              style={{ display: 'flex', gap: 6 }}
            >
              <input
                type="text"
                value={nuevos[indice]}
                onChange={(event) =>
                  setNuevos((actuales) =>
                    actuales.map((valor, posicion) => (posicion === indice ? event.target.value : valor))
                  )
                }
                placeholder="Agregar integrante"
                aria-label={`Agregar integrante a ${equipo.nombre}`}
                style={ESTILO_CAMPO}
              />
              <button type="submit" style={ESTILO_BOTON}>
                Agregar
              </button>
            </form>
          )}
        </div>
      ))}

      <button type="button" onClick={armarAlAzar} disabled={total < 2} style={ESTILO_BOTON}>
        Armar equipos al azar
      </button>
    </div>
  )
}
