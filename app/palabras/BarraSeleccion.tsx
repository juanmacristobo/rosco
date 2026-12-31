import { COLOR, ESTILO_FILA, estiloPastilla } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import type { EntradaBanco } from '@/app/lib/banco/entradas'

// Queda fija abajo mientras hay palabras elegidas, para moverlas sin arrastrar.
export function BarraSeleccion({
  seleccion,
  categorias,
  onMover,
  onCancelar,
}: {
  seleccion: EntradaBanco[]
  categorias: string[]
  onMover: (categoria: string | null) => void
  onCancelar: () => void
}) {
  const [primera] = seleccion

  return (
    <div
      role="region"
      aria-label="Mover palabras"
      style={{
        position: 'sticky',
        bottom: 12,
        display: 'grid',
        gap: 10,
        maxHeight: '50dvh',
        overflowY: 'auto',
        padding: 14,
        border: `1px solid ${COLOR.azul}`,
        borderRadius: 12,
        background: COLOR.tarjeta,
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6)',
      }}
    >
      <Texto tono="normal" tamano={15}>
        {seleccion.length === 1 ? (
          <>
            <strong>{primera.respuesta}</strong>: {primera.pista}
          </>
        ) : (
          `${seleccion.length} palabras elegidas`
        )}
      </Texto>
      <div style={{ ...ESTILO_FILA, alignItems: 'center' }}>
        <span style={{ color: COLOR.textoSuave, fontSize: 15 }}>Mover a:</span>
        {categorias.map((categoria) => (
          <button
            key={categoria}
            type="button"
            onClick={() => onMover(categoria)}
            style={estiloPastilla(true)}
          >
            {categoria}
          </button>
        ))}
        <button type="button" onClick={() => onMover(null)} style={estiloPastilla(false)}>
          Sin categoría
        </button>
        <button
          type="button"
          onClick={onCancelar}
          style={{ ...estiloPastilla(false), marginLeft: 'auto', border: 'none' }}
        >
          Cancelar
        </button>
      </div>
    </div>
  )
}
