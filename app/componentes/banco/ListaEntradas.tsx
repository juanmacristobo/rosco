import { Boton } from '@/app/componentes/ui/Boton'
import { ESTILO_TARJETA } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { TarjetaEntrada } from './TarjetaEntrada'

// Las opciones de una letra: primero las que contienen y después las que empiezan.
export function ListaEntradas({
  letra,
  entradas,
  onEditar,
  onBorrar,
}: {
  letra: string
  entradas: EntradaBanco[]
  onEditar: (entrada: EntradaBanco) => void
  onBorrar: (entrada: EntradaBanco) => void
}) {
  if (entradas.length === 0) {
    return (
      <Texto tamano={16} style={ESTILO_TARJETA}>
        Todavía no hay entradas para la letra {letra}.
      </Texto>
    )
  }

  const ordenadas = [...entradas].sort(
    (a, b) => a.tipo.localeCompare(b.tipo) || a.respuesta.localeCompare(b.respuesta, 'es')
  )

  return (
    <ul style={{ display: 'grid', gap: 10, margin: 0, padding: 0, listStyle: 'none' }}>
      {ordenadas.map((entrada) => (
        <TarjetaEntrada key={entrada.id} entrada={entrada}>
          <Boton onClick={() => onEditar(entrada)} style={{ flex: 1 }}>
            Editar
          </Boton>
          <Boton variante="peligro" onClick={() => onBorrar(entrada)} style={{ flex: 1 }}>
            Borrar
          </Boton>
        </TarjetaEntrada>
      ))}
    </ul>
  )
}
