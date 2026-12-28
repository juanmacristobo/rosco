'use client'

import { BotonFlotante } from './BotonFlotante'
import {
  ESTILO_BOTONES_JUEGO_COLUMNA,
  ESTILO_COLUMNA_SIN_CAMARA,
  POSICION_CENTRO_ABAJO_96,
  POSICION_CENTRO_ROSCO,
  POSICION_CORRECTA,
  POSICION_CORRECTA_SIN_CAMARA,
  POSICION_REINICIAR_SIN_CAMARA,
  TAMANO_CENTRO_ROSCO,
  TAMANO_CORRECTA,
  TAMANO_CORRECTA_SIN_CAMARA,
  TAMANO_EMPEZAR_TURNO,
  TAMANO_ERROR,
  TAMANO_ERROR_SIN_CAMARA,
  TAMANO_INICIAR_PARTIDA,
  TAMANO_REINICIAR,
} from './estilos'

export function BotonIniciarPartida({
  sinCamara,
  onClick,
}: {
  sinCamara: boolean
  onClick: () => void
}) {
  return (
    <BotonFlotante
      variante="pantalla"
      posicion={sinCamara ? POSICION_CENTRO_ROSCO : POSICION_CENTRO_ABAJO_96}
      tamano={sinCamara ? TAMANO_CENTRO_ROSCO : TAMANO_INICIAR_PARTIDA}
      onClick={onClick}
    >
      Iniciar partida
    </BotonFlotante>
  )
}

export function BotonesJugando({
  sinCamara,
  onError,
  onPasapalabra,
  onCorrecta,
}: {
  sinCamara: boolean
  onError: () => void
  onPasapalabra: () => void
  onCorrecta: () => void
}) {
  const tamanoError = sinCamara ? TAMANO_ERROR_SIN_CAMARA : TAMANO_ERROR

  return (
    <>
      <div style={sinCamara ? ESTILO_COLUMNA_SIN_CAMARA : ESTILO_BOTONES_JUEGO_COLUMNA}>
        <BotonFlotante variante="error" tamano={tamanoError} onClick={onError}>
          Error
        </BotonFlotante>

        <BotonFlotante
          variante="pasapalabra"
          tamano={tamanoError}
          onClick={onPasapalabra}
        >
          Pasapalabra
        </BotonFlotante>
      </div>

      <BotonFlotante
        variante="correcta"
        posicion={sinCamara ? POSICION_CORRECTA_SIN_CAMARA : POSICION_CORRECTA}
        tamano={sinCamara ? TAMANO_CORRECTA_SIN_CAMARA : TAMANO_CORRECTA}
        onClick={onCorrecta}
      >
        Correcta
      </BotonFlotante>
    </>
  )
}

export function BotonEmpezarTurno({
  sinCamara,
  nombreTurno,
  responde,
  onClick,
}: {
  sinCamara: boolean
  nombreTurno: string
  // Modo equipos: quién responde la primera letra, para enfocarlo antes.
  responde?: string | null
  onClick: () => void
}) {
  return (
    <BotonFlotante
      variante="pantalla"
      posicion={sinCamara ? POSICION_CENTRO_ROSCO : POSICION_CENTRO_ABAJO_96}
      tamano={sinCamara ? TAMANO_CENTRO_ROSCO : TAMANO_EMPEZAR_TURNO}
      onClick={onClick}
    >
      <span style={{ display: 'grid', gap: 4 }}>
        <span>Empezar turno de {nombreTurno}</span>
        {responde && (
          <span style={{ fontSize: '0.75em', color: sinCamara ? '#8a5a00' : '#ffd60a' }}>Responde: {responde}</span>
        )}
      </span>
    </BotonFlotante>
  )
}

export function BotonReiniciar({
  sinCamara,
  onClick,
}: {
  sinCamara: boolean
  onClick: () => void
}) {
  return (
    <BotonFlotante
      variante="pantalla"
      posicion={sinCamara ? POSICION_REINICIAR_SIN_CAMARA : POSICION_CENTRO_ABAJO_96}
      tamano={TAMANO_REINICIAR}
      onClick={onClick}
    >
      Reiniciar
    </BotonFlotante>
  )
}
