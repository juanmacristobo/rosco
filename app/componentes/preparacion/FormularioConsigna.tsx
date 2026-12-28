import { useState } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { CamposConsigna, type Consigna } from '@/app/componentes/ui/CamposConsigna'
import { ESTILO_FILA } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'
import type { LetraRosco } from '@/app/lib/juego/juego'

// Reemplaza una consigna sorteada por una propia.
export function FormularioConsigna({
  consigna,
  nombreJugador,
  esPropia,
  onGuardar,
  onRestaurar,
  onCancelar,
}: {
  consigna: LetraRosco
  nombreJugador: string
  esPropia: boolean
  // Devuelve por qué no se pudo guardar, o null.
  onGuardar: (consigna: LetraRosco, guardarEnBanco: boolean) => Promise<string | null>
  onRestaurar: () => void
  onCancelar: () => void
}) {
  const [campos, setCampos] = useState<Consigna>(consigna)
  const [guardarEnBanco, setGuardarEnBanco] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { letra } = consigna

  async function guardar() {
    if (guardando) return
    setGuardando(true)
    const nueva: LetraRosco = {
      letra,
      tipo: campos.tipo,
      pista: campos.pista.trim(),
      respuesta: campos.respuesta.trim(),
      estado: 'pendiente',
    }
    setError(await onGuardar(nueva, guardarEnBanco))
    setGuardando(false)
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void guardar()
      }}
      style={{
        display: 'grid',
        gap: 10,
        padding: 12,
        border: '1px solid rgba(255, 159, 10, 0.6)',
        borderRadius: 10,
      }}
    >
      <h3 style={{ margin: 0, fontSize: 16 }}>
        Consigna propia: letra {letra} de {nombreJugador}
      </h3>

      <CamposConsigna
        letra={letra}
        consigna={campos}
        onCambiar={(cambio) => {
          setCampos({ ...campos, ...cambio })
          setError(null)
        }}
      />

      <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontSize: 15 }}>
        <input
          type="checkbox"
          checked={guardarEnBanco}
          onChange={(event) => {
            setGuardarEnBanco(event.target.checked)
            setError(null)
          }}
          style={{ width: 22, height: 22 }}
        />
        Guardar también en el banco
      </label>

      {error && (
        <Texto role="alert" tono="error" tamano={15}>
          {error}
        </Texto>
      )}

      <div style={ESTILO_FILA}>
        <Boton type="submit" variante="claro" disabled={guardando} style={{ flex: '1 1 120px' }}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </Boton>
        <Boton onClick={onCancelar} style={{ flex: '1 1 120px' }}>
          Cancelar
        </Boton>
        {esPropia && (
          <Boton variante="peligro" onClick={onRestaurar} style={{ flex: '1 1 100%' }}>
            Restaurar original
          </Boton>
        )}
      </div>
    </form>
  )
}
