import {
  actualizarAnimaciones,
  type Animaciones,
  type LetraAnimada,
} from './animaciones'
import {
  ALFABETO,
  CANVAS_ALTO,
  CANVAS_ANCHO,
  LETRA_RADIO,
  ROSCO_CENTRO_X,
  ROSCO_CENTRO_Y,
  ROSCO_RADIO,
} from './config'
import type { EstadoLetra, FaseJuego, ResultadoJuego } from './juego'

export type MarcadorJugador = {
  nombre: string
  segundos: number
  enTurno: boolean
}

export type DatosDibujo = {
  estados: EstadoLetra[]
  letraActiva: number
  jugador: string
  // Modo equipos: integrante que responde la letra actual.
  responde: string | null
  segundos: number
  pista: string
  fase: FaseJuego
  marcador: MarcadorJugador[]
  cartel: string | null
  cuentaRegresiva: number | null
  resultados: ResultadoJuego | null
}

// Dónde va cada cosa. La del celular deja lugar abajo para la pista; la de la
// tele usa todo el alto para el rosco y pone la pista adentro.
export type Disposicion = {
  centroY: number
  radio: number
  // Tamaño de las letras respecto de TEMA.radio.
  escalaLetra: number
  jugadorAnchoMax: number
  marcadorNombreAnchoMax: number
  respondeAnchoMax: number
  pista: {
    y: number
    ancho: number
    alto: number
    fuenteInicial: number
    fuenteMinima: number
    lineasMax: number
    conFondo: boolean
  }
  // Sin cámara: color de fondo en lugar del video.
  fondo?: string
  // Sin cámara: el cartel de turno y la cuenta regresiva van a un costado, para
  // no tapar la pista, que está adentro del rosco.
  turnoAlCostado?: { x: number; ancho: number }
}

// Rosco: todo el aspecto visual de las letras se ajusta desde este objeto.
export type TemaRosco = {
  radio: number
  escalaActiva: number
  tipografia: string
  letra: {
    peso: string
    escala: number
    color: string
    offsetY: number
    sombra: string
    sombraDifuminado: number
    sombraOffsetY: number
  }
  borde: { color: string; grosor: number }
  bordeActivo: { color: string; grosor: number }
  // La sombra se usa solo al pre-renderizar los sprites, nunca por frame.
  sombra: { color: string; difuminado: number; offsetY: number }
  brillo: { color: string; colorFin: string; hasta: number }
  estados: Record<EstadoLetra, { centro: string; borde: string }>
}

export const TEMA: TemaRosco = {
  radio: LETRA_RADIO,
  escalaActiva: 1.25,
  tipografia: 'sans-serif',
  letra: {
    peso: 'bold',
    escala: 0.92,
    color: '#ffffff',
    offsetY: 1,
    sombra: 'rgba(0, 0, 0, 0.3)',
    sombraDifuminado: 4,
    sombraOffsetY: 2,
  },
  borde: { color: 'rgba(255, 226, 163, 0.95)', grosor: 2.5 },
  bordeActivo: { color: '#ffd75e', grosor: 7 },
  sombra: { color: 'rgba(0, 0, 0, 0.45)', difuminado: 10, offsetY: 4 },
  brillo: {
    color: 'rgba(255, 255, 255, 0.24)',
    colorFin: 'rgba(255, 255, 255, 0)',
    hasta: 0.58,
  },
  estados: {
    pendiente: { centro: '#2f6ae0', borde: '#123a8f' },
    correcta: { centro: '#4bdc7a', borde: '#128a3c' },
    error: { centro: '#ff5a66', borde: '#a11224' },
    pasapalabra: { centro: '#ffd257', borde: '#a87200' },
  },
}


// Textos superiores
const COLOR_TEXTO = '#ffffff'
const COLOR_TEXTO_SECUNDARIO = 'rgba(255, 255, 255, 0.75)'
const COLOR_DESTACADO = '#ffd60a'
const COLOR_RELOJ_ALERTA = '#ff3b30'
const COLOR_CONTORNO = 'rgba(0, 0, 0, 0.85)'
const GROSOR_CONTORNO = 8
const MARGEN_TEXTO = 48
const JUGADOR_X = MARGEN_TEXTO
const JUGADOR_Y = 64
const RELOJ_X = CANVAS_ANCHO - MARGEN_TEXTO
const RELOJ_Y = 80
const TAM_JUGADOR = 52
const TAM_JUGADOR_MIN = 34
const FUENTE_RELOJ = 'bold 84px sans-serif'

