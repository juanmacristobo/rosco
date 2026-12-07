'use client'

import { BotonFlotante } from './BotonFlotante'
import {
  ESTILO_BOTONES_JUEGO_COLUMNA,
  POSICION_CENTRO_ABAJO_96,
  POSICION_CORRECTA,
  TAMANO_CORRECTA,
  TAMANO_EMPEZAR_TURNO,
  TAMANO_ERROR,
  TAMANO_INICIAR_PARTIDA,
  TAMANO_REINICIAR,
} from './estilos'

export function BotonIniciarPartida({ onClick }: { onClick: () => void }) {
  return (
    <BotonFlotante
      variante="pantalla"
      posicion={POSICION_CENTRO_ABAJO_96}
      tamano={TAMANO_INICIAR_PARTIDA}
      onClick={onClick}
    >
      Iniciar partida
    </BotonFlotante>
  )
}

export function BotonesJugando({
  onError,
  onPasapalabra,
  onCorrecta,
}: {
  onError: () => void
  onPasapalabra: () => void
  onCorrecta: () => void
}) {
  return (
    <>
      <div style={ESTILO_BOTONES_JUEGO_COLUMNA}>
        <BotonFlotante variante="error" tamano={TAMANO_ERROR} onClick={onError}>
          Error
        </BotonFlotante>

        <BotonFlotante
          variante="pasapalabra"
          tamano={TAMANO_ERROR}
          onClick={onPasapalabra}
        >
          Pasapalabra
        </BotonFlotante>
      </div>

      <BotonFlotante
        variante="correcta"
        posicion={POSICION_CORRECTA}
        tamano={TAMANO_CORRECTA}
        onClick={onCorrecta}
      >
        Correcta
      </BotonFlotante>
    </>
  )
}

export function BotonEmpezarTurno({
  nombreTurno,
  responde,
  onClick,
}: {
  nombreTurno: string
  // Modo equipos: quién responde la primera letra, para enfocarlo antes.
  responde?: string | null
  onClick: () => void
}) {
  return (
    <BotonFlotante
      variante="pantalla"
      posicion={POSICION_CENTRO_ABAJO_96}
      tamano={TAMANO_EMPEZAR_TURNO}
      onClick={onClick}
    >
      <span style={{ display: 'grid', gap: 4 }}>
        <span>Empezar turno de {nombreTurno}</span>
        {responde && (
          <span style={{ fontSize: '0.75em', color: '#ffd60a' }}>Responde: {responde}</span>
        )}
      </span>
    </BotonFlotante>
  )
}

export function BotonReiniciar({ onClick }: { onClick: () => void }) {
  return (
    <BotonFlotante
      variante="pantalla"
      posicion={POSICION_CENTRO_ABAJO_96}
      tamano={TAMANO_REINICIAR}
      onClick={onClick}
    >
      Reiniciar
    </BotonFlotante>
  )
}
