import { useState, type FormEvent } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { CamposConsigna } from '@/app/componentes/ui/CamposConsigna'
import { ESTILO_ETIQUETA, ESTILO_TARJETA } from '@/app/componentes/ui/estilos'
import { SelectorCategorias } from '@/app/componentes/ui/SelectorCategorias'
import { Texto } from '@/app/componentes/ui/Texto'
import { categoriasDe } from '@/app/lib/banco/categorias'
import { validarEntrada, type EntradaNueva } from '@/app/lib/banco/entradas'

export type Borrador = {
  // Solo si se edita una entrada que ya existe.
  id?: string
  // Solo si viene de un amigo: la propuesta se borra al guardarla.
  propuestaId?: string
  datos: EntradaNueva
}

function tituloDe({ id, propuestaId, datos: { letra } }: Borrador): string {
  if (propuestaId) return `Pregunta de un amigo para la letra ${letra}`
  return id ? `Editar opción de la letra ${letra}` : `Nueva opción para la letra ${letra}`
}

export function FormularioEntrada({
  borrador,
  categorias,
  onGuardar,
  onCancelar,
}: {
  borrador: Borrador
  categorias: string[]
  // Devuelve qué falló, o null si se guardó.
  onGuardar: (datos: EntradaNueva) => Promise<string | null>
  onCancelar: () => void
}) {
  const [datos, setDatos] = useState(borrador.datos)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  function cambiar(cambio: Partial<EntradaNueva>) {
    setDatos((actuales) => ({ ...actuales, ...cambio }))
  }

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (guardando) return

    const invalida = validarEntrada(datos)
    if (invalida) {
      setError(invalida)
      return
    }
    setGuardando(true)
    setError(await onGuardar(datos))
    setGuardando(false)
  }

  return (
    <form
      onSubmit={(event) => void guardar(event)}
      style={{ ...ESTILO_TARJETA, display: 'grid', gap: 10 }}
    >
      <h2 style={{ margin: 0, fontSize: 18 }}>{tituloDe(borrador)}</h2>

      <CamposConsigna letra={datos.letra} consigna={datos} onCambiar={cambiar} />

      <div>
        <span style={ESTILO_ETIQUETA}>Categorías</span>
        <SelectorCategorias
          opciones={categorias}
          elegidas={categoriasDe(datos)}
          onCambiar={(elegidas) => cambiar({ categorias: elegidas })}
          permitirNueva
        />
      </div>

      {error && (
        <Texto role="alert" tono="error" tamano={15}>
          {error}
        </Texto>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <Boton type="submit" variante="claro" disabled={guardando} style={{ flex: 1 }}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </Boton>
        <Boton onClick={onCancelar} style={{ flex: 1 }}>
          Cancelar
        </Boton>
      </div>
    </form>
  )
}
