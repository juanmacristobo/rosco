import type { TipoPista } from '@/app/lib/juego/juego'
import { textoTipo } from '@/app/lib/banco/entradas'
import { estiloOpcion } from './estilos'

const TIPOS: TipoPista[] = ['empieza', 'contiene']

export function SelectorTipo({
  letra,
  tipo,
  onCambiar,
}: {
  letra: string
  tipo: TipoPista
  onCambiar: (tipo: TipoPista) => void
}) {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {TIPOS.map((opcion) => (
        <button
          key={opcion}
          type="button"
          aria-pressed={tipo === opcion}
          onClick={() => onCambiar(opcion)}
          style={estiloOpcion(tipo === opcion)}
        >
          {textoTipo(opcion, letra)}
        </button>
      ))}
    </div>
  )
}
