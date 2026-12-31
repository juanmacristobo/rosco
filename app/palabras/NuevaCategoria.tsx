import { useState, type FormEvent } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { COLOR, ESTILO_CAMPO_EN_TARJETA, ESTILO_TARJETA } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import { MAX_LARGO_CATEGORIA } from '@/app/lib/banco/categorias'

export function NuevaCategoria({
  onCrear,
}: {
  // Devuelve por qué no se pudo crear, o null si se creó.
  onCrear: (nombre: string) => string | null
}) {
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState<string | null>(null)

  function crear(event: FormEvent) {
    event.preventDefault()
    const fallo = onCrear(nombre)
    setError(fallo)
    if (!fallo) setNombre('')
  }

  return (
    <form
      onSubmit={crear}
      style={{
        ...ESTILO_TARJETA,
        display: 'grid',
        gap: 10,
        alignContent: 'start',
        border: `1px dashed ${COLOR.lineaCampo}`,
        background: 'transparent',
      }}
    >
      <input
        type="text"
        value={nombre}
        onChange={(event) => {
          setNombre(event.target.value)
          setError(null)
        }}
        aria-label="Nombre de la categoría nueva"
        placeholder="Categoría nueva"
        maxLength={MAX_LARGO_CATEGORIA}
        style={ESTILO_CAMPO_EN_TARJETA}
      />
      <Boton type="submit">Crear categoría</Boton>
      {error && (
        <Texto role="alert" tono="error">
          {error}
        </Texto>
      )}
    </form>
  )
}
