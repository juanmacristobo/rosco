'use client'

import { BotonFlotante } from './BotonFlotante'
import {
  ESTILO_PANTALLA_INICIO,
  TAMANO_EMPEZAR,
} from './estilos'

export function PantallaInicio({
  iniciando,
  onEmpezar,
  onAbrirBanco,
  onAbrirPreparacion,
  onRetomar,
  onPartidaRapida,
  nombresRapida,
  aviso,
}: {
  iniciando: boolean
  onEmpezar: () => void
  onAbrirBanco: () => void
  onAbrirPreparacion: () => void
  // Solo si quedó una partida a medias.
  onRetomar?: () => void
  // Solo si ya se preparó una partida antes en este dispositivo.
  onPartidaRapida?: () => void
  nombresRapida?: string[]
  aviso?: string | null
}) {
  return (
    <div style={ESTILO_PANTALLA_INICIO}>
      {onRetomar && (
        <BotonFlotante
          variante="nativo"
          onClick={onRetomar}
          disabled={iniciando}
          estilo={{ background: '#ff9f0a', color: '#111' }}
        >
          Retomar partida
        </BotonFlotante>
      )}

      {onPartidaRapida && (
        <BotonFlotante
          variante="nativo"
          tamano={TAMANO_EMPEZAR}
          onClick={onPartidaRapida}
          disabled={iniciando}
          estilo={{ width: 'auto', minWidth: 260, padding: '0 24px', background: '#30d158', color: '#111' }}
        >
          {iniciando ? 'Abriendo…' : 'Partida rápida'}
        </BotonFlotante>
      )}

      {onPartidaRapida && nombresRapida && nombresRapida.length > 0 && (
        <p style={{ margin: 0, maxWidth: 420, textAlign: 'center', color: '#c7c7cc', fontSize: 14, lineHeight: 1.4 }}>
          {nombresRapida.join(', ')}
        </p>
      )}

      {aviso && (
        <p role="alert" style={{ margin: 0, maxWidth: 420, textAlign: 'center', color: '#ff6961', fontSize: 15, lineHeight: 1.4 }}>
          {aviso}
        </p>
      )}

      <BotonFlotante
        variante="nativo"
        tamano={TAMANO_EMPEZAR}
        onClick={onEmpezar}
        disabled={iniciando}
      >
        {iniciando ? 'Abriendo…' : 'Empezar'}
      </BotonFlotante>

      <BotonFlotante
        variante="banco"
        onClick={onAbrirBanco}
        disabled={iniciando}
      >
        Banco de palabras
      </BotonFlotante>

      <BotonFlotante
        variante="banco"
        onClick={onAbrirPreparacion}
        disabled={iniciando}
      >
        Preparar partida
      </BotonFlotante>
    </div>
  )
}
