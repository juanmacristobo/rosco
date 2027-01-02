import type { CSSProperties, ReactNode } from 'react'

import { BotonFlotante } from '@/app/componentes/ui/BotonFlotante'
import {
  jugadorEnTurno,
  quienResponde,
  type AccionJuego,
  type Juego,
} from '@/app/lib/juego/juego'
import type { EstadoCompu } from '@/app/lib/nube/canalTV'
import { TEXTO_COMPU } from './textos'
import { POSICIONES_CON_CAMARA, POSICIONES_SIN_CAMARA } from './posiciones'

const ESTILO_FINAL: CSSProperties = {
  minHeight: 64,
  padding: '0 24px',
  fontSize: 21,
  whiteSpace: 'nowrap',
}

// Los botones que hacen avanzar la partida, según la fase.
export function ControlesDeFase({
  juego,
  sinCamara,
  // La grabación todavía se está cerrando: no se puede empezar otra partida.
  grabando,
  // Tapa el botón de iniciar: el teléfono está en vertical.
  ocultarIniciar,
  compu,
  opciones,
  onRevancha,
  onRepasar,
  dispatch,
}: {
  juego: Juego
  sinCamara: boolean
  grabando: boolean
  ocultarIniciar: boolean
  // La computadora que graba, si hay una: se avisa antes de empezar cada turno.
  compu: EstadoCompu | null
  // Lo que se puede hacer antes de iniciar.
  opciones: ReactNode
  onRevancha: () => void
  onRepasar: () => void
  dispatch: (accion: AccionJuego) => void
}) {
  const posiciones = sinCamara ? POSICIONES_SIN_CAMARA : POSICIONES_CON_CAMARA
  const avanzar = (
    tipo: 'INICIAR' | 'SIGUIENTE_TURNO' | 'ERROR' | 'PASAPALABRA' | 'CORRECTA'
  ) => dispatch({ tipo, ahora: performance.now() })

  const avisoCompu = compu && (
    <span style={{ fontSize: 12, fontWeight: 600, color: compu === 'lista' ? '#0b6b2b' : '#8a5a00' }}>
      {TEXTO_COMPU[compu]}
    </span>
  )

  switch (juego.fase) {
    case 'listo':
      if (grabando) return null
      return (
        <>
          <div style={posiciones.opciones}>{opciones}</div>
          {!ocultarIniciar && (
            <BotonFlotante
              variante="principal"
              onClick={() => avanzar('INICIAR')}
              style={posiciones.iniciar}
            >
              <span style={{ display: 'grid', gap: 4 }}>
                <span>Iniciar partida</span>
                {avisoCompu}
              </span>
            </BotonFlotante>
          )}
        </>
      )

    case 'esperandoTurno': {
      const jugador = jugadorEnTurno(juego)
      // Modo equipos: quién responde la primera letra, para enfocarlo antes.
      const responde = quienResponde(jugador)
      return (
        <BotonFlotante
          variante="principal"
          onClick={() => avanzar('SIGUIENTE_TURNO')}
          style={posiciones.empezarTurno}
        >
          <span style={{ display: 'grid', gap: 4 }}>
            <span>Empezar turno de {jugador?.nombre}</span>
            {responde && (
              <span style={{ fontSize: '0.75em', color: sinCamara ? '#8a5a00' : '#ffd60a' }}>
                Responde: {responde}
              </span>
            )}
            {compu !== 'grabando' && avisoCompu}
          </span>
        </BotonFlotante>
      )
    }

    case 'jugando':
      return (
        <>
          <div style={posiciones.columna}>
            <BotonFlotante variante="error" onClick={() => avanzar('ERROR')} style={posiciones.jugada}>
              Error
            </BotonFlotante>
            <BotonFlotante
              variante="pasapalabra"
              onClick={() => avanzar('PASAPALABRA')}
              style={posiciones.jugada}
            >
              Pasapalabra
            </BotonFlotante>
          </div>
          <BotonFlotante
            variante="correcta"
            onClick={() => avanzar('CORRECTA')}
            style={posiciones.correcta}
          >
            Correcta
          </BotonFlotante>
        </>
      )

    case 'fin':
      if (grabando) return null
      return (
        <div style={posiciones.final}>
          <BotonFlotante variante="principal" onClick={onRepasar} style={ESTILO_FINAL}>
            Ver falladas
          </BotonFlotante>
          <BotonFlotante variante="principal" onClick={onRevancha} style={ESTILO_FINAL}>
            Revancha
          </BotonFlotante>
        </div>
      )

    default:
      return null
  }
}
