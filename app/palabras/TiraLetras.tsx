import { COLOR, estiloOpcion } from '@/app/componentes/ui/estilos'
import { categoriasDe } from '@/app/lib/banco/categorias'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { ALFABETO } from '@/app/lib/config'
import { contar } from '@/app/lib/formato'

// Las letras con cuántas palabras tienen. En verde, las que ya están todas en
// alguna categoría.
export function TiraLetras({
  entradas,
  conCategorias,
  elegida,
  onElegir,
}: {
  entradas: EntradaBanco[]
  conCategorias: boolean
  elegida: string
  onElegir: (letra: string) => void
}) {
  return (
    <nav
      aria-label="Letras"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))',
        gap: 6,
      }}
    >
      {ALFABETO.map((letra) => {
        const deLaLetra = entradas.filter((entrada) => entrada.letra === letra)
        const lista =
          conCategorias &&
          deLaLetra.length > 0 &&
          deLaLetra.every((entrada) => categoriasDe(entrada).length > 0)
        return (
          <button
            key={letra}
            type="button"
            aria-pressed={letra === elegida}
            aria-label={`Letra ${letra}, ${contar(deLaLetra.length, 'palabra', 'palabras')}${lista ? ', todas acomodadas' : ''}`}
            onClick={() => onElegir(letra)}
            style={{
              ...estiloOpcion(letra === elegida),
              display: 'grid',
              placeItems: 'center',
              minHeight: 50,
              padding: '4px 0',
              color: lista ? COLOR.verde : COLOR.texto,
            }}
          >
            <span style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1 }}>{letra}</span>
            <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.8 }}>{deLaLetra.length}</span>
          </button>
        )
      })}
    </nav>
  )
}
