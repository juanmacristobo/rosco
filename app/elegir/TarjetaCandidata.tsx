import { useState } from 'react'

import { Boton } from '@/app/componentes/ui/Boton'
import { COLOR, ESTILO_CAMPO_EN_TARJETA, ESTILO_ETIQUETA } from '@/app/componentes/ui/estilos'
import { Tarjeta } from '@/app/componentes/ui/Tarjeta'
import { Texto } from '@/app/componentes/ui/Texto'
import type { Candidata } from '@/app/lib/banco/candidatas'
import { textoTipo } from '@/app/lib/banco/entradas'

const ESTILO_DECISION = { flex: 1, minHeight: 64, fontSize: 20 }

// Una pregunta para decidir. La pista se puede cambiar antes de aprobarla.
export function TarjetaCandidata({
  candidata,
  ocupado,
  onAprobar,
  onRechazar,
}: {
  candidata: Candidata
  ocupado: boolean
  // Devuelve qué falló, o null si se guardó.
  onAprobar: (pista: string) => Promise<string | null>
  onRechazar: () => void
}) {
  const [pista, setPista] = useState(candidata.pista)
  const [error, setError] = useState<string | null>(null)

  return (
    <Tarjeta>
      <Texto tamano={15}>{textoTipo(candidata.tipo, candidata.letra)}</Texto>
      <h2 style={{ margin: 0, fontSize: 32, overflowWrap: 'anywhere' }}>{candidata.respuesta}</h2>
      {candidata.delPrograma && (
        <Texto style={{ color: COLOR.naranja }}>Esta palabra salió en el Pasapalabra de Iván de Pineda</Texto>
      )}

      <label>
        <span style={ESTILO_ETIQUETA}>Pista (tocala para cambiarla)</span>
        <textarea
          value={pista}
          onChange={(event) => setPista(event.target.value)}
          rows={4}
          autoComplete="off"
          style={{ ...ESTILO_CAMPO_EN_TARJETA, fontSize: 18, resize: 'vertical' }}
        />
      </label>

      {error && (
        <Texto role="alert" tono="error" tamano={15}>
          {error}
        </Texto>
      )}

      <div style={{ display: 'flex', gap: 10 }}>
        <Boton variante="peligro" disabled={ocupado} onClick={onRechazar} style={ESTILO_DECISION}>
          ✗ No
        </Boton>
        <Boton
          disabled={ocupado}
          onClick={() => void onAprobar(pista).then(setError)}
          style={{ ...ESTILO_DECISION, background: COLOR.verde, color: COLOR.textoSobreClaro }}
        >
          ✓ Sí
        </Boton>
      </div>
    </Tarjeta>
  )
}