// Marcador
const MARCADOR_X = MARGEN_TEXTO
const MARCADOR_Y = 124
const MARCADOR_ALTO = 36
const FUENTE_MARCADOR = 'bold 26px sans-serif'

// Cuadro de la pista
const PISTA_CENTRO_X = 960
const PISTA_PADDING = 24
const PISTA_RADIO_ESQUINA = 28
const PISTA_INTERLINEADO = 1.2
const COLOR_FONDO_PISTA = 'rgba(0, 0, 0, 0.65)'

export const COLOR_FONDO_SIN_CAMARA = '#0b1026'

export const DISPOSICION_CELULAR: Disposicion = {
  centroY: ROSCO_CENTRO_Y,
  radio: ROSCO_RADIO,
  escalaLetra: 1,
  // El nombre de arriba no puede pisar el rosco (la Z empieza cerca de x = 840).
  jugadorAnchoMax: 740,
  marcadorNombreAnchoMax: 430,
  // La letra más a la izquierda del rosco arranca cerca de x = 568.
  respondeAnchoMax: 500,
  pista: {
    y: 872,
    ancho: 1400,
    alto: 170,
    fuenteInicial: 44,
    fuenteMinima: 32,
    lineasMax: 3,
    conFondo: true,
  },
}

export const DISPOSICION_TV: Disposicion = {
  centroY: CANVAS_ALTO / 2,
  radio: 468,
  escalaLetra: 1.5,
  // El rosco es más ancho: los textos de la izquierda tienen menos lugar.
  jugadorAnchoMax: 560,
  marcadorNombreAnchoMax: 270,
  respondeAnchoMax: 380,
  pista: {
    y: CANVAS_ALTO / 2 - 230,
    ancho: 740,
    alto: 460,
    fuenteInicial: 64,
    fuenteMinima: 34,
    lineasMax: 8,
    conFondo: false,
  },
}

// Jugar sin cámara: el rosco usa casi todo el alto y la pista va grande adentro.
// Debajo de la pista queda lugar para la respuesta del operador, y a los
// costados para los botones.
export const DISPOSICION_SIN_CAMARA: Disposicion = {
  centroY: CANVAS_ALTO / 2,
  radio: 440,
  escalaLetra: 1.4,
  jugadorAnchoMax: 600,
  marcadorNombreAnchoMax: 290,
  respondeAnchoMax: 400,
  pista: {
    y: CANVAS_ALTO / 2 - 230,
    ancho: 680,
    alto: 350,
    fuenteInicial: 64,
    fuenteMinima: 34,
    lineasMax: 7,
    conFondo: false,
  },
  fondo: COLOR_FONDO_SIN_CAMARA,
  turnoAlCostado: { x: 1670, ancho: 420 },
}

// Cuenta regresiva y carteles
const COLOR_FONDO_OSCURO = 'rgba(0, 0, 0, 0.55)'
const CARTEL_Y = 300
const CARTEL_ESPERA_Y = 540
const FUENTE_CARTEL = 'bold 78px sans-serif'
const FUENTE_CARTEL_ESPERA = 'bold 84px sans-serif'
const FUENTE_CUENTA = 'bold 300px sans-serif'
const CUENTA_Y = 610

// Resultados
const COLOR_FONDO_RESULTADOS = 'rgba(0, 0, 0, 0.88)'
const RESULTADOS_TITULO_Y = 150
const RESULTADOS_INICIO_Y = 300
const RESULTADOS_ALTO_LINEA = 84
const RESULTADOS_NOMBRE_X = 360
const RESULTADOS_ACIERTOS_X = 1120
const RESULTADOS_ERRORES_X = 1360
const RESULTADOS_TIEMPO_X = 1780
const RESULTADOS_MENSAJE_Y = 860
const RESULTADOS_MENSAJE_Y_SIN_CAMARA = 700
const TAM_RESULTADOS = 44
const TAM_RESULTADOS_MIN = 30
const RESULTADOS_NOMBRE_ANCHO_MAX = RESULTADOS_ACIERTOS_X - RESULTADOS_NOMBRE_X - 40
const TAM_MENSAJE = 72
const TAM_MENSAJE_MIN = 44
const MENSAJE_ANCHO_MAX = CANVAS_ANCHO - MARGEN_TEXTO * 2

