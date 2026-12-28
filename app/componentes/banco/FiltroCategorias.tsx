import { COLOR, ESTILO_ETIQUETA } from '@/app/componentes/ui/estilos'
import { SelectorCategorias } from '@/app/componentes/ui/SelectorCategorias'
import { categoriasDe, listarCategorias } from '@/app/lib/banco/categorias'
import type { EntradaBanco } from '@/app/lib/banco/entradas'
import { contar, normalizar } from '@/app/lib/formato'

function contarPorCategoria(entradas: EntradaBanco[]): Map<string, number> {
  const conteos = new Map<string, number>()
  for (const clave of entradas.flatMap(categoriasDe).map(normalizar)) {
    conteos.set(clave, (conteos.get(clave) ?? 0) + 1)
  }
  return conteos
}

export function FiltroCategorias({
  entradas,
  elegidas,
  onCambiar,
}: {
  entradas: EntradaBanco[]
  // Vacío: se muestran todas.
  elegidas: string[]
  onCambiar: (categorias: string[]) => void
}) {
  const sinCategoria = entradas.filter((entrada) => categoriasDe(entrada).length === 0).length

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <span style={{ ...ESTILO_ETIQUETA, marginBottom: 0 }}>
        Filtrar por categoría{elegidas.length === 0 && ' (mostrando todas)'}
      </span>
      <SelectorCategorias
        opciones={listarCategorias(entradas)}
        elegidas={elegidas}
        onCambiar={onCambiar}
        conteos={contarPorCategoria(entradas)}
      />
      {sinCategoria > 0 && (
        <span style={{ color: COLOR.textoTenue, fontSize: 13 }}>
          {contar(sinCategoria, 'entrada no tiene', 'entradas no tienen')} categoría.
        </span>
      )}
    </div>
  )
}
