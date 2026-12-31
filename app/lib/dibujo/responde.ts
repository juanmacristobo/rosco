// Modo equipos: arriba a la izquierda, quién responde la letra actual.

import type { DatosDibujo } from './datos'
import type { Disposicion } from './disposiciones'
import { COLOR_DESTACADO } from './tema'
import { dibujarTexto } from './texto'

export function dibujarResponde(
  ctx: CanvasRenderingContext2D,
  { responde, fase }: DatosDibujo,
  { respondeAnchoMax }: Disposicion
): void {
  if (!respondeAnchoMax || !responde || fase !== 'jugando') return
  dibujarTexto(ctx, `Responde: ${responde}`, {
    x: 48,
    y: 64,
    tamano: 40,
    tamanoMin: 26,
    anchoMax: respondeAnchoMax,
    color: COLOR_DESTACADO,
  })
}
