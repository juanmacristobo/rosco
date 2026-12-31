// Efectos de sonido: cada uno sale de su archivo en /sonidos o, si no está, se
// genera con osciladores.

import {
  GANANCIA_SONIDOS_GRABACION,
  GANANCIA_SONIDOS_PARLANTE,
  GANANCIA_SONIDOS_PARLANTE_SIN_ECO,
} from '@/app/lib/config'
import { anotarDiagnostico } from '@/app/lib/diagnostico'
import { cargarPreferencias, type ModoEfectos } from '@/app/lib/preferencias'

export const NOMBRES_SONIDOS = [
  'acierto',
  'error',
  'pasapalabra',
  'tic',
  'ya',
  'tiempoAgotado',
  'fin',
] as const

export type NombreSonido = (typeof NOMBRES_SONIDOS)[number]

export type Sonidos = {
  reproducir: (nombre: NombreSonido) => void
  // La música de fondo del turno, en loop. Repetir el mismo pedido no la reinicia.
  musica: (suena: boolean) => void
  // Con auriculares, el micrófono no oye los efectos.
  ajustarModo: (modo: ModoEfectos, conAuriculares?: boolean) => void
  // Si cancela el eco, el micrófono tampoco oye lo que sale por el parlante.
  ajustarMicrofono: (cancelaEco: boolean) => void
}

type Nota = {
  frecuencia: number
  frecuenciaFinal?: number
  inicio: number
  duracion: number
  tipo: OscillatorType
  volumen: number
}

// Volumen relativo por efecto (1 = sin cambios). Los agudos se bajan más: el
// parlante del teléfono los reproduce mucho más fuerte que a los graves.
const VOLUMEN_SONIDO: Partial<Record<NombreSonido, number>> = {
  acierto: 0.045,
  tic: 0.11,
  ya: 0.13,
}

// Los que el micrófono capta claros del parlante. Si además se mezclaran en el
// video, se oirían dos veces: la del micrófono llega unas centésimas después.
// Si el micrófono no oye el parlante (auriculares o eco cancelado) se mezclan
// igual, con este volumen: el del parlante es tan bajo que en el video no se oiría.
const VOLUMEN_MEZCLADO: Partial<Record<NombreSonido, number>> = {
  acierto: 0.35,
  tic: 0.7,
  ya: 0.7,
}

// La música sale de /sonidos/turno.wav; sin ese archivo no hay música. Es WAV
// porque el MP3 agrega silencio en las puntas y se notaría en cada vuelta. El
// micrófono también la capta del parlante: se mezcla en el video como los de arriba.
const ARCHIVO_MUSICA = 'turno.wav'
const VOLUMEN_MUSICA = 0.2
const VOLUMEN_MUSICA_MEZCLADA = 0.35
const CORTE_MUSICA_SEGUNDOS = 0.3

const NOTAS: Record<NombreSonido, Nota[]> = {
  acierto: [
    { frecuencia: 660, inicio: 0, duracion: 0.09, tipo: 'triangle', volumen: 0.35 },
    { frecuencia: 880, inicio: 0.1, duracion: 0.12, tipo: 'triangle', volumen: 0.35 },
  ],
  error: [
    {
      frecuencia: 165,
      frecuenciaFinal: 90,
      inicio: 0,
      duracion: 0.4,
      tipo: 'sawtooth',
      volumen: 0.3,
    },
  ],
  pasapalabra: [
    { frecuencia: 440, inicio: 0, duracion: 0.1, tipo: 'triangle', volumen: 0.3 },
    { frecuencia: 440, inicio: 0.12, duracion: 0.1, tipo: 'triangle', volumen: 0.3 },
  ],
  tic: [{ frecuencia: 1400, inicio: 0, duracion: 0.035, tipo: 'square', volumen: 0.25 }],
  ya: [{ frecuencia: 880, inicio: 0, duracion: 0.3, tipo: 'triangle', volumen: 0.3 }],
  tiempoAgotado: [
    {
      frecuencia: 150,
      frecuenciaFinal: 85,
      inicio: 0,
      duracion: 0.8,
      tipo: 'sawtooth',
      volumen: 0.3,
    },
  ],
  fin: [
    { frecuencia: 523.25, inicio: 0, duracion: 0.12, tipo: 'triangle', volumen: 0.32 },
    { frecuencia: 659.25, inicio: 0.13, duracion: 0.12, tipo: 'triangle', volumen: 0.32 },
    { frecuencia: 783.99, inicio: 0.26, duracion: 0.12, tipo: 'triangle', volumen: 0.32 },
    { frecuencia: 1046.5, inicio: 0.39, duracion: 0.2, tipo: 'triangle', volumen: 0.32 },
  ],
}

