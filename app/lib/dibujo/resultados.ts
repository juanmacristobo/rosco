import { CANVAS_ALTO, CANVAS_ANCHO } from '@/app/lib/config'
import { contar, formatearTiempo } from '@/app/lib/formato'
import type { FilaResultado, ResultadoJuego } from '@/app/lib/juego/juego'
import type { Disposicion } from './disposiciones'
import { COLOR_DESTACADO, COLOR_TEXTO, COLOR_TEXTO_SECUNDARIO } from './tema'
import { dibujarTexto } from './texto'

const CENTRO_X = CANVAS_ANCHO / 2
const COLOR_FONDO = 'rgba(0, 0, 0, 0.88)'
const PRIMERA_FILA_Y = 300
const ALTO_FILA = 84
const TAMANO_FILA = 44
const COLUMNA = { nombre: 360, aciertos: 1120, errores: 1360, tiempo: 1780 }
const NOMBRE_ANCHO_MAX = COLUMNA.aciertos - COLUMNA.nombre - 40

function dibujarFila(
  ctx: CanvasRenderingContext2D,
  fila: FilaResultado,
  puesto: number,
  color: string
): void {
  const y = PRIMERA_FILA_Y + (puesto - 1) * ALTO_FILA
  const comun = { y, color, tamano: TAMANO_FILA }

  dibujarTexto(ctx, `${puesto}. ${fila.nombre}`, {
    ...comun,
    x: COLUMNA.nombre,
    tamanoMin: 30,
    anchoMax: NOMBRE_ANCHO_MAX,
  })
  if (fila.integrantes) {
    dibujarTexto(ctx, fila.integrantes.join(', '), {
      x: COLUMNA.nombre + 40,
      y: y + 40,
      tamano: 24,
      tamanoMin: 18,
      anchoMax: NOMBRE_ANCHO_MAX,
      color: COLOR_TEXTO_SECUNDARIO,
    })
  }
  dibujarTexto(ctx, contar(fila.aciertos, 'acierto', 'aciertos'), { ...comun, x: COLUMNA.aciertos })
  dibujarTexto(ctx, contar(fila.errores, 'error', 'errores'), { ...comun, x: COLUMNA.errores })
  dibujarTexto(ctx, formatearTiempo(Math.ceil(fila.tiempoRestanteMs / 1000)), {
    ...comun,
    x: COLUMNA.tiempo,
    alineacion: 'right',
  })
}

export function dibujarResultados(
  ctx: CanvasRenderingContext2D,
  { filas, ganador, empate }: ResultadoJuego,
  alfas: number[],
  { fondo, mensajeFinalY }: Disposicion
): void {
  // Oscurece el video. Sin cámara no hay nada que tapar.
  if (!fondo) {
    ctx.fillStyle = COLOR_FONDO
    ctx.fillRect(0, 0, CANVAS_ANCHO, CANVAS_ALTO)
  }

  dibujarTexto(ctx, 'Resultados', { x: CENTRO_X, y: 150, tamano: 76, alineacion: 'center' })

  filas.forEach((fila, indice) => {
    ctx.save()
    ctx.globalAlpha = alfas[indice]
    dibujarFila(ctx, fila, indice + 1, fila.nombre === ganador ? COLOR_DESTACADO : COLOR_TEXTO)
    ctx.restore()
  })

  dibujarTexto(ctx, empate ? 'Empate' : `Gana ${ganador}`, {
    x: CENTRO_X,
    y: mensajeFinalY,
    tamano: 72,
    tamanoMin: 44,
    anchoMax: CANVAS_ANCHO - 96,
    alineacion: 'center',
    color: empate ? COLOR_TEXTO : COLOR_DESTACADO,
  })
}
