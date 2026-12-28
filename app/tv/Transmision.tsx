'use client'

import { useEffect, useRef } from 'react'

import { COLOR } from '@/app/componentes/ui/estilos'
import { usePantallaEncendida } from '@/app/hooks/usePantallaEncendida'
import { CANVAS_ALTO, CANVAS_ANCHO } from '@/app/lib/config'
import { dibujarFrame } from '@/app/lib/dibujo/dibujarFrame'
import { DISPOSICION_TV } from '@/app/lib/dibujo/disposiciones'
import type { EstadoConexion } from '@/app/lib/nube/canalTV'
import { ESTILO_BOTON_TV } from './estilos'
import { useSalaTV, type SalaTV } from './useSalaTV'

const TEXTO_ESTADO: Record<EstadoConexion, string> = {
  conectando: 'Conectando…',
  conectado: 'Conectado',
  desconectado: 'Sin conexión, reintentando…',
}

function abrirPantallaCompleta() {
  void document.documentElement.requestFullscreen?.()
}

function alternarPantallaCompleta() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else abrirPantallaCompleta()
}

// Muestra en vivo la partida de una sala, sin la cámara y sin las respuestas.
export function Transmision({ sala }: { sala: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { datosRef, ...conexion } = useSalaTV(sala)
  const { encender } = usePantallaEncendida()

  useEffect(encender, [encender])

  // Dibuja sin parar el último estado recibido: las animaciones corren acá.
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    let cuadro = 0
    const dibujar = () => {
      cuadro = requestAnimationFrame(dibujar)
      if (datosRef.current) dibujarFrame(ctx, null, datosRef.current, DISPOSICION_TV)
    }
    dibujar()
    return () => cancelAnimationFrame(cuadro)
  }, [datosRef])

  return (
    <main
      onDoubleClick={alternarPantallaCompleta}
      style={{
        position: 'fixed',
        inset: 0,
        background: '#000',
        display: 'grid',
        placeItems: 'center',
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_ANCHO}
        height={CANVAS_ALTO}
        style={{ width: '100vw', height: '100vh', objectFit: 'contain', background: '#000' }}
      />

      {conexion.transmision !== 'enVivo' ? (
        <CartelSala sala={sala} {...conexion} />
      ) : (
        conexion.estado !== 'conectado' && (
          <span
            style={{
              position: 'absolute',
              top: 12,
              right: 16,
              color: COLOR.naranja,
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            Reconectando…
          </span>
        )
      )}

      <button
        type="button"
        onClick={abrirPantallaCompleta}
        style={{
          ...ESTILO_BOTON_TV,
          position: 'absolute',
          bottom: 16,
          right: 16,
          minHeight: 40,
          fontSize: 14,
          opacity: 0.5,
        }}
      >
        Pantalla completa
      </button>
    </main>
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
          {transmision === 'terminada' ? 'La transmisión terminó' : 'Esperando al iPhone…'}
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
