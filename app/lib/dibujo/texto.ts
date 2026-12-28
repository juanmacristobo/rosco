// Texto con contorno, para que se lea sobre cualquier video.

import { COLOR_CONTORNO, COLOR_TEXTO } from './tema'

const GROSOR_CONTORNO = 8
// Lugar alrededor del texto para que entren el contorno y la sombra.
const MARGEN = GROSOR_CONTORNO + 24
const MAX_EN_CACHE = 300

type Sprite = { canvas: HTMLCanvasElement; ancho: number; alto: number }
type TextoAjustado = { texto: string; tamano: number }

type OpcionesTexto = {
  x: number
  y: number
  tamano: number
  alineacion?: 'left' | 'center' | 'right'
  color?: string
  // Si se pasa, achica el texto para que entre (hasta tamanoMin) o lo corta.
  anchoMax?: number
  tamanoMin?: number
}

// El contorno con sombra es de lo más caro de dibujar en canvas: cada texto se
// dibuja una sola vez en un canvas aparte y después se copia.
const sprites = new Map<string, Sprite>()
// Los nombres no cambian entre cuadros: se miden una sola vez.
const ajustes = new Map<string, TextoAjustado>()

function recordar<T>(cache: Map<string, T>, clave: string, crear: () => T): T {
  const guardado = cache.get(clave)
  if (guardado) return guardado
  if (cache.size >= MAX_EN_CACHE) cache.clear()
  const nuevo = crear()
  cache.set(clave, nuevo)
  return nuevo
}

export function fuente(tamano: number): string {
  return `bold ${tamano}px sans-serif`
}

function crearSprite(texto: string, tamano: number, color: string): Sprite {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return { canvas, ancho: 0, alto: 0 }

  ctx.font = fuente(tamano)
  const ancho = Math.ceil(ctx.measureText(texto).width)
  const alto = Math.ceil(tamano * 1.4)
  canvas.width = ancho + MARGEN * 2
  canvas.height = alto + MARGEN * 2

  // Cambiar el tamaño del canvas borra la fuente.
  ctx.font = fuente(tamano)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.miterLimit = 2
  ctx.shadowColor = COLOR_CONTORNO
  ctx.shadowBlur = 10
  ctx.lineWidth = GROSOR_CONTORNO
  ctx.strokeStyle = COLOR_CONTORNO
  ctx.strokeText(texto, MARGEN, MARGEN + alto / 2)
  ctx.shadowBlur = 0
  ctx.fillStyle = color
  ctx.fillText(texto, MARGEN, MARGEN + alto / 2)

  return { canvas, ancho, alto }
}

// Corta el final con "…" hasta que entre. Usa la fuente que tenga ctx.
export function recortarTexto(
  ctx: CanvasRenderingContext2D,
  texto: string,
  anchoMax: number
): string {
  let recortado = texto
  while (recortado && ctx.measureText(`${recortado}…`).width > anchoMax) {
    recortado = recortado.slice(0, -1)
  }
  return `${recortado.trimEnd()}…`
}

export function ajustarTexto(
  ctx: CanvasRenderingContext2D,
  texto: string,
  anchoMax: number,
  tamanoInicial: number,
  tamanoMin: number = tamanoInicial
): TextoAjustado {
  return recordar(ajustes, `${anchoMax}|${tamanoInicial}|${tamanoMin}|${texto}`, () => {
    for (let tamano = tamanoInicial; tamano >= tamanoMin; tamano -= 2) {
      ctx.font = fuente(tamano)
      if (ctx.measureText(texto).width <= anchoMax) return { texto, tamano }
    }
    ctx.font = fuente(tamanoMin)
    return { texto: recortarTexto(ctx, texto, anchoMax), tamano: tamanoMin }
  })
}

export function dibujarTexto(
  ctx: CanvasRenderingContext2D,
  original: string,
  opciones: OpcionesTexto
): void {
  if (!original) return

  const { x, y, alineacion = 'left', color = COLOR_TEXTO, anchoMax, tamanoMin } = opciones
  const { texto, tamano } =
    anchoMax === undefined
      ? { texto: original, tamano: opciones.tamano }
      : ajustarTexto(ctx, original, anchoMax, opciones.tamano, tamanoMin)

  const sprite = recordar(sprites, `${tamano}|${color}|${texto}`, () =>
    crearSprite(texto, tamano, color)
  )
  const desplazamiento = { left: 0, center: sprite.ancho / 2, right: sprite.ancho }[alineacion]
  ctx.drawImage(sprite.canvas, x - desplazamiento - MARGEN, y - sprite.alto / 2 - MARGEN)
}
