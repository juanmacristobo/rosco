import { Boton } from '@/app/componentes/ui/Boton'
import { COLOR, ESTILO_FILA, estiloPastilla } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import { tieneCategoria } from '@/app/lib/banco/categorias'
import type { EntradaBanco } from '@/app/lib/banco/entradas'

// Queda fija abajo mientras hay palabras elegidas, para ver la pista, editarlas y ponerles o
// sacarles categorías.
export function BarraSeleccion({
  seleccion,
  categorias,
  onAlternar,
  onEditar,
  onBorrar,
  onCancelar,
}: {
  seleccion: EntradaBanco[]
  categorias: string[]
  // Pone o saca la categoría en las elegidas.
  onAlternar: (categoria: string) => void
  onEditar: (entrada: EntradaBanco) => void
  onBorrar: (entrada: EntradaBanco) => void
  onCancelar: () => void
}) {
  const [primera] = seleccion
  const laTienenTodas = (categoria: string) =>
    seleccion.every((entrada) => tieneCategoria(entrada, categoria))

  return (
    <div
      role="region"
      aria-label="Palabras elegidas"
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
      {categorias.length > 0 && (
        <div style={{ ...ESTILO_FILA, alignItems: 'center' }}>
          <span style={{ color: COLOR.textoSuave, fontSize: 15 }}>Categorías:</span>
          {categorias.map((categoria) => (
            <button
              key={categoria}
              type="button"
              aria-pressed={laTienenTodas(categoria)}
              onClick={() => onAlternar(categoria)}
              style={estiloPastilla(laTienenTodas(categoria))}
            >
              {categoria}
            </button>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        {seleccion.length === 1 && (
          <>
            <Boton onClick={() => onEditar(primera)} style={{ flex: 1 }}>
              Editar
            </Boton>
            <Boton variante="peligro" onClick={() => onBorrar(primera)} style={{ flex: 1 }}>
              Borrar
            </Boton>
          </>
        )}
        <Boton onClick={onCancelar} style={{ flex: 1 }}>
          Cerrar
        </Boton>
      </div>
    </div>
  )
}
