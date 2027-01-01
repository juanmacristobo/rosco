import { useState, type DragEvent } from 'react'

import { COLOR, ESTILO_FILA, ESTILO_TARJETA, estiloPastilla } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { contar } from '@/app/lib/formato'

type Arrastre = { id?: string; desde?: string | null }

// Se puede soltar cualquier cosa, también un texto de otra página.
function leerArrastre(texto: string): Arrastre {
  try {
    return (JSON.parse(texto) as Arrastre | null) ?? {}
  } catch {
    return {}
  }
}

// Una categoría con sus palabras de la letra. Se le pueden soltar palabras encima.
export function Columna({
  categoria,
  titulo,
  total,
  entradas,
  elegidas,
  onTocar,
  onSoltar,
  onBorrar,
}: {
  // null: las que no tienen ninguna.
  categoria: string | null
  // Sin título si es la única: todavía no hay categorías.
  titulo?: string
  // Cuántas palabras tiene entre todas las letras.
  total?: number
  entradas: EntradaBanco[]
  // null si no se están seleccionando varias.
  elegidas: ReadonlySet<string> | null
  onTocar: (entrada: EntradaBanco) => void
  onSoltar: (id: string, desde: string | null, hasta: string | null) => void
  onBorrar?: () => void
}) {
  const [encima, setEncima] = useState(false)

  function alSoltar(event: DragEvent) {
    event.preventDefault()
    setEncima(false)
    const { id, desde } = leerArrastre(event.dataTransfer.getData('text/plain'))
    if (id) onSoltar(id, desde ?? null, categoria)
  }

  return (
    <section
      aria-label={titulo ?? 'Palabras'}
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
      {titulo && (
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
      )}

      {entradas.length === 0 ? (
        <Texto tono="tenue">{titulo ? 'Arrastrá palabras acá.' : 'Todavía no hay palabras con esta letra.'}</Texto>
      ) : (
        <div style={ESTILO_FILA}>
          {entradas.map((entrada) => (
            <button
              key={entrada.id}
              type="button"
              draggable
              title={entrada.pista}
              aria-pressed={elegidas?.has(entrada.id)}
              onClick={() => onTocar(entrada)}
              onDragStart={(event) => {
                event.dataTransfer.setData('text/plain', JSON.stringify({ id: entrada.id, desde: categoria }))
                event.dataTransfer.effectAllowed = 'move'
              }}
              style={{
                ...estiloPastilla(elegidas?.has(entrada.id) ?? false),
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
