'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { MensajesError } from '@/app/componentes/partida/Avisos'
import { Escenario } from '@/app/componentes/partida/Escenario'
import { EtiquetaGrabacion } from '@/app/componentes/partida/EtiquetaGrabacion'
import { PantallaRevision } from '@/app/componentes/revision/PantallaRevision'
import { DialogoConfirmacion } from '@/app/componentes/ui/DialogoConfirmacion'
import { COLOR } from '@/app/componentes/ui/estilos'
import { usePantallaEncendida } from '@/app/hooks/usePantallaEncendida'
import { useRenderLoop } from '@/app/hooks/useRenderLoop'
import { DISPOSICION_TV } from '@/app/lib/dibujo/disposiciones'
import type { EstadoConexion } from '@/app/lib/nube/canalTV'
import { ESTILO_BOTON_TV } from './estilos'
import { useGrabacionTV } from './useGrabacionTV'
import { useSalaTV, type SalaTV } from './useSalaTV'

const TEXTO_ESTADO: Record<EstadoConexion, string> = {
  conectando: 'Conectando…',
  conectado: 'Conectado',
  desconectado: 'Sin conexión, reintentando…',
}

function alternarPantallaCompleta() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.()
}

const ESTILO_BOTON_CHICO: CSSProperties = {
  ...ESTILO_BOTON_TV,
  minHeight: 40,
  fontSize: 14,
}

// Muestra en vivo la partida de una sala, sin la pista ni las respuestas. Si se
// activa, además la graba con la cámara de esta computadora de fondo.
export function Transmision({ sala }: { sala: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [descartando, setDescartando] = useState(false)
  const grabacion = useGrabacionTV(canvasRef)
  const { datosRef, ...conexion } = useSalaTV(sala, grabacion.seguir, grabacion.estadoCompu)
  const { encender } = usePantallaEncendida()
  const { revision } = grabacion
  const grabando = grabacion.estado !== 'inactivo'

  useEffect(encender, [encender])

  // Dibuja sin parar el último estado recibido: las animaciones corren acá.
  useRenderLoop({
    activo: conexion.transmision !== 'esperando' && !revision,
    canvasRef,
    videoRef: grabacion.videoRef,
    disposicion: DISPOSICION_TV,
    avanzar: () => datosRef.current,
  })

  return (
    <>
      <div onDoubleClick={alternarPantallaCompleta}>
        <Escenario canvasRef={canvasRef} videoRef={grabacion.videoRef} fondo="#000">
          {conexion.transmision !== 'enVivo' ? (
            <CartelSala sala={sala} {...conexion} />
          ) : (
            conexion.estado !== 'conectado' && (
              <span
                style={{
                  position: 'absolute',
                  bottom: 16,
                  left: 16,
                  color: COLOR.naranja,
                  fontSize: 16,
                  fontWeight: 700,
                }}
              >
                Reconectando…
              </span>
            )
          )}

          {grabando && (
            <EtiquetaGrabacion
              pausada={grabacion.estado === 'pausado'}
              tiempoGrabadoMs={grabacion.grabador.tiempoGrabadoMs}
              style={{ left: 16, transform: 'none' }}
            />
          )}
          <MensajesError errores={grabacion.errores} />

          <div
            onDoubleClick={(evento) => evento.stopPropagation()}
            style={{
              position: 'absolute',
              bottom: 16,
              right: 16,
              zIndex: 2,
              display: 'flex',
              // En columna, para no tapar el rosco.
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {grabacion.puedeActivar && (
              <>
                <button
                  type="button"
                  onClick={() => grabacion.activar(true)}
                  style={ESTILO_BOTON_CHICO}
                >
                  Grabar con auriculares
                </button>
                <button
                  type="button"
                  onClick={() => grabacion.activar(false)}
                  style={ESTILO_BOTON_CHICO}
                >
                  Grabar con parlantes
                </button>
              </>
            )}
            {grabacion.hayUltimo && !grabando && (
              <button
                type="button"
                onClick={() => void grabacion.verUltimo()}
                style={{ ...ESTILO_BOTON_CHICO, opacity: 0.8 }}
              >
                Ver último video
                <span style={{ display: 'block', fontSize: 11 }}>Se borra al grabar otro</span>
              </button>
            )}
            {grabando && (
              <button
                type="button"
                onClick={grabacion.detener}
                style={{ ...ESTILO_BOTON_CHICO, opacity: 0.5 }}
              >
                Detener grabación
              </button>
            )}
            <button
              type="button"
              onClick={alternarPantallaCompleta}
              style={{ ...ESTILO_BOTON_CHICO, opacity: 0.5 }}
            >
              Pantalla completa
            </button>
          </div>
        </Escenario>
      </div>

      {revision && (
        <PantallaRevision
          video={revision}
          onVolver={grabacion.cerrarRevision}
          onDescartar={() => setDescartando(true)}
        />
      )}
      {descartando && (
        <DialogoConfirmacion
          mensaje="¿Descartar este video? Si no lo guardaste, se pierde."
          textoConfirmar="Descartar"
          onCerrar={() => setDescartando(false)}
          onConfirmar={grabacion.descartar}
        />
      )}
    </>
  )
}

function CartelSala({
  sala,
  transmision,
  estado,
  detalle,
}: { sala: string } & Omit<SalaTV, 'datosRef'>) {
  const conectado = estado === 'conectado'

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        textAlign: 'center',
        color: COLOR.texto,
        padding: 24,
      }}
    >
      <div style={{ display: 'grid', gap: 12 }}>
        <span style={{ fontSize: 'min(6vw, 48px)', fontWeight: 800 }}>
          {transmision === 'terminada' ? 'La transmisión terminó' : 'Esperando al teléfono…'}
        </span>
        <span style={{ fontSize: 'min(4vw, 28px)', color: COLOR.textoSuave }}>Sala {sala}</span>
        <span
          style={{ fontSize: 'min(3vw, 20px)', color: conectado ? COLOR.verde : COLOR.naranja }}
        >
          {TEXTO_ESTADO[estado]}
        </span>
        {detalle && !conectado && (
          <span style={{ fontSize: 'min(3vw, 18px)', color: COLOR.peligro }}>{detalle}</span>
        )}
      </div>
    </div>
  )
}
