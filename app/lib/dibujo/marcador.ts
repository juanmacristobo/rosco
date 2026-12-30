// Lo que se ve arriba durante la partida: quién juega, el reloj y los tiempos.

import { CANVAS_ANCHO } from '@/app/lib/config'
import { formatearTiempo } from '@/app/lib/formato'
import type { Animaciones } from './animaciones'
import type { DatosDibujo } from './datos'
import type { Disposicion } from './disposiciones'
import { COLOR_ALERTA, COLOR_DESTACADO, COLOR_TEXTO, COLOR_TEXTO_SECUNDARIO } from './tema'
import { ajustarTexto, dibujarTexto } from './texto'

const MARGEN = 48
const JUGADOR_Y = 64
const TIEMPOS_Y = 124
const ALTO_LINEA = 36
const TAMANO_TIEMPOS = 26

function dibujarReloj(
  ctx: CanvasRenderingContext2D,
  segundos: number,
  { y, tamano }: Disposicion['reloj'],
  { alerta, escala }: Animaciones['reloj']
): void {
  ctx.save()
  ctx.translate(CANVAS_ANCHO - MARGEN, y)
  ctx.scale(escala, escala)
  dibujarTexto(ctx, formatearTiempo(segundos), {
    x: 0,
    y: 0,
    tamano,
    alineacion: 'right',
    color: alerta ? COLOR_ALERTA : COLOR_TEXTO,
  })
  ctx.restore()
}

export function dibujarMarcador(
  ctx: CanvasRenderingContext2D,
  datos: DatosDibujo,
  reloj: Animaciones['reloj'],
  { reloj: lugarReloj, marcador }: Disposicion
): void {
  dibujarReloj(ctx, datos.segundos, lugarReloj, reloj)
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