const ESTADOS_LETRA: EstadoLetra[] = [
  'pendiente',
  'correcta',
  'error',
  'pasapalabra',
]

type SpriteLetra = { canvas: HTMLCanvasElement; lado: number }

let cacheSprites: { firma: string; sprites: Map<string, SpriteLetra> } | null = null

function claveSprite(letra: string, estado: EstadoLetra, activa: boolean) {
  return `${letra}|${estado}|${activa ? 'activa' : 'normal'}`
}

function crearSprite(
  letra: string,
  estado: EstadoLetra,
  activa: boolean,
  escala: number
): SpriteLetra {
  const radio = activa ? TEMA.radio * TEMA.escalaActiva : TEMA.radio
  const grosorBorde = activa ? TEMA.bordeActivo.grosor : TEMA.borde.grosor
  const margen = Math.ceil(
    grosorBorde / 2 +
      TEMA.sombra.difuminado +
      Math.max(0, TEMA.sombra.offsetY) +
      2
  )
  const lado = Math.ceil((radio + margen) * 2)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(lado * escala)
  canvas.height = canvas.width

  const c = canvas.getContext('2d')
  if (!c) return { canvas, lado: canvas.width }
  c.scale(escala, escala)

  const cx = lado / 2
  const cy = lado / 2
  const colores = TEMA.estados[estado]

  // Relleno con degradado radial y sombra (solo al pre-renderizar).
  c.save()
  c.shadowColor = TEMA.sombra.color
  c.shadowBlur = TEMA.sombra.difuminado
  c.shadowOffsetY = TEMA.sombra.offsetY
  const degradado = c.createRadialGradient(
    cx,
    cy - radio * 0.15,
    radio * 0.1,
    cx,
    cy,
    radio
  )
  degradado.addColorStop(0, colores.centro)
  degradado.addColorStop(1, colores.borde)
  c.fillStyle = degradado
  c.beginPath()
  c.arc(cx, cy, radio, 0, Math.PI * 2)
  c.fill()
  c.restore()

  // Leve brillo interno en la parte superior.
  c.save()
  c.beginPath()
  c.arc(cx, cy, radio, 0, Math.PI * 2)
  c.clip()
  const brillo = c.createLinearGradient(0, cy - radio, 0, cy + radio)
  brillo.addColorStop(0, TEMA.brillo.color)
  brillo.addColorStop(TEMA.brillo.hasta, TEMA.brillo.colorFin)
  c.fillStyle = brillo
  c.fillRect(cx - radio, cy - radio, radio * 2, radio * 2)
  c.restore()

  // Aro exterior: fino y claro en reposo, dorado y grueso en la letra activa.
  c.lineWidth = grosorBorde
  c.strokeStyle = activa ? TEMA.bordeActivo.color : TEMA.borde.color
  c.beginPath()
  c.arc(cx, cy, radio, 0, Math.PI * 2)
  c.stroke()

  // Letra blanca centrada.
  c.font = `${TEMA.letra.peso} ${Math.round(
    radio * TEMA.letra.escala
  )}px ${TEMA.tipografia}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = TEMA.letra.color
  if (TEMA.letra.sombraDifuminado > 0) {
    c.shadowColor = TEMA.letra.sombra
    c.shadowBlur = TEMA.letra.sombraDifuminado
    c.shadowOffsetY = TEMA.letra.sombraOffsetY
  }
  c.fillText(letra, cx, cy + TEMA.letra.offsetY)
  c.shadowBlur = 0
  c.shadowColor = 'transparent'

  return { canvas, lado: canvas.width }
}

// Los sprites se generan una sola vez y se rehacen solo si cambia TEMA o la escala.
function asegurarSprites(escala: number): Map<string, SpriteLetra> | null {
  if (typeof document === 'undefined') return null

  const firma = `${escala}|${JSON.stringify(TEMA)}`
  if (cacheSprites && cacheSprites.firma === firma) return cacheSprites.sprites

  const sprites = new Map<string, SpriteLetra>()
  for (const letra of ALFABETO) {
    for (const estado of ESTADOS_LETRA) {
      sprites.set(
        claveSprite(letra, estado, false),
        crearSprite(letra, estado, false, escala)
      )
      sprites.set(
        claveSprite(letra, estado, true),
        crearSprite(letra, estado, true, escala)
      )
    }
  }

  cacheSprites = { firma, sprites }
  return sprites
}

function dibujarVideoCover(ctx: CanvasRenderingContext2D, video: HTMLVideoElement) {
  const ancho = CANVAS_ANCHO
  const alto = CANVAS_ALTO

  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, ancho, alto)
    return
  }

  // Funciona tanto con streams verticales como horizontales: se escala al
  // máximo y se recorta centrado, sin deformar.
  const escala = Math.max(ancho / video.videoWidth, alto / video.videoHeight)
  const dibujoAncho = video.videoWidth * escala
  const dibujoAlto = video.videoHeight * escala
  const x = (ancho - dibujoAncho) / 2
  const y = (alto - dibujoAlto) / 2

  ctx.drawImage(video, x, y, dibujoAncho, dibujoAlto)
}

function dibujarSprite(
  ctx: CanvasRenderingContext2D,
  sprite: SpriteLetra,
  x: number,
  y: number,
  escala: number
) {
  if (escala <= 0) return

  const lado = sprite.lado * escala
  ctx.drawImage(sprite.canvas, x - lado / 2, y - lado / 2, lado, lado)
}

function dibujarLetra(
  ctx: CanvasRenderingContext2D,
  letra: string,
  x: number,
  y: number,
  info: LetraAnimada,
  sprites: Map<string, SpriteLetra>,
  escalaLetra: number
) {
  const factorActiva = info.activa ? info.pulso / TEMA.escalaActiva : 1
  const escala = info.escala * factorActiva
  if (escala <= 0) return

  // Transición de color: el estado anterior queda debajo y el nuevo se
  // dibuja encima con globalAlpha creciente.
  if (info.estadoAnterior) {
    const anterior = sprites.get(
      claveSprite(letra, info.estadoAnterior, info.activa)
    )
    if (anterior) dibujarSprite(ctx, anterior, x, y, escala)
  }

  const actual = sprites.get(claveSprite(letra, info.estado, info.activa))
  if (actual) {
    ctx.globalAlpha = info.estadoAnterior ? info.mezcla : 1
    dibujarSprite(ctx, actual, x, y, escala)
    ctx.globalAlpha = 1
  }

  // Aro luminoso que respira junto con el pulso de la letra activa.
  if (info.activa && info.halo > 0) {
    const radio = TEMA.radio * escalaLetra * info.pulso * info.escala
    ctx.globalAlpha = info.halo * 0.55
    ctx.lineWidth = 2
    ctx.strokeStyle = TEMA.bordeActivo.color
    ctx.beginPath()
    ctx.arc(x, y, radio + 3, 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
}

function dibujarRosco(
  ctx: CanvasRenderingContext2D,
  anim: Animaciones,
  disposicion: Disposicion
) {
  const total = ALFABETO.length
  if (total === 0) return

  const sprites = asegurarSprites(disposicion.escalaLetra)
  if (!sprites) return

  for (let i = 0; i < total; i += 1) {
    const angulo = -Math.PI / 2 + (Math.PI * 2 * i) / total
    const x = ROSCO_CENTRO_X + disposicion.radio * Math.cos(angulo)
    const y = disposicion.centroY + disposicion.radio * Math.sin(angulo)

    const info = anim.letras[i]
    if (info) dibujarLetra(ctx, ALFABETO[i], x, y, info, sprites, disposicion.escalaLetra)
  }
}

type SpriteTexto = {
  canvas: HTMLCanvasElement
  ancho: number
  alto: number
  margen: number
}

// Margen alrededor del texto para que entren el contorno y la sombra.
const MARGEN_SPRITE_TEXTO = GROSOR_CONTORNO + 24
const MAX_SPRITES_TEXTO = 300

// El contorno con sombra difuminada es de lo más caro de dibujar en canvas.
// Cada texto se dibuja una sola vez en un canvas aparte y después se copia.
const cacheTextos = new Map<string, SpriteTexto>()

function crearSpriteTexto(
  texto: string,
  fuente: string,
  color: string
): SpriteTexto | null {
  if (typeof document === 'undefined') return null

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.font = fuente
  const ancho = Math.ceil(ctx.measureText(texto).width)
  const tamano = Number(/(\d+)px/.exec(fuente)?.[1] ?? 40)
  const margen = MARGEN_SPRITE_TEXTO
  const alto = Math.ceil(tamano * 1.4)

  canvas.width = ancho + margen * 2
  canvas.height = alto + margen * 2

  ctx.font = fuente
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.miterLimit = 2
  ctx.shadowColor = COLOR_CONTORNO
  ctx.shadowBlur = 10
  ctx.lineWidth = GROSOR_CONTORNO
  ctx.strokeStyle = COLOR_CONTORNO
  ctx.strokeText(texto, margen, margen + alto / 2)
  ctx.shadowBlur = 0
  ctx.fillStyle = color
  ctx.fillText(texto, margen, margen + alto / 2)

  return { canvas, ancho, alto, margen }
}

// Usa la fuente que tenga ctx.font en ese momento, igual que fillText.
function dibujarTextoConContorno(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  alineacion: CanvasTextAlign,
  color: string = COLOR_TEXTO
) {
  if (!texto) return

  const fuente = ctx.font
  const clave = `${fuente}|${color}|${texto}`
  let sprite = cacheTextos.get(clave)

  if (!sprite) {
    const nuevo = crearSpriteTexto(texto, fuente, color)
    if (!nuevo) return
    if (cacheTextos.size >= MAX_SPRITES_TEXTO) cacheTextos.clear()
    cacheTextos.set(clave, nuevo)
    sprite = nuevo
  }

  const desplazamiento =
    alineacion === 'center'
      ? sprite.ancho / 2
      : alineacion === 'right' || alineacion === 'end'
        ? sprite.ancho
        : 0

  ctx.drawImage(
    sprite.canvas,
    x - desplazamiento - sprite.margen,
    y - sprite.alto / 2 - sprite.margen
  )
}

function formatearReloj(segundos: number) {
  const total = Math.max(0, Math.floor(segundos))
  const minutos = Math.floor(total / 60)
  const resto = total % 60
  return `${String(minutos).padStart(2, '0')}:${String(resto).padStart(2, '0')}`
}

type TextoAjustado = { texto: string; fuente: string }

// Cache de medidas: los nombres no cambian entre frames, así que no se mide
// el texto en cada uno.
const cacheAjustes = new Map<string, TextoAjustado>()

// Achica la fuente hasta que el texto entre en anchoMax; si ni con el tamaño
// mínimo entra, lo corta con "…". Deja ctx.font con la fuente elegida.
function ajustarTexto(
  ctx: CanvasRenderingContext2D,
  texto: string,
  anchoMax: number,
  tamInicial: number,
  tamMinimo: number = tamInicial
): string {
  const clave = `${texto}|${anchoMax}|${tamInicial}|${tamMinimo}`
  const guardado = cacheAjustes.get(clave)
  if (guardado) {
    ctx.font = guardado.fuente
    return guardado.texto
  }

  let resultado: TextoAjustado | null = null

  for (let tam = tamInicial; tam >= tamMinimo; tam -= 2) {
    ctx.font = `bold ${tam}px sans-serif`
    if (ctx.measureText(texto).width <= anchoMax) {
      resultado = { texto, fuente: ctx.font }
      break
    }
  }

  if (!resultado) {
    ctx.font = `bold ${tamMinimo}px sans-serif`
    let recortado = texto
    while (
      recortado.length > 0 &&
      ctx.measureText(`${recortado}…`).width > anchoMax
    ) {
      recortado = recortado.slice(0, -1)
    }
    resultado = { texto: `${recortado.trimEnd()}…`, fuente: ctx.font }
  }

  if (cacheAjustes.size > 200) cacheAjustes.clear()
  cacheAjustes.set(clave, resultado)
  ctx.font = resultado.fuente
  return resultado.texto
}

function plural(cantidad: number, singular: string, pluralTexto: string) {
  return `${cantidad} ${cantidad === 1 ? singular : pluralTexto}`
}

function envolverTexto(ctx: CanvasRenderingContext2D, texto: string, anchoMax: number) {
  const palabras = texto.split(/\s+/).filter(Boolean)
  const lineas: string[] = []
  let lineaActual = ''

  for (const palabra of palabras) {
    const candidata = lineaActual ? `${lineaActual} ${palabra}` : palabra
    if (ctx.measureText(candidata).width <= anchoMax || !lineaActual) {
      lineaActual = candidata
      continue
    }

    lineas.push(lineaActual)
    lineaActual = palabra
  }

  if (lineaActual) lineas.push(lineaActual)
  return lineas
}

function recortarLineas(
  ctx: CanvasRenderingContext2D,
  lineas: string[],
  anchoMax: number,
  lineasMax: number
) {
  if (lineas.length <= lineasMax) return lineas

  const recortadas = lineas.slice(0, lineasMax)
  let ultima = recortadas[lineasMax - 1]
  while (ultima.length > 0 && ctx.measureText(`${ultima}…`).width > anchoMax) {
    ultima = ultima.slice(0, -1)
  }
  recortadas[lineasMax - 1] = `${ultima.trimEnd()}…`
  return recortadas
}

function calcularDisposicionPista(
  ctx: CanvasRenderingContext2D,
  texto: string,
  pista: Disposicion['pista']
) {
  const anchoMax = pista.ancho - PISTA_PADDING * 2
  const altoMax = pista.alto - PISTA_PADDING * 2

  for (let tam = pista.fuenteInicial; tam >= pista.fuenteMinima; tam -= 2) {
    ctx.font = `bold ${tam}px sans-serif`
    const lineas = envolverTexto(ctx, texto, anchoMax)
    const altoLinea = tam * PISTA_INTERLINEADO

    if (lineas.length <= pista.lineasMax && lineas.length * altoLinea <= altoMax) {
      return { lineas, altoLinea }
    }
  }

  const tam = pista.fuenteMinima
  ctx.font = `bold ${tam}px sans-serif`
  const lineas = recortarLineas(ctx, envolverTexto(ctx, texto, anchoMax), anchoMax, pista.lineasMax)

  return { lineas, altoLinea: tam * PISTA_INTERLINEADO }
}

function caminoRectanguloRedondeado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ancho: number,
  alto: number,
  radio: number
) {
  const r = Math.min(radio, ancho / 2, alto / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + ancho, y, x + ancho, y + alto, r)
  ctx.arcTo(x + ancho, y + alto, x, y + alto, r)
  ctx.arcTo(x, y + alto, x, y, r)
  ctx.arcTo(x, y, x + ancho, y, r)
  ctx.closePath()
}

function dibujarCuadroPista(
  ctx: CanvasRenderingContext2D,
  texto: string,
  pista: Disposicion['pista']
) {
  if (pista.conFondo) {
    caminoRectanguloRedondeado(
      ctx,
      PISTA_CENTRO_X - pista.ancho / 2,
      pista.y,
      pista.ancho,
      pista.alto,
      PISTA_RADIO_ESQUINA
    )
    ctx.fillStyle = COLOR_FONDO_PISTA
    ctx.fill()
  }

  const { lineas, altoLinea } = calcularDisposicionPista(ctx, texto, pista)
  if (lineas.length === 0) return

  const altoTotal = lineas.length * altoLinea
  const yInicio = pista.y + pista.alto / 2 - altoTotal / 2 + altoLinea / 2

  ctx.fillStyle = COLOR_TEXTO
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  lineas.forEach((linea, indice) => {
    ctx.fillText(linea, PISTA_CENTRO_X, yInicio + indice * altoLinea)
  })
}

function dibujarMarcador(
  ctx: CanvasRenderingContext2D,
  marcador: MarcadorJugador[],
  nombreAnchoMax: number
) {
  marcador.forEach((jugador, indice) => {
    const y = MARCADOR_Y + indice * MARCADOR_ALTO
    const prefijo = jugador.enTurno ? '▶ ' : '   '
    const nombre = ajustarTexto(ctx, jugador.nombre, nombreAnchoMax, 26)
    ctx.font = FUENTE_MARCADOR
    const texto = `${prefijo}${nombre}  ${formatearReloj(jugador.segundos)}`
    dibujarTextoConContorno(
      ctx,
      texto,
      MARCADOR_X,
      y,
      'left',
      jugador.enTurno ? COLOR_DESTACADO : COLOR_TEXTO_SECUNDARIO
    )
  })
}

function dibujarTextos(
  ctx: CanvasRenderingContext2D,
  datos: DatosDibujo,
  anim: Animaciones,
  disposicion: Disposicion
) {
  const jugador = ajustarTexto(
    ctx,
    datos.jugador,
    disposicion.jugadorAnchoMax,
    TAM_JUGADOR,
    TAM_JUGADOR_MIN
  )
  dibujarTextoConContorno(ctx, jugador, JUGADOR_X, JUGADOR_Y, 'left')

  ctx.save()
  ctx.translate(RELOJ_X, RELOJ_Y)
  ctx.scale(anim.reloj.escala, anim.reloj.escala)
  ctx.font = FUENTE_RELOJ
  dibujarTextoConContorno(
    ctx,
    formatearReloj(datos.segundos),
    0,
    0,
    'right',
    anim.reloj.alerta ? COLOR_RELOJ_ALERTA : COLOR_TEXTO
  )
  ctx.restore()

  dibujarMarcador(ctx, datos.marcador, disposicion.marcadorNombreAnchoMax)
  // Sin cámara, antes de empezar va el botón de iniciar en el lugar de la pista.
  const mostrarPista = !(disposicion.turnoAlCostado && datos.fase === 'listo')
  if (datos.pista && mostrarPista) dibujarCuadroPista(ctx, datos.pista, disposicion.pista)

  if (datos.responde && datos.fase === 'jugando') {
    // Debajo del marcador, a la izquierda: no pisa el rosco ni la pista.
    const y = MARCADOR_Y + datos.marcador.length * MARCADOR_ALTO + 36
    const texto = ajustarTexto(ctx, `Responde: ${datos.responde}`, disposicion.respondeAnchoMax, 40, 26)
    dibujarTextoConContorno(ctx, texto, MARCADOR_X, y, 'left', COLOR_DESTACADO)
  }
}

// Modo equipos: quién responde la primera letra del turno, debajo del cartel.
function dibujarRespondeCartel(ctx: CanvasRenderingContext2D, datos: DatosDibujo, y: number) {
  if (!datos.responde) return
  const texto = ajustarTexto(ctx, `Responde: ${datos.responde}`, CANVAS_ANCHO - 200, 60, 36)
  dibujarTextoConContorno(ctx, texto, CANVAS_ANCHO / 2, y, 'center', COLOR_DESTACADO)
}

function dibujarCartel(
  ctx: CanvasRenderingContext2D,
  datos: DatosDibujo,
  anim: Animaciones,
  costado: Disposicion['turnoAlCostado']
) {
  if (!datos.cartel) return

  ctx.save()
  ctx.globalAlpha = anim.cartel.alfa

  if (costado) {
    // Esperando el turno no hace falta: el botón ya dice de quién es.
    if (datos.fase === 'cuentaRegresiva') {
      const { x, ancho } = costado
      const y = 350 + anim.cartel.desplazamiento
      const cartel = ajustarTexto(ctx, datos.cartel, ancho, 60, 30)
      dibujarTextoConContorno(ctx, cartel, x, y, 'center')
      if (datos.responde) {
        const responde = ajustarTexto(ctx, `Responde: ${datos.responde}`, ancho, 44, 26)
        dibujarTextoConContorno(ctx, responde, x, y + 70, 'center', COLOR_DESTACADO)
      }
    }
    ctx.restore()
    return
  }

  if (datos.fase === 'cuentaRegresiva') {
    ctx.fillStyle = COLOR_FONDO_OSCURO
    ctx.fillRect(0, 0, CANVAS_ANCHO, CANVAS_ALTO)
    ctx.font = FUENTE_CARTEL
    dibujarTextoConContorno(
      ctx,
      datos.cartel,
      CANVAS_ANCHO / 2,
      CARTEL_Y + anim.cartel.desplazamiento,
      'center'
    )
    dibujarRespondeCartel(ctx, datos, CARTEL_Y + 100 + anim.cartel.desplazamiento)
  }

  if (datos.fase === 'esperandoTurno') {
    ctx.font = FUENTE_CARTEL_ESPERA
    dibujarTextoConContorno(
      ctx,
      datos.cartel,
      CANVAS_ANCHO / 2,
      CARTEL_ESPERA_Y + anim.cartel.desplazamiento,
      'center'
    )
    dibujarRespondeCartel(ctx, datos, CARTEL_ESPERA_Y + 100 + anim.cartel.desplazamiento)
  }

  ctx.restore()
}

function dibujarCuentaRegresiva(
  ctx: CanvasRenderingContext2D,
  datos: DatosDibujo,
  anim: Animaciones,
  costado: Disposicion['turnoAlCostado']
) {
  if (datos.cuentaRegresiva === null) return

  ctx.save()
  ctx.translate(costado?.x ?? CANVAS_ANCHO / 2, CUENTA_Y)
  ctx.scale(anim.cuenta.escala, anim.cuenta.escala)
  ctx.font = FUENTE_CUENTA
  dibujarTextoConContorno(ctx, String(datos.cuentaRegresiva), 0, 0, 'center')
  ctx.restore()
}

function dibujarResultados(
  ctx: CanvasRenderingContext2D,
  datos: DatosDibujo,
  anim: Animaciones,
  sinCamara: boolean
) {
  if (!sinCamara) {
    ctx.fillStyle = COLOR_FONDO_RESULTADOS
    ctx.fillRect(0, 0, CANVAS_ANCHO, CANVAS_ALTO)
  }

  ctx.font = 'bold 76px sans-serif'
  dibujarTextoConContorno(ctx, 'Resultados', CANVAS_ANCHO / 2, RESULTADOS_TITULO_Y, 'center')

  const resultados = datos.resultados
  if (!resultados) return

  resultados.filas.forEach((fila, indice) => {
    const y = RESULTADOS_INICIO_Y + indice * RESULTADOS_ALTO_LINEA
    const destacado = !resultados.empate && fila.nombre === resultados.ganador
    const color = destacado ? COLOR_DESTACADO : COLOR_TEXTO

    ctx.save()
    ctx.globalAlpha = anim.resultados.alfaFilas[indice] ?? 1

    const nombre = ajustarTexto(
      ctx,
      `${indice + 1}. ${fila.nombre}`,
      RESULTADOS_NOMBRE_ANCHO_MAX,
      TAM_RESULTADOS,
      TAM_RESULTADOS_MIN
    )
    dibujarTextoConContorno(
      ctx,
      nombre,
      RESULTADOS_NOMBRE_X,
      y,
      'left',
      color
    )
    if (fila.integrantes && fila.integrantes.length > 0) {
      const integrantes = ajustarTexto(
        ctx,
        fila.integrantes.join(', '),
        RESULTADOS_NOMBRE_ANCHO_MAX,
        24,
        18
      )
      dibujarTextoConContorno(
        ctx,
        integrantes,
        RESULTADOS_NOMBRE_X + 40,
        y + 40,
        'left',
        COLOR_TEXTO_SECUNDARIO
      )
    }
    ctx.font = `bold ${TAM_RESULTADOS}px sans-serif`
    dibujarTextoConContorno(
      ctx,
      plural(fila.aciertos, 'acierto', 'aciertos'),
      RESULTADOS_ACIERTOS_X,
      y,
      'left',
      color
    )
    dibujarTextoConContorno(
      ctx,
      plural(fila.errores, 'error', 'errores'),
      RESULTADOS_ERRORES_X,
      y,
      'left',
      color
    )
    dibujarTextoConContorno(
      ctx,
      formatearReloj(Math.ceil(fila.tiempoRestanteMs / 1000)),
      RESULTADOS_TIEMPO_X,
      y,
      'right',
      color
    )

    ctx.restore()
  })

  const mensaje =
    resultados.filas.length === 0
      ? 'Sin jugadores'
      : resultados.empate
        ? 'Empate'
        : `Gana ${resultados.ganador}`

  const mensajeAjustado = ajustarTexto(
    ctx,
    mensaje,
    MENSAJE_ANCHO_MAX,
    TAM_MENSAJE,
    TAM_MENSAJE_MIN
  )
  dibujarTextoConContorno(
    ctx,
    mensajeAjustado,
    CANVAS_ANCHO / 2,
    sinCamara ? RESULTADOS_MENSAJE_Y_SIN_CAMARA : RESULTADOS_MENSAJE_Y,
    'center',
    resultados.empate ? COLOR_TEXTO : COLOR_DESTACADO
  )
}

export function dibujarFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  datos: DatosDibujo,
  disposicion: Disposicion = DISPOSICION_CELULAR
) {
  const anim = actualizarAnimaciones(datos)

  ctx.clearRect(0, 0, CANVAS_ANCHO, CANVAS_ALTO)
  if (disposicion.fondo) {
    ctx.fillStyle = disposicion.fondo
    ctx.fillRect(0, 0, CANVAS_ANCHO, CANVAS_ALTO)
  } else {
    dibujarVideoCover(ctx, video)
  }

  if (datos.fase !== 'fin') {
    dibujarRosco(ctx, anim, disposicion)
    dibujarTextos(ctx, datos, anim, disposicion)
    dibujarCartel(ctx, datos, anim, disposicion.turnoAlCostado)
    dibujarCuentaRegresiva(ctx, datos, anim, disposicion.turnoAlCostado)
  } else {
    dibujarResultados(ctx, datos, anim, Boolean(disposicion.fondo))
  }

  ctx.shadowBlur = 0
  ctx.shadowColor = 'transparent'
}
