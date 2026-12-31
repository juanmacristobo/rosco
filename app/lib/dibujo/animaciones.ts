// Animaciones del rosco. No conocen las reglas del juego: comparan lo que se
// muestra con el cuadro anterior y anotan cuándo cambió cada cosa.

import { SEGUNDOS_ALERTA_FINAL } from '@/app/lib/config'
import type { EstadoLetra } from '@/app/lib/juego/juego'
import type { DatosDibujo } from './datos'

const DURACION_CAMBIO_MS = 350
const POP_LETRA = { duracion: 350, amplitud: 0.4 }
const POP_CUENTA = { duracion: 300, amplitud: 0.2 }
const POP_RELOJ = { duracion: 300, amplitud: 0.12 }
// El anillo del reloj tarda un segundo en alcanzar al número: así baja parejo.
const DURACION_ANILLO_MS = 1000
const DURACION_ENTRADA_MS = 300
const ESCALON_ENTRADA_MS = 20
const DURACION_CARTEL_MS = 350
const DESPLAZAMIENTO_CARTEL = 24
const DURACION_FILA_MS = 300
const ESCALON_FILAS_MS = 120
const PULSO_ACTIVO = { base: 1.25, amplitud: 0.05, frecuenciaHz: 1.2 }

export type LetraAnimada = {
  estado: EstadoLetra
  estadoAnterior: EstadoLetra | null
  // 0 = solo el estado anterior, 1 = solo el estado actual.
  mezcla: number
  // Multiplicador sobre el tamaño natural de la letra (entrada y pop).
  escala: number
  // Solo en la letra activa: escala que late y aro luminoso (0 a 1).
  activa: { pulso: number; halo: number } | null
}

export type Animaciones = {
  letras: LetraAnimada[]
  // segundosAnillo: los segundos que quedan, sin saltos.
  reloj: { alerta: boolean; escala: number; segundosAnillo: number }
  cartel: { alfa: number; desplazamiento: number }
  cuenta: { escala: number }
  // Opacidad de cada fila de los resultados.
  filas: number[]
}

type CambioLetra = { desde: EstadoLetra; en: number }

// Cuándo empezó cada animación. -Infinity: ya terminó.
type Inicios = {
  // Último cambio de cada letra, o null si no cambió.
  letras: (CambioLetra | null)[]
  entrada: number
  cartel: number
  cuenta: number
  segundos: number
  // Desde qué valor se mueve el anillo del reloj.
  anilloDesde: number
  fin: number
}

let anterior: DatosDibujo | null = null
let inicios: Inicios = {
  letras: [],
  entrada: -Infinity,
  cartel: -Infinity,
  cuenta: -Infinity,
  segundos: -Infinity,
  anilloDesde: 0,
  fin: -Infinity,
}

function easeOutCubic(progreso: number): number {
  return 1 - (1 - Math.min(1, Math.max(0, progreso))) ** 3
}

// Crece y vuelve a 1.
function pop(transcurrido: number, { duracion, amplitud }: typeof POP_LETRA): number {
  const progreso = transcurrido / duracion
  return progreso < 1 ? 1 + amplitud * Math.sin(Math.PI * progreso) : 1
}

function segundosDelAnillo(datos: DatosDibujo, ahora: number): number {
  const progreso = Math.min(1, (ahora - inicios.segundos) / DURACION_ANILLO_MS)
  return inicios.anilloDesde + (datos.segundos - inicios.anilloDesde) * progreso
}

function cambiosDeLetras(antes: DatosDibujo, datos: DatosDibujo, ahora: number) {
  return datos.estados.map((estado, indice) => {
    const desde = antes.estados[indice]
    if (desde === undefined || desde === estado) return inicios.letras[indice] ?? null
    return { desde, en: ahora }
  })
}

function anotarCambios(datos: DatosDibujo, ahora: number): void {
  const antes = anterior
  // Cambió el rosco que se ve: entra letra por letra, sin cambios de color.
  const roscoNuevo =
    antes !== null &&
    (antes.jugador !== datos.jugador ||
      (antes.fase === 'listo' && datos.fase === 'cuentaRegresiva'))
  const cambioCartel = antes?.cartel !== datos.cartel || antes?.fase !== datos.fase

  const cambioSegundos = antes?.segundos !== datos.segundos

  let { anilloDesde } = inicios
  // Con otro jugador el anillo salta directo a su tiempo.
  if (!antes || roscoNuevo) anilloDesde = datos.segundos
  else if (cambioSegundos) anilloDesde = segundosDelAnillo(antes, ahora)

  inicios = {
    letras: !antes || roscoNuevo ? [] : cambiosDeLetras(antes, datos, ahora),
    entrada: roscoNuevo ? ahora : inicios.entrada,
    cartel: datos.cartel !== null && cambioCartel ? ahora : inicios.cartel,
    cuenta: antes?.cuentaRegresiva !== datos.cuentaRegresiva ? ahora : inicios.cuenta,
    segundos: cambioSegundos ? ahora : inicios.segundos,
    anilloDesde,
    fin: datos.fase === 'fin' && antes?.fase !== 'fin' ? ahora : inicios.fin,
  }
  anterior = datos
}

function animarLetra(datos: DatosDibujo, indice: number, ahora: number): LetraAnimada {
  const estado = datos.estados[indice]
  const cambio = inicios.letras[indice]
  const desdeCambio = cambio ? ahora - cambio.en : Infinity
  const enTransicion = desdeCambio < DURACION_CAMBIO_MS
  const entrada = easeOutCubic(
    (ahora - inicios.entrada - indice * ESCALON_ENTRADA_MS) / DURACION_ENTRADA_MS
  )
  const latido = Math.sin(2 * Math.PI * PULSO_ACTIVO.frecuenciaHz * (ahora / 1000))

  return {
    estado,
    estadoAnterior: cambio && enTransicion ? cambio.desde : null,
    mezcla: enTransicion ? desdeCambio / DURACION_CAMBIO_MS : 1,
    escala: entrada * (estado === 'pendiente' ? 1 : pop(desdeCambio, POP_LETRA)),
    activa:
      indice === datos.letraActiva
        ? {
            pulso: PULSO_ACTIVO.base + PULSO_ACTIVO.amplitud * latido,
            halo: 0.5 + 0.5 * latido,
          }
        : null,
  }
}

export function actualizarAnimaciones(
  datos: DatosDibujo,
  ahora: number = performance.now()
): Animaciones {
  anotarCambios(datos, ahora)

  const alerta = datos.fase === 'jugando' && datos.segundos <= SEGUNDOS_ALERTA_FINAL
  const alfaCartel = easeOutCubic((ahora - inicios.cartel) / DURACION_CARTEL_MS)

  return {
    letras: datos.estados.map((_, indice) => animarLetra(datos, indice, ahora)),
    reloj: {
      alerta,
      escala: alerta ? pop(ahora - inicios.segundos, POP_RELOJ) : 1,
      segundosAnillo: segundosDelAnillo(datos, ahora),
    },
    cartel: { alfa: alfaCartel, desplazamiento: (1 - alfaCartel) * DESPLAZAMIENTO_CARTEL },
    cuenta: { escala: pop(ahora - inicios.cuenta, POP_CUENTA) },
    filas: (datos.resultados?.filas ?? []).map((_, indice) =>
      easeOutCubic((ahora - inicios.fin - indice * ESCALON_FILAS_MS) / DURACION_FILA_MS)
    ),
  }
}
