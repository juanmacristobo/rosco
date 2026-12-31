// El anuncio de a quién le toca y la cuenta regresiva.

import { CANVAS_ALTO, CANVAS_ANCHO } from '@/app/lib/config'
import type { Animaciones } from './animaciones'
import type { DatosDibujo } from './datos'
import type { Disposicion } from './disposiciones'
import { COLOR_DESTACADO } from './tema'
import { dibujarTexto } from './texto'

const CENTRO_X = CANVAS_ANCHO / 2
const CUENTA_Y = 610
const COLOR_FONDO = 'rgba(0, 0, 0, 0.55)'

function dibujarCartelAlCostado(
  ctx: CanvasRenderingContext2D,
  { cartel, responde }: DatosDibujo,
  desplazamiento: number,
  { x, ancho, cartelY }: NonNullable<Disposicion['turnoAlCostado']>
): void {
  const y = cartelY + desplazamiento
  const comun = { x, anchoMax: ancho, alineacion: 'center' } as const
  dibujarTexto(ctx, cartel ?? '', { ...comun, y, tamano: 60, tamanoMin: 30 })
  if (responde) {
    dibujarTexto(ctx, `Responde: ${responde}`, {
      ...comun,
      y: y + 70,
      tamano: 44,
      tamanoMin: 26,
      color: COLOR_DESTACADO,
    })
  }
}

function dibujarCartelAlCentro(
  ctx: CanvasRenderingContext2D,
  { cartel, responde, fase }: DatosDibujo,
  desplazamiento: number,
  adentro: Disposicion['turnoAdentro']
): void {
  const enCuenta = fase === 'cuentaRegresiva'
  if (enCuenta) {
    ctx.fillStyle = COLOR_FONDO
    ctx.fillRect(0, 0, CANVAS_ANCHO, CANVAS_ALTO)
  }

  // En la cuenta regresiva va más arriba, para dejarle lugar al número.
  const base = enCuenta ? 300 : 540
  dibujarTexto(ctx, cartel ?? '', {
    x: CENTRO_X,
    y: base + desplazamiento,
    tamano: adentro?.tamano ?? (enCuenta ? 78 : 84),
    tamanoMin: 32,
    anchoMax: adentro?.ancho,
    alineacion: 'center',
  })
  if (responde) {
    dibujarTexto(ctx, `Responde: ${responde}`, {
      x: CENTRO_X,
      y: base + (adentro ? 70 : 100) + desplazamiento,
      tamano: adentro ? 44 : 60,
      tamanoMin: adentro ? 28 : 36,
      anchoMax: adentro?.ancho ?? CANVAS_ANCHO - 200,
      alineacion: 'center',
      color: COLOR_DESTACADO,
    })
  }
}

export function dibujarTurno(
  ctx: CanvasRenderingContext2D,
  datos: DatosDibujo,
  { cartel, cuenta }: Animaciones,
  { turnoAlCostado, turnoAdentro }: Disposicion
): void {
  if (datos.cartel !== null) {
    ctx.save()
    ctx.globalAlpha = cartel.alfa
    if (!turnoAlCostado) {
      dibujarCartelAlCentro(ctx, datos, cartel.desplazamiento, turnoAdentro)
    } else if (datos.fase === 'cuentaRegresiva') {
      // Esperando el turno no hace falta: el botón ya dice de quién es.
      dibujarCartelAlCostado(ctx, datos, cartel.desplazamiento, turnoAlCostado)
    }
    ctx.restore()
  }

  if (datos.cuentaRegresiva !== null) {
    ctx.save()
    ctx.translate(turnoAlCostado?.x ?? CENTRO_X, turnoAlCostado?.cuentaY ?? CUENTA_Y)
    ctx.scale(cuenta.escala, cuenta.escala)
    dibujarTexto(ctx, String(datos.cuentaRegresiva), {
      x: 0,
      y: 0,
      tamano: 300,
      alineacion: 'center',
    })
    ctx.restore()
  }
}
