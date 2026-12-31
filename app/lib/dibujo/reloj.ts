// El tiempo de quien juega: un número solo o adentro de un círculo que se vacía.

import { CANVAS_ANCHO } from '@/app/lib/config'
import { formatearTiempo } from '@/app/lib/formato'
import type { Animaciones } from './animaciones'
import type { DatosDibujo } from './datos'
import type { Disposicion, RelojCirculo, RelojTexto } from './disposiciones'
import { COLOR_ALERTA, COLOR_DESTACADO, COLOR_TEXTO, TEMA_RELOJ } from './tema'
import { ajustarTexto, dibujarTexto, fuente } from './texto'

const VUELTA = Math.PI * 2
const ARRIBA = -Math.PI / 2
const MARGEN = 48
// Lugar para la sombra.
const MARGEN_SPRITE = 24

function dibujarRelojTexto(
  ctx: CanvasRenderingContext2D,
  segundos: number,
  { y, tamano }: RelojTexto,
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

// Lo que no cambia en cada cuadro (sombras y degradado) se dibuja una sola vez.
const discos = new Map<number, HTMLCanvasElement>()
const nombres = new Map<string, HTMLCanvasElement>()

function crearDisco(radio: number): HTMLCanvasElement {
  const { grosorAnillo, anilloVacio, centro, borde, sombra } = TEMA_RELOJ
  const canvas = document.createElement('canvas')
  canvas.width = (radio + MARGEN_SPRITE) * 2
  canvas.height = canvas.width
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.translate(canvas.width / 2, canvas.height / 2)

  ctx.shadowColor = sombra
  ctx.shadowBlur = 14
  ctx.shadowOffsetY = 4
  ctx.fillStyle = anilloVacio
  ctx.beginPath()
  ctx.arc(0, 0, radio, 0, VUELTA)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  const interior = radio - radio * grosorAnillo
  const relleno = ctx.createRadialGradient(0, -interior * 0.5, 0, 0, -interior * 0.5, interior * 1.2)
  relleno.addColorStop(0, centro)
  relleno.addColorStop(1, borde)
  ctx.fillStyle = relleno
  ctx.beginPath()
  ctx.arc(0, 0, interior, 0, VUELTA)
  ctx.fill()
  return canvas
}

function crearNombre(nombre: string, { radio, nombreAnchoMax }: RelojCirculo): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const alto = Math.round(radio * 0.48)
  const { texto, tamano } = ajustarTexto(
    ctx,
    nombre.toUpperCase(),
    nombreAnchoMax - alto,
    Math.round(alto * 0.58),
    22
  )
  ctx.font = fuente(tamano)
  const ancho = Math.max(radio * 1.5, Math.ceil(ctx.measureText(texto).width) + alto)
  canvas.width = ancho + MARGEN_SPRITE * 2
  canvas.height = alto + MARGEN_SPRITE * 2
  ctx.translate(canvas.width / 2, canvas.height / 2)

  ctx.shadowColor = TEMA_RELOJ.sombra
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 3
  ctx.fillStyle = TEMA_RELOJ.fondoNombre
  ctx.beginPath()
  ctx.roundRect(-ancho / 2, -alto / 2, ancho, alto, alto / 2)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.lineWidth = 4
  ctx.strokeStyle = COLOR_TEXTO
  ctx.stroke()

  // Cambiar el tamaño del canvas borra la fuente.
  ctx.font = fuente(tamano)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = COLOR_TEXTO
  ctx.fillText(texto, 0, 2)
  return canvas
}

function dibujarCentrado(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number
): void {
  ctx.drawImage(sprite, x - sprite.width / 2, y - sprite.height / 2)
}

function dibujarRelojCirculo(
  ctx: CanvasRenderingContext2D,
  { segundos, segundosTotales, jugador }: DatosDibujo,
  lugar: RelojCirculo,
  { alerta, escala, segundosAnillo }: Animaciones['reloj']
): void {
  const { x, y, radio } = lugar
  const disco = discos.get(radio) ?? crearDisco(radio)
  discos.set(radio, disco)

  ctx.save()
  ctx.translate(x, y)
  ctx.scale(escala, escala)
  dibujarCentrado(ctx, disco, 0, 0)

  // Lo que queda. Se vacía desde arriba, en el sentido de las agujas del reloj.
  const queda = Math.min(1, Math.max(0, segundosAnillo / segundosTotales))
  const grosor = radio * TEMA_RELOJ.grosorAnillo
  ctx.lineWidth = grosor
  ctx.strokeStyle = TEMA_RELOJ.anillo
  ctx.beginPath()
  ctx.arc(0, 0, radio - grosor / 2, ARRIBA + VUELTA * (1 - queda), ARRIBA + VUELTA)
  ctx.stroke()

  // Con tres cifras el número va más chico, para que entre.
  const numero = String(segundos)
  ctx.font = fuente(Math.round(radio * (numero.length > 2 ? 0.74 : 0.95)))
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = TEMA_RELOJ.sombra
  ctx.fillText(numero, 0, radio * 0.04 + 4)
  ctx.fillStyle = alerta ? COLOR_DESTACADO : COLOR_TEXTO
  ctx.fillText(numero, 0, radio * 0.04)
  ctx.restore()

  if (!jugador) return
  const clave = `${radio}|${lugar.nombreAnchoMax}|${jugador}`
  const nombre = nombres.get(clave) ?? crearNombre(jugador, lugar)
  nombres.set(clave, nombre)
  dibujarCentrado(ctx, nombre, x, y + radio * 1.36)
}

export function dibujarReloj(
  ctx: CanvasRenderingContext2D,
  datos: DatosDibujo,
  animacion: Animaciones['reloj'],
  { reloj }: Disposicion
): void {
  if ('radio' in reloj) dibujarRelojCirculo(ctx, datos, reloj, animacion)
  else dibujarRelojTexto(ctx, datos.segundos, reloj, animacion)
}
