'use client'

import type { CSSProperties } from 'react'

import { BotonFlotante } from './BotonFlotante'
import {
  ESTILO_PANTALLA_INICIO,
  TAMANO_EMPEZAR,
} from './estilos'

const ESTILO_SELECTOR: CSSProperties = {
  display: 'flex',
  gap: 4,
  padding: 4,
  borderRadius: 12,
  background: 'rgba(255, 255, 255, 0.12)',
}

function estiloOpcion(elegida: boolean): CSSProperties {
  return {
    minHeight: 40,
    padding: '0 16px',
    border: 'none',
    borderRadius: 9,
    background: elegida ? '#f5f5f7' : 'transparent',
    color: elegida ? '#111' : '#f5f5f7',
    fontFamily: 'inherit',
    fontSize: 15,
    fontWeight: 700,
    touchAction: 'manipulation',
    WebkitTapHighlightColor: 'transparent',
  }
}

export function PantallaInicio({
  iniciando,
  sinCamara,
  onSinCamara,
  onEmpezar,
  onAbrirBanco,
  onAbrirPreparacion,
  onRetomar,
  onPartidaRapida,
  detalleRapida,
  aviso,
}: {
  iniciando: boolean
  // Vale para Empezar, Partida rápida y Retomar partida.
  sinCamara: boolean
  onSinCamara: (sinCamara: boolean) => void
  onEmpezar: () => void
  onAbrirBanco: () => void
  onAbrirPreparacion: () => void
  // Solo si quedó una partida a medias.
  onRetomar?: () => void
  // Solo si ya se preparó una partida antes en este dispositivo.
  onPartidaRapida?: () => void
  detalleRapida?: string
  aviso?: string | null
}) {
  return (
    <div style={ESTILO_PANTALLA_INICIO}>
      <div role="group" aria-label="Modo de juego" style={ESTILO_SELECTOR}>
        <button
          type="button"
          aria-pressed={!sinCamara}
          disabled={iniciando}
          onClick={() => onSinCamara(false)}
          style={estiloOpcion(!sinCamara)}
        >
          Grabar con cámara
        </button>
        <button
          type="button"
          aria-pressed={sinCamara}
          disabled={iniciando}
          onClick={() => onSinCamara(true)}
          style={estiloOpcion(sinCamara)}
        >
          Jugar sin cámara
        </button>
      </div>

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

      <BotonFlotante
        variante="nativo"
        tamano={TAMANO_EMPEZAR}
        onClick={onEmpezar}
        disabled={iniciando}
      >
        {iniciando ? 'Abriendo…' : 'Empezar'}
      </BotonFlotante>

      {onPartidaRapida && (
        <BotonFlotante
          variante="banco"
          onClick={onPartidaRapida}
          disabled={iniciando}
        >
          Partida rápida
        </BotonFlotante>
      )}

      {onPartidaRapida && detalleRapida && (
        <p style={{ margin: 0, maxWidth: 420, textAlign: 'center', color: '#c7c7cc', fontSize: 14, lineHeight: 1.4 }}>
          {detalleRapida}
        </p>
      )}

      {aviso && (
        <p role="alert" style={{ margin: 0, maxWidth: 420, textAlign: 'center', color: '#ff6961', fontSize: 15, lineHeight: 1.4 }}>
          {aviso}
        </p>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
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
    </div>
  )
}
