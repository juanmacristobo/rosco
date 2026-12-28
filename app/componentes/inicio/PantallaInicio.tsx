import type { CSSProperties } from 'react'

import { BotonFlotante } from '@/app/componentes/ui/BotonFlotante'
import { COLOR, TOQUE } from '@/app/componentes/ui/estilos'
import { Texto } from '@/app/componentes/ui/Texto'

const MODOS = [
  { nombre: 'Grabar con cámara', sinCamara: false },
  { nombre: 'Jugar sin cámara', sinCamara: true },
]

function estiloModo(elegido: boolean): CSSProperties {
  return {
    ...TOQUE,
    minHeight: 40,
    padding: '0 16px',
    border: 'none',
    borderRadius: 9,
    background: elegido ? COLOR.texto : 'transparent',
    color: elegido ? COLOR.textoSobreClaro : COLOR.texto,
    fontFamily: 'inherit',
    fontSize: 15,
    fontWeight: 700,
  }
}

const ESTILO_AVISO: CSSProperties = { maxWidth: 420, textAlign: 'center' }

export function PantallaInicio({
  iniciando,
  sinCamara,
  onSinCamara,
  onEmpezar,
  onAbrirBanco,
  onAbrirPreparacion,
  onRetomar,
  partidaRapida,
}: {
  // Se está abriendo la cámara.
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
  partidaRapida?: { detalle: string; aviso: string | null; onJugar: () => void }
}) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 16,
        boxSizing: 'border-box',
      }}
    >
      <div
        role="group"
        aria-label="Modo de juego"
        style={{ display: 'flex', gap: 4, padding: 4, borderRadius: 12, background: COLOR.relleno }}
      >
        {MODOS.map((modo) => (
          <button
            key={modo.nombre}
            type="button"
            aria-pressed={modo.sinCamara === sinCamara}
            disabled={iniciando}
            onClick={() => onSinCamara(modo.sinCamara)}
            style={estiloModo(modo.sinCamara === sinCamara)}
          >
            {modo.nombre}
          </button>
        ))}
      </div>

      {onRetomar && (
        <BotonFlotante
          variante="nativo"
          onClick={onRetomar}
          disabled={iniciando}
          style={{ background: COLOR.naranja, color: COLOR.textoSobreClaro }}
        >
          Retomar partida
        </BotonFlotante>
      )}

      <BotonFlotante
        variante="nativo"
        onClick={onEmpezar}
        disabled={iniciando}
        style={{ width: 200, height: 70, fontSize: 24 }}
      >
        {iniciando ? 'Abriendo…' : 'Empezar'}
      </BotonFlotante>

      {partidaRapida && (
        <>
          <BotonFlotante variante="opcion" onClick={partidaRapida.onJugar} disabled={iniciando}>
            Partida rápida
          </BotonFlotante>
          <Texto style={ESTILO_AVISO}>{partidaRapida.detalle}</Texto>
          {partidaRapida.aviso && (
            <Texto role="alert" tono="error" tamano={15} style={ESTILO_AVISO}>
              {partidaRapida.aviso}
            </Texto>
          )}
        </>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
        <BotonFlotante variante="opcion" onClick={onAbrirBanco} disabled={iniciando}>
          Banco de palabras
        </BotonFlotante>
        <BotonFlotante variante="opcion" onClick={onAbrirPreparacion} disabled={iniciando}>
          Preparar partida
        </BotonFlotante>
      </div>
    </div>
  )
}
