import { useState, type DragEvent } from 'react'

import { COLOR, ESTILO_FILA, ESTILO_TARJETA, estiloPastilla } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { contar } from '@/app/lib/formato'

// Una categoría con sus palabras de la letra. Se le pueden soltar palabras encima.
export function Columna({
  titulo,
  total,
  entradas,
  elegidas,
  onAlternar,
  onSoltar,
  onBorrar,
}: {
  titulo: string
  // Cuántas palabras tiene entre todas las letras.
  total?: number
  entradas: EntradaBanco[]
  elegidas: ReadonlySet<string>
  onAlternar: (id: string) => void
  onSoltar: (id: string) => void
  onBorrar?: () => void
}) {
  const [encima, setEncima] = useState(false)

  function alSoltar(event: DragEvent) {
    event.preventDefault()
    setEncima(false)
    const id = event.dataTransfer.getData('text/plain')
    if (id) onSoltar(id)
  }

  return (
    <section
      aria-label={titulo}
      onDragOver={(event) => {
        event.preventDefault()
        setEncima(true)
      }}
      onDragLeave={(event) => {
        // Pasar por arriba de una palabra no es salir de la columna.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setEncima(false)
      }}
      onDrop={alSoltar}
      style={{
        ...ESTILO_TARJETA,
        display: 'grid',
        gap: 10,
        alignContent: 'start',
        minHeight: 130,
        borderColor: encima ? COLOR.azul : COLOR.linea,
        background: encima ? COLOR.azulSuave : COLOR.tarjeta,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36 }}>
        <h2 style={{ flex: 1, margin: 0, fontSize: 17, overflowWrap: 'anywhere' }}>{titulo}</h2>
        {onBorrar && (
          <button
            type="button"
            onClick={onBorrar}
            aria-label={`Borrar la categoría ${titulo}`}
            style={{ ...estiloPastilla(false), border: 'none', color: COLOR.textoTenue }}
          >
            ✕
          </button>
        )}
      </div>

      {entradas.length === 0 ? (
        <Texto tono="tenue">Ninguna palabra con esta letra.</Texto>
      ) : (
        <div style={ESTILO_FILA}>
          {entradas.map((entrada) => (
            <button
              key={entrada.id}
              type="button"
              draggable
              title={entrada.pista}
              aria-pressed={elegidas.has(entrada.id)}
              onClick={() => onAlternar(entrada.id)}
              onDragStart={(event) => {
                event.dataTransfer.setData('text/plain', entrada.id)
                event.dataTransfer.effectAllowed = 'move'
              }}
              style={{
                ...estiloPastilla(elegidas.has(entrada.id)),
                maxWidth: '100%',
                overflowWrap: 'anywhere',
                cursor: 'grab',
              }}
            >
              {entrada.respuesta}
            </button>
          ))}
        </div>
      )}

      {total !== undefined && (
        <Texto tono="tenue" tamano={13} style={{ alignSelf: 'end' }}>
          {contar(total, 'palabra', 'palabras')} entre todas las letras
        </Texto>
      )}
    </section>
  )
}
