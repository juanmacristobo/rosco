import { Boton } from '@/app/componentes/ui/Boton'
import { COLOR } from '@/app/componentes/ui/estilos'
import { Tarjeta } from '@/app/componentes/ui/Tarjeta'
import { Texto } from '@/app/componentes/ui/Texto'
import type { ControlSorteo, ErrorSorteo } from '@/app/hooks/useSorteo'
import { contar } from '@/app/lib/formato'
import { VistaPrevia } from './VistaPrevia'

export function SeccionRoscos({
  control,
  participantes,
  enEquipos,
  onSortear,
  onAbrirBanco,
}: {
  control: ControlSorteo
  participantes: string[]
  enEquipos: boolean
  onSortear: () => void
  onAbrirBanco: () => void
}) {
  const { sorteo, error, sorteando } = control

  return (
    <Tarjeta titulo="Roscos">
      {sorteo && sorteo.completadas.length > 0 && (
        <Texto style={{ color: COLOR.naranja }}>
          No alcanzó con las categorías elegidas en {sorteo.completadas.join(', ')}: ahí hay
          preguntas de otras categorías.
        </Texto>
      )}

      {error && (
        <>
          <DetalleError error={error} cantidad={participantes.length} />
          <Boton variante="claro" onClick={onAbrirBanco}>
            Ir al banco de palabras
          </Boton>
        </>
      )}

      <Boton variante="claro" onClick={onSortear} disabled={sorteando}>
        {sorteando ? 'Sorteando…' : sorteo ? 'Volver a sortear' : 'Sortear roscos'}
      </Boton>

      {!sorteo && !error && (
        <Texto>
          Se reparte una respuesta distinta por letra a cada {enEquipos ? 'equipo' : 'jugador'}.
        </Texto>
      )}

      {sorteo && (
        <VistaPrevia roscos={sorteo.roscos} participantes={participantes} control={control} />
      )}
    </Tarjeta>
  )
}

function DetalleError({ error, cantidad }: { error: ErrorSorteo; cantidad: number }) {
  const opciones = (total: number) => contar(total, 'opción', 'opciones')

  return (
    <>
      <Texto
        tamano={15}
        style={{
          padding: '10px 14px',
          borderRadius: 10,
          background: 'rgba(214, 40, 57, 0.9)',
          color: '#fff',
        }}
      >
        {error.tipo === 'vacio'
          ? 'El banco de palabras está vacío. Cargá opciones antes de sortear.'
          : `No alcanzan las opciones para sortear. Se necesitan ${opciones(cantidad)} por letra:`}
      </Texto>

      {error.tipo === 'faltantes' && (
        <ul style={{ margin: 0, paddingLeft: 20, color: '#ffb3b3', fontSize: 15, lineHeight: 1.5 }}>
          {error.faltantes.map(({ letra, disponibles }) => (
            <li key={letra}>
              {letra}: {opciones(disponibles)} (se necesitan {cantidad})
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
