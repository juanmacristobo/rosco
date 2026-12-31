// Lo que se ve arriba durante la partida: quién juega y los tiempos de todos.

import { formatearTiempo } from '@/app/lib/formato'
import type { DatosDibujo } from './datos'
import type { Disposicion } from './disposiciones'
import { COLOR_DESTACADO, COLOR_TEXTO_SECUNDARIO } from './tema'
import { ajustarTexto, dibujarTexto } from './texto'

const MARGEN = 48
const JUGADOR_Y = 64
const TIEMPOS_Y = 124
const ALTO_LINEA = 36
const TAMANO_TIEMPOS = 26

export function dibujarMarcador(
  ctx: CanvasRenderingContext2D,
  datos: DatosDibujo,
  { marcador }: Disposicion
): void {
  if (!marcador) return

  dibujarTexto(ctx, datos.jugador, {
    x: MARGEN,
    y: JUGADOR_Y,
    tamano: 52,
    tamanoMin: 34,
    anchoMax: marcador.jugadorAnchoMax,
  })

  datos.marcador.forEach(({ nombre, segundos, enTurno }, indice) => {
    const { texto } = ajustarTexto(ctx, nombre, marcador.nombreAnchoMax, TAMANO_TIEMPOS)
    dibujarTexto(ctx, `${enTurno ? '▶ ' : '   '}${texto}  ${formatearTiempo(segundos)}`, {
      x: MARGEN,
      y: TIEMPOS_Y + indice * ALTO_LINEA,
      tamano: TAMANO_TIEMPOS,
      color: enTurno ? COLOR_DESTACADO : COLOR_TEXTO_SECUNDARIO,
    })
  })

  if (datos.responde && datos.fase === 'jugando') {
    dibujarTexto(ctx, `Responde: ${datos.responde}`, {
      x: MARGEN,
      y: TIEMPOS_Y + (datos.marcador.length + 1) * ALTO_LINEA,
      tamano: 40,
      tamanoMin: 26,
      anchoMax: marcador.respondeAnchoMax,
      color: COLOR_DESTACADO,
    })
  }
}