function tocarNota(
  ctx: AudioContext,
  nota: Nota,
  destinos: AudioNode[],
  cuando: number,
  volumen: number
) {
  const inicio = cuando + nota.inicio
  const fin = inicio + nota.duracion
  // Sube y baja de a poco, para que no haga un clic.
  const ataque = Math.min(0.01, nota.duracion / 4)
  const pico = nota.volumen * volumen
  const oscilador = ctx.createOscillator()
  const envolvente = ctx.createGain()

  oscilador.type = nota.tipo
  oscilador.frequency.setValueAtTime(nota.frecuencia, inicio)
  if (nota.frecuenciaFinal !== undefined) {
    oscilador.frequency.exponentialRampToValueAtTime(nota.frecuenciaFinal, fin)
  }

  envolvente.gain.setValueAtTime(0, inicio)
  envolvente.gain.linearRampToValueAtTime(pico, inicio + ataque)
  envolvente.gain.setValueAtTime(pico, fin - ataque)
  envolvente.gain.linearRampToValueAtTime(0, fin)

  reproducirFuente(oscilador, envolvente, destinos, inicio)
  oscilador.stop(fin + 0.02)
}

function reproducirFuente(
  fuente: AudioScheduledSourceNode,
  salida: GainNode,
  destinos: AudioNode[],
  cuando: number
) {
  fuente.connect(salida)
  for (const destino of destinos) salida.connect(destino)
  fuente.onended = () => {
    fuente.disconnect()
    salida.disconnect()
  }
  fuente.start(cuando)
}

async function cargarArchivo(ctx: AudioContext, archivo: string): Promise<AudioBuffer | null> {
  try {
    const respuesta = await fetch(`/sonidos/${archivo}`)
    return respuesta.ok ? await ctx.decodeAudioData(await respuesta.arrayBuffer()) : null
  } catch {
    return null
  }
}

