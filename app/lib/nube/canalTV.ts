// Modo TV: el iPhone manda lo que se dibuja (sin video ni respuestas) a una
// "sala" de Supabase Realtime, y la página /tv lo dibuja en otra pantalla.
// Es un canal de broadcast por WebSocket (protocolo de Phoenix 1.0.0), sin tablas.

import type { TipoMomento } from '@/app/lib/grabacion/momentos'
import type { NombreSonido } from '@/app/lib/grabacion/sonidos'
import type { FaseJuego } from '@/app/lib/juego/juego'
import { CLAVE_PUBLICA, URL_SUPABASE } from './supabase'

const LATIDO_MS = 25_000
const REINTENTOS_MS = [1_000, 2_000, 5_000, 10_000]
export const LARGO_SALA = 4
const LETRAS_SALA = 'ABCDEFGHJKLMNPQRSTUVWXYZ' // sin I ni O para no confundir

// Lo que pasó en la partida, para que la compu lo haga sonar y lo grabe. Va
// aparte del estado porque ese se manda espaciado y puede saltear cambios.
export type AvisoTV = {
  fase: FaseJuego
  sonidos: NombreSonido[]
  momento: TipoMomento | null
  // Si va la música de fondo durante el turno. Falta cuando no se sabe.
  conMusica?: boolean
}

// Cómo está la compu que graba. La compu lo repite cada LATIDO_COMPU_MS: si deja
// de llegar, el teléfono la da por cerrada.
export type EstadoCompu = 'preparando' | 'lista' | 'grabando' | 'revisando' | 'error'
export const LATIDO_COMPU_MS = 3_000

export type EstadoConexion = 'conectando' | 'conectado' | 'desconectado'

export function crearCodigoSala(): string {
  const valores = crypto.getRandomValues(new Uint32Array(LARGO_SALA))
  return Array.from(valores, (valor) => LETRAS_SALA[valor % LETRAS_SALA.length]).join('')
}

export function normalizarSala(texto: string): string {
  return texto
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, LARGO_SALA)
}

type Mensaje = {
  topic: string
  event: string
  payload: Record<string, unknown>
  ref: string | null
  join_ref?: string | null
}

// Conexión a una sala con reconexión automática. Los dos lados usan la misma
// clase: el iPhone llama a enviar() y la tele escucha con onEvento.
export class CanalTV {
  private socket: WebSocket | null = null
  private latido: number | null = null
  private reintento: number | null = null
  private intentos = 0
  private ref = 0
  private joinRef: string | null = null
  private cerrado = false
  private detalle: string | undefined
  private readonly topic: string

  constructor(
    sala: string,
    private readonly onEvento: (evento: string, datos: unknown) => void,
    // detalle: motivo del último rechazo del servidor, si lo hubo.
    private readonly onEstado: (estado: EstadoConexion, detalle?: string) => void
  ) {
    this.topic = `realtime:rosco-tv-${sala}`
    this.conectar()
  }

  private siguienteRef(): string {
    this.ref += 1
    return String(this.ref)
  }

  private mandar(mensaje: Mensaje) {
    if (this.socket?.readyState !== WebSocket.OPEN) return false
    this.socket.send(JSON.stringify(mensaje))
    return true
  }

  private conectar() {
    if (this.cerrado) return
    this.onEstado('conectando')

    const url =
      URL_SUPABASE.replace(/^http/, 'ws') +
      `/realtime/v1/websocket?apikey=${encodeURIComponent(CLAVE_PUBLICA)}&vsn=1.0.0`

    let socket: WebSocket
    try {
      socket = new WebSocket(url)
    } catch {
      this.programarReintento()
      return
    }
    this.socket = socket

    socket.onopen = () => {
      this.joinRef = this.siguienteRef()
      this.mandar({
        topic: this.topic,
        event: 'phx_join',
        payload: {
          config: {
            broadcast: { self: false, ack: false },
            presence: { key: '' },
            postgres_changes: [],
            private: false,
          },
        },
        ref: this.joinRef,
        join_ref: this.joinRef,
      })
      this.latido = window.setInterval(() => {
        this.mandar({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: this.siguienteRef() })
      }, LATIDO_MS)
    }

    socket.onmessage = (evento) => {
      let mensaje: Mensaje
      try {
        mensaje = JSON.parse(String(evento.data)) as Mensaje
      } catch {
        return
      }

      if (mensaje.event === 'phx_reply' && mensaje.ref === this.joinRef) {
        const estado = (mensaje.payload as { status?: string }).status
        if (estado === 'ok') {
          this.intentos = 0
          this.detalle = undefined
          this.onEstado('conectado')
        } else {
          const respuesta = (mensaje.payload as { response?: { reason?: unknown } }).response
          this.detalle =
            typeof respuesta?.reason === 'string' ? respuesta.reason : 'El servidor rechazó la sala.'
          socket.close()
        }
        return
      }

      if (mensaje.event === 'broadcast' && mensaje.topic === this.topic) {
        const datos = mensaje.payload as { event?: string; payload?: unknown }
        if (typeof datos.event === 'string') this.onEvento(datos.event, datos.payload)
        return
      }

      if (mensaje.event === 'phx_error' || mensaje.event === 'phx_close') {
        socket.close()
      }
    }

    socket.onclose = () => {
      this.limpiarSocket()
      this.programarReintento()
    }

    socket.onerror = () => {
      // onclose se encarga del reintento.
    }
  }

  private limpiarSocket() {
    if (this.latido !== null) window.clearInterval(this.latido)
    this.latido = null
    this.socket = null
  }

  private programarReintento() {
    if (this.cerrado) return
    this.onEstado('desconectado', this.detalle)
    const espera = REINTENTOS_MS[Math.min(this.intentos, REINTENTOS_MS.length - 1)]
    this.intentos += 1
    this.reintento = window.setTimeout(() => {
      this.reintento = null
      this.conectar()
    }, espera)
  }

  // Devuelve false si en este momento no hay conexión (el mensaje se pierde:
  // el estado se vuelve a mandar enseguida).
  enviar(evento: string, datos: unknown): boolean {
    return this.mandar({
      topic: this.topic,
      event: 'broadcast',
      payload: { type: 'broadcast', event: evento, payload: datos },
      ref: this.siguienteRef(),
      join_ref: this.joinRef,
    })
  }

  cerrar() {
    this.cerrado = true
    if (this.reintento !== null) window.clearTimeout(this.reintento)
    this.reintento = null
    const socket = this.socket
    this.limpiarSocket()
    socket?.close()
  }
}
