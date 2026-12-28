// El círculo de letras.

import { ALFABETO, CANVAS_ANCHO } from '@/app/lib/config'
import type { EstadoLetra } from '@/app/lib/juego/juego'
import type { LetraAnimada } from './animaciones'
import type { Disposicion } from './disposiciones'
import { TEMA } from './tema'

const VUELTA = Math.PI * 2

// Cada letra se dibuja una sola vez por estado y tamaño, y después se copia.
const sprites = new Map<string, HTMLCanvasElement>()

function crearSprite(
  letra: string,
  estado: EstadoLetra,
  activa: boolean,
  escala: number
): HTMLCanvasElement {
  const radio = activa ? TEMA.radio * TEMA.escalaActiva : TEMA.radio
  const borde = activa ? TEMA.bordeActivo : TEMA.borde
  const colores = TEMA.estados[estado]
  const margen = Math.ceil(borde.grosor / 2 + TEMA.sombra.difuminado + TEMA.sombra.offsetY + 2)
  const lado = Math.ceil((radio + margen) * 2)
  const centro = lado / 2

  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(lado * escala)
  canvas.height = canvas.width
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.scale(escala, escala)

  const trazarCirculo = () => {
    ctx.beginPath()
    ctx.arc(centro, centro, radio, 0, VUELTA)
  }

  // Relleno con degradado y sombra.
  ctx.save()
  ctx.shadowColor = TEMA.sombra.color
  ctx.shadowBlur = TEMA.sombra.difuminado
  ctx.shadowOffsetY = TEMA.sombra.offsetY
  const relleno = ctx.createRadialGradient(
    centro,
    centro - radio * 0.15,
    radio * 0.1,
    centro,
    centro,
    radio
  )
  relleno.addColorStop(0, colores.centro)
  relleno.addColorStop(1, colores.borde)
  ctx.fillStyle = relleno
  trazarCirculo()
  ctx.fill()
  ctx.restore()

  // Brillo en la parte de arriba.
  ctx.save()
  trazarCirculo()
  ctx.clip()
  const brillo = ctx.createLinearGradient(0, centro - radio, 0, centro + radio)
  brillo.addColorStop(0, TEMA.brillo.color)
  brillo.addColorStop(TEMA.brillo.hasta, TEMA.brillo.colorFin)
  ctx.fillStyle = brillo
  ctx.fillRect(centro - radio, centro - radio, radio * 2, radio * 2)
  ctx.restore()

  // Aro: fino y claro en reposo, dorado y grueso en la letra activa.
  ctx.lineWidth = borde.grosor
  ctx.strokeStyle = borde.color
  trazarCirculo()
  ctx.stroke()

  ctx.font = `bold ${Math.round(radio * TEMA.texto.escala)}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = TEMA.texto.color
  ctx.shadowColor = TEMA.texto.sombra.color
  ctx.shadowBlur = TEMA.texto.sombra.difuminado
  ctx.shadowOffsetY = TEMA.texto.sombra.offsetY
  ctx.fillText(letra, centro, centro + TEMA.texto.offsetY)

  return canvas
}

function obtenerSprite(
  letra: string,
  estado: EstadoLetra,
  activa: boolean,
  escala: number
): HTMLCanvasElement {
  const clave = `${letra}|${estado}|${activa}|${escala}`
  const sprite = sprites.get(clave) ?? crearSprite(letra, estado, activa, escala)
  sprites.set(clave, sprite)
  return sprite
}

function dibujarLetra(
  ctx: CanvasRenderingContext2D,
  letra: string,
  x: number,
  y: number,
  { estado, estadoAnterior, mezcla, escala, activa }: LetraAnimada,
  escalaLetra: number
): void {
  // El sprite de la letra activa ya viene agrandado.
  const factor = escala * (activa ? activa.pulso / TEMA.escalaActiva : 1)
  if (factor <= 0) return

  const dibujar = (deEstado: EstadoLetra) => {
    const sprite = obtenerSprite(letra, deEstado, activa !== null, escalaLetra)
    const lado = sprite.width * factor
    ctx.drawImage(sprite, x - lado / 2, y - lado / 2, lado, lado)
  }

  // Cambio de color: el estado nuevo aparece de a poco sobre el anterior.
  if (estadoAnterior) dibujar(estadoAnterior)
  ctx.globalAlpha = mezcla
  dibujar(estado)

  if (activa) {
    ctx.globalAlpha = activa.halo * 0.55
    ctx.lineWidth = 2
    ctx.strokeStyle = TEMA.bordeActivo.color
    ctx.beginPath()
    ctx.arc(x, y, TEMA.radio * escalaLetra * activa.pulso * escala + 3, 0, VUELTA)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

export function dibujarLetras(
  ctx: CanvasRenderingContext2D,
  letras: LetraAnimada[],
  { centroY, radio, escalaLetra }: Disposicion
): void {
  letras.forEach((animada, indice) => {
    const angulo = (VUELTA * indice) / ALFABETO.length - Math.PI / 2
    const x = CANVAS_ANCHO / 2 + radio * Math.cos(angulo)
    const y = centroY + radio * Math.sin(angulo)
    dibujarLetra(ctx, ALFABETO[indice], x, y, animada, escalaLetra)
  })
}
