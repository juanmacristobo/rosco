import { Boton } from '@/app/componentes/ui/Boton'
import { COLOR, ESTILO_FILA, estiloPastilla } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import { tieneCategoria } from '@/app/lib/banco/categorias'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { contar } from '@/app/lib/formato'

// Queda fija abajo mientras se seleccionan varias palabras, para ponerles o sacarles
// una categoría a todas juntas.
export function BarraSeleccion({
  seleccion,
  categorias,
  onAlternar,
  onListo,
}: {
  seleccion: EntradaBanco[]
  categorias: string[]
  // Pone o saca la categoría en las elegidas.
  onAlternar: (categoria: string) => void
  onListo: () => void
}) {
  const laTienenTodas = (categoria: string) =>
    seleccion.length > 0 && seleccion.every((entrada) => tieneCategoria(entrada, categoria))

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
        {contar(seleccion.length, 'palabra elegida', 'palabras elegidas')}
      </Texto>
      {categorias.length > 0 && (
        <div style={{ ...ESTILO_FILA, alignItems: 'center' }}>
          <span style={{ color: COLOR.textoSuave, fontSize: 15 }}>Ponerles:</span>
          {categorias.map((categoria) => (
            <button
              key={categoria}
              type="button"
              disabled={seleccion.length === 0}
              aria-pressed={laTienenTodas(categoria)}
              onClick={() => onAlternar(categoria)}
              style={{
                ...estiloPastilla(laTienenTodas(categoria)),
                opacity: seleccion.length === 0 ? 0.5 : 1,
              }}
            >
              {categoria}
            </button>
          ))}
        </div>
      )}
      <Boton onClick={onListo}>Listo</Boton>
    </div>
  )
}