// Los efectos suenan en el parlante y, si se está grabando, también en el video:
// mezclados en destinoVideo o captados por el micrófono.
export function crearSonidos(
  ctx: AudioContext,
  destinoVideo?: AudioNode,
  destinoParlante: AudioNode = ctx.destination
): Sonidos {
  const archivos = new Map<NombreSonido, AudioBuffer>()
  const parlante = ctx.createGain()
  const video = ctx.createGain()
  let modoActual = cargarPreferencias().efectos
  let auriculares = false
  let sinEco = false
  const suenaElParlante = () => modoActual === 'parlanteYVideo'
  const microfonoOye = () => suenaElParlante() && !auriculares && !sinEco
  // La música va por su propio volumen: con parlante, al video entra por el micrófono.
  const musicaParlante = ctx.createGain()
  const musicaVideo = ctx.createGain()
  musicaParlante.gain.value = VOLUMEN_MUSICA
  musicaParlante.connect(parlante)
  musicaVideo.connect(video)
  let archivoMusica: AudioBuffer | null = null
  let musicaPedida = false
  let musicaSonando: { fuente: AudioBufferSourceNode; salida: GainNode } | null = null
  parlante.connect(destinoParlante)
  if (destinoVideo) video.connect(destinoVideo)

  function ajustarModo(modo: ModoEfectos, conAuriculares = false) {
    modoActual = modo
    auriculares = conAuriculares
    ajustarVolumenes()
  }

  function ajustarMicrofono(cancelaEco: boolean) {
    sinEco = cancelaEco
    ajustarVolumenes()
  }

  function ajustarVolumenes() {
    const ganancia = sinEco ? GANANCIA_SONIDOS_PARLANTE_SIN_ECO : GANANCIA_SONIDOS_PARLANTE
    parlante.gain.value = suenaElParlante() ? ganancia : 0
    video.gain.value = modoActual === 'apagados' ? 0 : GANANCIA_SONIDOS_GRABACION
    if (!suenaElParlante()) musicaVideo.gain.value = VOLUMEN_MUSICA
    else musicaVideo.gain.value = microfonoOye() ? 0 : VOLUMEN_MUSICA_MEZCLADA
  }

  function anotarOrigenes() {
    const origen = (nombre: NombreSonido) => (archivos.has(nombre) ? 'archivo' : 'sintetico')
    anotarDiagnostico({
      sonidos: Object.fromEntries(NOMBRES_SONIDOS.map((nombre) => [nombre, origen(nombre)])),
    })
  }

  function reproducir(nombre: NombreSonido) {
    const volumen = VOLUMEN_SONIDO[nombre] ?? 1
    const enVideo = VOLUMEN_MEZCLADO[nombre]
    if (enVideo === undefined || !suenaElParlante()) {
      tocar(nombre, [video, parlante], volumen)
      return
    }
    tocar(nombre, [parlante], volumen)
    if (!microfonoOye()) tocar(nombre, [video], enVideo)
  }

  function tocar(nombre: NombreSonido, destinos: AudioNode[], volumen: number) {
    if (ctx.state === 'closed') return
    const archivo = archivos.get(nombre)

    try {
      if (archivo) {
        const salida = ctx.createGain()
        salida.gain.value = volumen
        const fuente = new AudioBufferSourceNode(ctx, { buffer: archivo })
        reproducirFuente(fuente, salida, destinos, 0)
        return
      }
      const cuando = ctx.currentTime + 0.005
      for (const nota of NOTAS[nombre]) tocarNota(ctx, nota, destinos, cuando, volumen)
    } catch {
      // Un fallo de audio nunca debe cortar el juego.
    }
  }

  function musica(suena: boolean) {
    musicaPedida = suena
    if (ctx.state === 'closed') return
    try {
      if (suena) empezarMusica()
      else cortarMusica()
    } catch {
      // Sin música se juega igual.
    }
  }

  function empezarMusica() {
    if (musicaSonando || !archivoMusica) return
    const salida = ctx.createGain()
    const fuente = new AudioBufferSourceNode(ctx, { buffer: archivoMusica, loop: true })
    reproducirFuente(fuente, salida, [musicaParlante, musicaVideo], 0)
    musicaSonando = { fuente, salida }
  }

  function cortarMusica() {
    if (!musicaSonando) return
    const { fuente, salida } = musicaSonando
    musicaSonando = null
    const fin = ctx.currentTime + CORTE_MUSICA_SEGUNDOS
    salida.gain.setValueAtTime(1, ctx.currentTime)
    salida.gain.linearRampToValueAtTime(0, fin)
    fuente.stop(fin)
  }

  ajustarVolumenes()
  anotarOrigenes()
  for (const nombre of NOMBRES_SONIDOS) {
    void cargarArchivo(ctx, `${nombre}.mp3`).then((archivo) => {
      if (!archivo) return
      archivos.set(nombre, archivo)
      anotarOrigenes()
    })
  }

  void cargarArchivo(ctx, ARCHIVO_MUSICA).then((archivo) => {
    archivoMusica = archivo
    // Terminó de cargar con el turno ya empezado.
    if (musicaPedida) musica(true)
  })

  return { reproducir, musica, ajustarModo, ajustarMicrofono }
}
