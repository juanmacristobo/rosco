import { CANVAS_ANCHO } from '@/app/lib/config'
import type { DisposicionPista } from './disposiciones'
import { COLOR_TEXTO } from './tema'
import { fuente, recortarTexto } from './texto'

const CENTRO_X = CANVAS_ANCHO / 2
const RELLENO = 24
const RADIO_ESQUINA = 28
const INTERLINEADO = 1.2
const COLOR_FONDO = 'rgba(0, 0, 0, 0.65)'

function partirEnLineas(ctx: CanvasRenderingContext2D, texto: string, anchoMax: number): string[] {
  const lineas: string[] = []
  let actual = ''

  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const candidata = actual ? `${actual} ${palabra}` : palabra
    if (actual && ctx.measureText(candidata).width > anchoMax) {
      lineas.push(actual)
      actual = palabra
    } else {
      actual = candidata
    }
  }

  return actual ? [...lineas, actual] : lineas
}

// Busca el tamaño más grande con el que entra. Si no entra ni con el mínimo,
// corta la última línea. Deja puesta en ctx la fuente elegida.
function acomodar(ctx: CanvasRenderingContext2D, texto: string, pista: DisposicionPista) {
  const anchoMax = pista.ancho - RELLENO * 2
  const altoMax = pista.alto - RELLENO * 2

  for (let tamano = pista.fuenteInicial; tamano >= pista.fuenteMinima; tamano -= 2) {
    ctx.font = fuente(tamano)
    const lineas = partirEnLineas(ctx, texto, anchoMax)
    const altoLinea = tamano * INTERLINEADO
    if (lineas.length <= pista.lineasMax && lineas.length * altoLinea <= altoMax) {
      return { lineas, altoLinea }
    }
  }

  ctx.font = fuente(pista.fuenteMinima)
  const lineas = partirEnLineas(ctx, texto, anchoMax)
  if (lineas.length > pista.lineasMax) {
    lineas.length = pista.lineasMax
    lineas[pista.lineasMax - 1] = recortarTexto(ctx, lineas[pista.lineasMax - 1], anchoMax)
  }
  return { lineas, altoLinea: pista.fuenteMinima * INTERLINEADO }
}

function dibujarFondo(ctx: CanvasRenderingContext2D, { y, ancho, alto }: DisposicionPista): void {
  const izquierda = CENTRO_X - ancho / 2
  const derecha = izquierda + ancho
  const abajo = y + alto

  ctx.beginPath()
  ctx.moveTo(izquierda + RADIO_ESQUINA, y)
  ctx.arcTo(derecha, y, derecha, abajo, RADIO_ESQUINA)
  ctx.arcTo(derecha, abajo, izquierda, abajo, RADIO_ESQUINA)
  ctx.arcTo(izquierda, abajo, izquierda, y, RADIO_ESQUINA)
  ctx.arcTo(izquierda, y, derecha, y, RADIO_ESQUINA)
  ctx.closePath()
  ctx.fillStyle = COLOR_FONDO
  ctx.fill()
}

export function dibujarPista(
  ctx: CanvasRenderingContext2D,
  texto: string,
  pista: DisposicionPista
): void {
  if (pista.conFondo) dibujarFondo(ctx, pista)

  const { lineas, altoLinea } = acomodar(ctx, texto, pista)
  const inicio = pista.y + pista.alto / 2 - (lineas.length * altoLinea) / 2 + altoLinea / 2

  ctx.fillStyle = COLOR_TEXTO
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  lineas.forEach((linea, indice) => ctx.fillText(linea, CENTRO_X, inicio + indice * altoLinea))
}
