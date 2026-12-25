'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { CANVAS_ALTO, CANVAS_ANCHO } from '../lib/config'
import { DISPOSICION_TV, dibujarFrame, type DatosDibujo } from '../lib/dibujo'
import { CanalTV, normalizarSala, tvDisponible, type EstadoConexion } from '../lib/tv'

const ESTILO_BOTON: CSSProperties = {
  minHeight: 52,
  padding: '0 22px',
  border: 'none',
  borderRadius: 12,
  background: '#f5f5f7',
  color: '#111',
  fontFamily: 'inherit',
  fontSize: 18,
  fontWeight: 700,
  cursor: 'pointer',
}

function salaDeLaDireccion(): string {
  return normalizarSala(new URLSearchParams(window.location.search).get('sala') ?? '')
}

// Página para la tele: se une a la sala del iPhone y dibuja el mismo rosco
// (sin la cámara). Nunca recibe las respuestas.
export default function PantallaTV() {
  const [sala, setSala] = useState(() => {
    const desdeUrl = salaDeLaDireccion()
    return desdeUrl.length === 4 ? desdeUrl : null
  })
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<EstadoConexion>('conectando')
  const [detalle, setDetalle] = useState<string | null>(null)
  const [hayDatos, setHayDatos] = useState(false)
  const [terminada, setTerminada] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const datosRef = useRef<DatosDibujo | null>(null)

  // Conexión a la sala.
  useEffect(() => {
    if (!sala) return
    const canal = new CanalTV(
      sala,
      (evento, datos) => {
        if (evento === 'estado' && datos && typeof datos === 'object') {
          const recibidos = datos as DatosDibujo
          // La pista se ve recién cuando el reloj corre, no en la cuenta regresiva.
          datosRef.current =
            recibidos.fase === 'jugando' ? recibidos : { ...recibidos, pista: '' }
          setHayDatos(true)
          setTerminada(false)
        }
        if (evento === 'fin') setTerminada(true)
      },
      (nuevo, motivo) => {
        setEstado(nuevo)
        setDetalle(motivo ?? null)
        // Al conectarse se pide el estado para no esperar al próximo cambio.
        if (nuevo === 'conectado') canal.enviar('pedir', null)
      }
    )
    return () => canal.cerrar()
  }, [sala])

  // Dibujo continuo con el último estado (las animaciones corren acá).
  useEffect(() => {
    if (!sala) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) return
    const video = document.createElement('video')
    let raf = 0
    const dibujar = () => {
      raf = requestAnimationFrame(dibujar)
      const datos = datosRef.current
      if (datos) dibujarFrame(ctx, video, datos, DISPOSICION_TV)
    }
    raf = requestAnimationFrame(dibujar)
    return () => cancelAnimationFrame(raf)
  }, [sala])

  // Que la pantalla no se apague (si el navegador lo permite).
  useEffect(() => {
    if (!sala || !('wakeLock' in navigator)) return
    let bloqueo: WakeLockSentinel | null = null
    const pedir = () => {
      navigator.wakeLock
        .request('screen')
        .then((nuevo) => {
          bloqueo = nuevo
        })
        .catch(() => {})
    }
    pedir()
    const alVolver = () => {
      if (document.visibilityState === 'visible') pedir()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      document.removeEventListener('visibilitychange', alVolver)
      void bloqueo?.release()
    }
  }, [sala])

  if (!tvDisponible()) {
    return <p style={{ color: '#fff', padding: 24 }}>Esta página no está conectada a la nube.</p>
  }

  if (!sala) {
    return (
      <main
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          color: '#f5f5f7',
          textAlign: 'center',
        }}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const codigo = normalizarSala(texto)
            if (codigo.length === 4) {
              window.history.replaceState(null, '', `/tv?sala=${codigo}`)
              setSala(codigo)
            }
          }}
          style={{ display: 'grid', gap: 16, justifyItems: 'center' }}
        >
          <h1 style={{ margin: 0, fontSize: 34 }}>Rosco en la tele</h1>
          <p style={{ margin: 0, color: '#c7c7cc', fontSize: 18, maxWidth: 460, lineHeight: 1.4 }}>
            En el iPhone tocá el botón de la tele y poné acá el código de 4 letras.
          </p>
          <input
            value={texto}
            onChange={(event) => setTexto(normalizarSala(event.target.value))}
            placeholder="ABCD"
            autoFocus
            autoCapitalize="characters"
            autoComplete="off"
            aria-label="Código de la sala"
            style={{
              width: 260,
              minHeight: 72,
              textAlign: 'center',
              fontSize: 44,
              fontWeight: 800,
              letterSpacing: 10,
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.3)',
              background: '#1c1c1e',
              color: '#fff',
            }}
          />
          <button type="submit" disabled={texto.length !== 4} style={ESTILO_BOTON}>
            Conectar
          </button>
        </form>
      </main>
    )
  }

  return (
    <main
      onDoubleClick={() => {
        if (document.fullscreenElement) void document.exitFullscreen()
        else void document.documentElement.requestFullscreen?.()
      }}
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

      {(!hayDatos || terminada) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            textAlign: 'center',
            color: '#f5f5f7',
            padding: 24,
          }}
        >
          <div style={{ display: 'grid', gap: 12 }}>
            <span style={{ fontSize: 'min(6vw, 48px)', fontWeight: 800 }}>
              {terminada ? 'La transmisión terminó' : 'Esperando al iPhone…'}
            </span>
            <span style={{ fontSize: 'min(4vw, 28px)', color: '#c7c7cc' }}>Sala {sala}</span>
            <span style={{ fontSize: 'min(3vw, 20px)', color: estado === 'conectado' ? '#30d158' : '#ff9f0a' }}>
              {estado === 'conectado' ? 'Conectado' : estado === 'conectando' ? 'Conectando…' : 'Sin conexión, reintentando…'}
            </span>
            {detalle && estado !== 'conectado' && (
              <span style={{ fontSize: 'min(3vw, 18px)', color: '#ff6961' }}>{detalle}</span>
            )}
          </div>
        </div>
      )}

      {hayDatos && !terminada && estado !== 'conectado' && (
        <span
          style={{
            position: 'absolute',
            top: 12,
            right: 16,
            color: '#ff9f0a',
            fontSize: 16,
            fontWeight: 700,
          }}
        >
          Reconectando…
        </span>
      )}

      <button
        type="button"
        onClick={() => void document.documentElement.requestFullscreen?.()}
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          ...ESTILO_BOTON,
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
