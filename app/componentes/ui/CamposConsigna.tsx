import type { TipoPista } from '@/app/lib/juego/juego'
import { ESTILO_CAMPO, ESTILO_ETIQUETA } from './estilos'
import { SelectorTipo } from './SelectorTipo'

export type Consigna = {
  tipo: TipoPista
  pista: string
  respuesta: string
}

// Los campos que comparten los tres formularios de preguntas: el del Banco, el de
// consigna propia y el de /sumar.
export function CamposConsigna({
  letra,
  consigna,
  maxPista,
  maxRespuesta,
  ejemplo,
  onCambiar,
}: {
  letra: string
  consigna: Consigna
  maxPista?: number
  maxRespuesta?: number
  ejemplo?: string
  onCambiar: (cambio: Partial<Consigna>) => void
}) {
  return (
    <>
      <div>
        <span style={ESTILO_ETIQUETA}>Tipo</span>
        <SelectorTipo letra={letra} tipo={consigna.tipo} onCambiar={(tipo) => onCambiar({ tipo })} />
      </div>

      <label>
        <span style={ESTILO_ETIQUETA}>Pista</span>
        <textarea
          value={consigna.pista}
          onChange={(event) => onCambiar({ pista: event.target.value })}
          rows={2}
          maxLength={maxPista}
          placeholder={ejemplo}
          autoComplete="off"
          style={{ ...ESTILO_CAMPO, resize: 'vertical' }}
        />
      </label>

      <label>
        <span style={ESTILO_ETIQUETA}>Respuesta</span>
        <input
          type="text"
          value={consigna.respuesta}
          onChange={(event) => onCambiar({ respuesta: event.target.value })}
          maxLength={maxRespuesta}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          style={ESTILO_CAMPO}
        />
      </label>
    </>
  )
}
